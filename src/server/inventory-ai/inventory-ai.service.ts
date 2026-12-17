import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { GoogleGenAI, Type } from '@google/genai';

export interface IdentifyItemDto {
  imageBase64?: string;
  mimeType?: string;
  existingItems?: Array<{
    name?: string;
    owner?: string;
    location?: string;
    category?: string;
    quantity?: number;
  }>;
  familyMembers?: Array<{
    name?: string;
    role?: string;
  }>;
}

export interface SearchDuplicateCheckDto {
  query?: string;
  items?: Array<{
    id?: string;
    name?: string;
    category?: string;
    owner?: string;
    location?: string;
    quantity?: number;
    tags?: string;
    notes?: string;
  }>;
}

const MODELS_TO_TRY = ['gemini-3.8-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest'];

const STANDARD_CATEGORIES = [
  'Toys & Games',
  'Electronics & Gadgets',
  'Clothing & Shoes',
  'Kitchen & Dining',
  'Books & Stationery',
  'Tools & Hardware',
  'Medicine & Health',
  'Sports & Outdoors',
  'Personal & Valuables',
  'Home & Decor',
  'General / Other',
] as const;

type SizeTier = 'large' | 'medium' | 'small';

interface RawIdentifiedItem {
  name?: string;
  category?: string;
  suggestedOwner?: string;
  suggestedLocation?: string;
  estimatedCost?: number;
  quantity?: number;
  tags?: string[];
  shortDescription?: string;
  priorityRank?: number;
  sizeTier?: string;
  box_2d?: unknown;
  duplicateAnalysis?: {
    alreadyExists?: boolean;
    matchingItemNames?: string[];
    existingCount?: number;
    message?: string;
  };
}

interface NormalizedIdentifiedItem {
  name: string;
  category: string;
  suggestedOwner: string;
  suggestedLocation: string;
  estimatedCost: number;
  quantity: number;
  tags: string[];
  shortDescription: string;
  priorityRank: number;
  sizeTier: SizeTier;
  box_2d?: [number, number, number, number];
  duplicateAnalysis: {
    alreadyExists: boolean;
    matchingItemNames: string[];
    existingCount: number;
    message: string;
  };
}

function normalizeCategory(raw?: string): string {
  const input = (raw || '').trim().toLowerCase();
  if (!input) return 'General / Other';

  const exact = STANDARD_CATEGORIES.find((c) => c.toLowerCase() === input);
  if (exact) return exact;

  const partial = STANDARD_CATEGORIES.find((c) => {
    const lc = c.toLowerCase();
    return lc.includes(input) || input.includes(lc.split('&')[0].trim());
  });
  return partial || 'General / Other';
}

function normalizeOwner(
  raw: string | undefined,
  familyMembers: IdentifyItemDto['familyMembers']
): string {
  const members = Array.isArray(familyMembers) ? familyMembers : [];
  const candidate = (raw || '').trim();
  const fallback = members[members.length - 1]?.name || members[0]?.name || 'Common / Shared (Everyone)';
  if (!candidate) return fallback;

  const lower = candidate.toLowerCase();
  const exact = members.find((m) => m.name?.toLowerCase() === lower);
  if (exact?.name) return exact.name;

  const partial = members.find((m) => {
    const mName = (m.name || '').toLowerCase();
    const mRole = (m.role || '').toLowerCase();
    return (mName && (mName.includes(lower) || lower.includes(mName))) || (mRole && lower === mRole);
  });
  return partial?.name || candidate;
}

function sanitizeBox2d(box: unknown): [number, number, number, number] | undefined {
  if (!Array.isArray(box) || box.length !== 4) return undefined;
  const nums = box.map((n) => Number(n));
  if (nums.some((n) => !Number.isFinite(n))) return undefined;

  const clamp = (v: number) => Math.max(0, Math.min(1000, Math.round(v)));
  const ymin = clamp(nums[0]);
  const xmin = clamp(nums[1]);
  const ymax = clamp(nums[2]);
  const xmax = clamp(nums[3]);

  if (ymax - ymin < 20 || xmax - xmin < 20) return undefined;
  return [ymin, xmin, ymax, xmax];
}

function getBoxArea(box?: [number, number, number, number]): number {
  if (!box) return 0;
  return (box[2] - box[0]) * (box[3] - box[1]);
}

function normalizeSizeTier(raw: string | undefined, box?: [number, number, number, number], idx = 0): SizeTier {
  const lower = (raw || '').trim().toLowerCase();
  if (lower === 'large' || lower === 'primary') return 'large';
  if (lower === 'medium') return 'medium';
  if (lower === 'small') return 'small';

  const area = getBoxArea(box);
  if (area >= 140000) return 'large';
  if (area >= 45000) return 'medium';
  if (area > 0) return 'small';

  return idx === 0 ? 'large' : idx <= 2 ? 'medium' : 'small';
}

const SIZE_TIER_ORDER: Record<SizeTier, number> = {
  large: 0,
  medium: 1,
  small: 2,
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isDemandOrRateError(error: unknown): boolean {
  const err = error as {
    message?: unknown;
    status?: unknown;
    statusCode?: unknown;
    code?: unknown;
    error?: { code?: unknown; status?: unknown; message?: unknown };
  };
  const rawMsg =
    typeof err?.message === 'string'
      ? err.message
      : typeof err?.error?.message === 'string'
        ? err.error.message
        : String(error || '');
  const msg = rawMsg.toLowerCase();
  const statusText = String(err?.status ?? err?.error?.status ?? '').toUpperCase();
  const numericCode = Number(err?.code ?? err?.status ?? err?.statusCode ?? err?.error?.code);

  return (
    numericCode === 503 ||
    numericCode === 429 ||
    numericCode === 500 ||
    numericCode === 502 ||
    numericCode === 504 ||
    statusText === 'UNAVAILABLE' ||
    statusText === 'RESOURCE_EXHAUSTED' ||
    statusText === 'INTERNAL' ||
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('high demand') ||
    msg.includes('unavailable') ||
    msg.includes('spikes in demand') ||
    msg.includes('resource_exhausted') ||
    msg.includes('overloaded') ||
    msg.includes('try again later')
  );
}

function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenced ? fenced[1].trim() : trimmed;
}

@Injectable()
export class InventoryAiService {
  private getGeminiClient(): GoogleGenAI {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not configured in environment variables.');
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  private async executeGeminiWithFallback(
    ai: GoogleGenAI,
    generateParamsBuilder: (modelName: string) => Parameters<GoogleGenAI['models']['generateContent']>[0]
  ) {
    let lastError: unknown = null;

    for (const model of MODELS_TO_TRY) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const params = generateParamsBuilder(model);
          return await ai.models.generateContent(params);
        } catch (err: unknown) {
          lastError = err;
          const message = err instanceof Error ? err.message : String(err);
          console.warn(`[NestJS Gemini] Model "${model}" attempt ${attempt} failed: ${message}`);

          if (isDemandOrRateError(err)) {
            await sleep(attempt * 600);
          } else {
            break;
          }
        }
      }
    }

    throw lastError;
  }

  getHealth() {
    return {
      status: 'ok',
      framework: 'NestJS',
      timestamp: new Date().toISOString(),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    };
  }

  async identifyItem(body: IdentifyItemDto) {
    const { imageBase64 = '', mimeType = 'image/jpeg', existingItems = [], familyMembers = [] } = body;
    const dataUrlMatch = /^data:([^;]+);base64,/i.exec(imageBase64);
    const resolvedMimeType = (dataUrlMatch?.[1] || mimeType || 'image/jpeg').trim();
    const base64Data = imageBase64.replace(/^data:[^;]+;base64,/i, '').trim();

    if (!base64Data) {
      throw new InternalServerErrorException({ success: false, error: 'Empty image data received' });
    }

    try {
      const ai = this.getGeminiClient();

      const existingInventorySummary =
        Array.isArray(existingItems) && existingItems.length > 0
          ? `Here is the current family inventory list of items already in the home:\n${existingItems
              .slice(0, 50)
              .map(
                (item) =>
                  `- "${item.name}" (Owner: ${item.owner || 'Unknown'}, Location: ${item.location || 'Unknown'}, Category: ${item.category || 'Unknown'}, Qty: ${item.quantity || 1})`
              )
              .join('\n')}`
          : 'No existing inventory items recorded yet.';

      const familyMembersList =
        Array.isArray(familyMembers) && familyMembers.length > 0
          ? `Available family owners you MUST choose from: [${familyMembers.map((m) => `"${m.name}" (${m.role})`).join(', ')}]`
          : 'Available family owners: ["Leo (Kid 1)", "Maya (Kid 2)", "Dad (Parent 1)", "Mom (Parent 2)", "Grandma & Grandpa", "Common / Shared (Everyone)"]';

      const systemPrompt = `You are a family inventory assistant that identifies ALL visible items and belongings from photos (both indoor and outdoor).
Your job is to:
1. Scan the entire photo and identify EVERY distinct, movable item, toy, vehicle, gadget, or belonging clearly visible (up to 15 items).
   - This includes large items (such as kids' ride-on toy cars, ride-on airplanes, bicycles, strollers, furniture), medium items (backpacks, appliances, tools, sports gear), and small items (toys, water bottles, remotes, books).
   - If there is only 1 item, return an array with 1 item.
   - If there are multiple items, list every distinct item.
   - Group identical multiples into a single entry using "quantity" (e.g. 2 identical ceramic mugs -> quantity: 2).
   - Ignore background surfaces (walls, floor, grass, driveway, sky, ceiling, generic tabletops) unless it is a distinct movable item.
   - NEVER return an empty items array if any object, toy, or belonging is visible in the photo.
2. Order the "items" array strictly by visual priority and size: put the largest / most prominent foreground item first (priorityRank: 1, sizeTier: "large"), followed by medium items, down to smaller secondary items ("small").
3. For EACH item:
   - Give a clear, kid-and-grandparent friendly name (include color/type/style when obvious, e.g. "Blue Kids Ride-On Toy Car", "Red Ride-On Toy Airplane", "Blue Hydro Flask Water Bottle").
   - Choose the best category strictly from: ["Toys & Games", "Electronics & Gadgets", "Clothing & Shoes", "Kitchen & Dining", "Books & Stationery", "Tools & Hardware", "Medicine & Health", "Sports & Outdoors", "Personal & Valuables", "Home & Decor", "General / Other"].
   - Suggest the most sensible family owner from: ${familyMembersList}.
   - Suggest a logical storage location (e.g. "Playroom", "Garage", "Driveway / Patio", "Kid 1 Bedroom", "Living Room TV Console", "Kitchen Pantry").
   - Estimate a realistic replacement cost in USD (number, e.g. 15.00, or 0 if unknown).
   - Provide 3-5 short tags (e.g. ["ride-on", "toy-car", "toddler", "outdoor"]).
   - Provide a 2D bounding box "box_2d" as [ymin, xmin, ymax, xmax] normalized to 0-1000 coordinates framing that item in the photo.
   - Check the existing inventory list below for identical or very similar items, and populate duplicateAnalysis.

${existingInventorySummary}`;

      const itemProperties = {
        name: {
          type: Type.STRING,
          description:
            'Clear, concise name of the identified item (e.g. Kids Ride-On Toy Car, Ride-On Toy Airplane, Blue Hydroflask Water Bottle)',
        },
        category: {
          type: Type.STRING,
          description: 'One category from standard categories list',
        },
        suggestedOwner: {
          type: Type.STRING,
          description:
            'Suggested owner chosen from the provided family members list',
        },
        suggestedLocation: {
          type: Type.STRING,
          description:
            'Specific room or storage spot e.g. Garage, Playroom, Kitchen Cupboard 3, Kid 1 Toy Bin',
        },
        estimatedCost: {
          type: Type.NUMBER,
          description: 'Estimated replacement value in dollars',
        },
        quantity: {
          type: Type.NUMBER,
          description: 'Count of this item seen in the image (usually 1)',
        },
        tags: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3 to 5 descriptive tags',
        },
        shortDescription: {
          type: Type.STRING,
          description: 'One friendly sentence describing the item and distinguishing features',
        },
        priorityRank: {
          type: Type.NUMBER,
          description: '1-based priority/size rank in the photo (1 = largest/most prominent item)',
        },
        sizeTier: {
          type: Type.STRING,
          description: 'Visual prominence/size in photo: "large", "medium", or "small"',
        },
        box_2d: {
          type: Type.ARRAY,
          items: { type: Type.NUMBER },
          description: 'Bounding box [ymin, xmin, ymax, xmax] normalized to 0..1000',
        },
        duplicateAnalysis: {
          type: Type.OBJECT,
          properties: {
            alreadyExists: {
              type: Type.BOOLEAN,
              description:
                'Whether an identical or very similar item already exists in the provided inventory list',
            },
            matchingItemNames: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Names of existing items in the household that match or are identical',
            },
            existingCount: {
              type: Type.NUMBER,
              description:
                'Total quantity of such items already registered in the family inventory',
            },
            message: {
              type: Type.STRING,
              description:
                'Friendly message for the user, e.g. "Notice: You already have 2 similar water bottles registered in the Kitchen Cupboard!"',
            },
          },
          required: ['alreadyExists', 'matchingItemNames', 'existingCount', 'message'],
        },
      };

      type ParsedIdentifyResponse = {
        sceneSummary?: string;
        items?: RawIdentifiedItem[];
      } & RawIdentifiedItem;

      let parsedData: ParsedIdentifyResponse | null = null;
      let lastError: unknown = null;

      for (const model of MODELS_TO_TRY) {
        let modelSucceeded = false;
        for (let attempt = 1; attempt <= 2; attempt++) {
          try {
            const response = await ai.models.generateContent({
              model,
              contents: [
                {
                  parts: [
                    {
                      inlineData: {
                        mimeType: resolvedMimeType,
                        data: base64Data,
                      },
                    },
                    {
                      text: 'Examine this photo carefully. Detect every distinct item, toy, ride-on vehicle, or belonging visible, order them from largest/most prominent to smallest, and include bounding boxes, tags, owner, storage location, and duplicate check for each.',
                    },
                  ],
                },
              ],
              config: {
                systemInstruction: systemPrompt,
                temperature: 0.2,
                maxOutputTokens: 4096,
                responseMimeType: 'application/json',
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    sceneSummary: {
                      type: Type.STRING,
                      description:
                        'One friendly sentence summarizing the photo and how many items were detected',
                    },
                    items: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: itemProperties,
                        required: [
                          'name',
                          'category',
                          'suggestedOwner',
                          'suggestedLocation',
                          'quantity',
                          'tags',
                        ],
                      },
                    },
                  },
                  required: ['sceneSummary', 'items'],
                },
              },
            });

            const finishReason = response.candidates?.[0]?.finishReason;
            const rawText = extractJsonString(response.text || '');
            if (!rawText) {
              throw new Error(
                `Empty response from model "${model}" (finishReason: ${String(finishReason || 'unknown')})`
              );
            }

            const candidateParsed = JSON.parse(rawText) as ParsedIdentifyResponse;
            const candidateItems =
              Array.isArray(candidateParsed.items) && candidateParsed.items.length > 0
                ? candidateParsed.items
                : candidateParsed.name
                  ? [candidateParsed]
                  : [];

            if (candidateItems.length === 0) {
              throw new Error(`Model "${model}" returned 0 identified items`);
            }

            parsedData = candidateParsed;
            modelSucceeded = true;
            break;
          } catch (err: unknown) {
            lastError = err;
            const message = err instanceof Error ? err.message : String(err);
            console.warn(`[NestJS Gemini] Model "${model}" attempt ${attempt} failed: ${message}`);

            if (isDemandOrRateError(err)) {
              await sleep(attempt * 600);
            } else {
              break;
            }
          }
        }
        if (modelSucceeded) break;
      }

      if (!parsedData) {
        throw lastError || new Error('All AI models failed to identify items in this photo.');
      }

      const rawList: RawIdentifiedItem[] =
        Array.isArray(parsedData.items) && parsedData.items.length > 0
          ? parsedData.items
          : parsedData.name
            ? [parsedData]
            : [];

      const prepared = rawList
        .slice(0, 15)
        .map((raw, idx) => {
          const box = sanitizeBox2d(raw.box_2d);
          const sizeTier = normalizeSizeTier(raw.sizeTier, box, idx);
          const rawRank =
            typeof raw.priorityRank === 'number' && Number.isFinite(raw.priorityRank) && raw.priorityRank > 0
              ? raw.priorityRank
              : 999;

          const item: NormalizedIdentifiedItem = {
            name: (raw.name || `Detected Item ${idx + 1}`).trim(),
            category: normalizeCategory(raw.category),
            suggestedOwner: normalizeOwner(raw.suggestedOwner, familyMembers),
            suggestedLocation: (raw.suggestedLocation || 'Living Room - TV Media Console').trim(),
            estimatedCost:
              typeof raw.estimatedCost === 'number' && Number.isFinite(raw.estimatedCost) && raw.estimatedCost >= 0
                ? Number(raw.estimatedCost.toFixed(2))
                : 0,
            quantity:
              typeof raw.quantity === 'number' && Number.isFinite(raw.quantity) && raw.quantity >= 1
                ? Math.round(raw.quantity)
                : 1,
            tags: Array.isArray(raw.tags)
              ? raw.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 6)
              : [],
            shortDescription: (raw.shortDescription || '').trim(),
            priorityRank: idx + 1,
            sizeTier,
            ...(box ? { box_2d: box } : {}),
            duplicateAnalysis: {
              alreadyExists: Boolean(raw.duplicateAnalysis?.alreadyExists),
              matchingItemNames: Array.isArray(raw.duplicateAnalysis?.matchingItemNames)
                ? raw.duplicateAnalysis!.matchingItemNames.map((n) => String(n))
                : [],
              existingCount:
                typeof raw.duplicateAnalysis?.existingCount === 'number'
                  ? raw.duplicateAnalysis.existingCount
                  : 0,
              message: raw.duplicateAnalysis?.message || '',
            },
          };

          return { item, rawRank, area: getBoxArea(box) };
        })
        .sort((a, b) => {
          if (a.rawRank !== b.rawRank) return a.rawRank - b.rawRank;
          const tierDiff = SIZE_TIER_ORDER[a.item.sizeTier] - SIZE_TIER_ORDER[b.item.sizeTier];
          if (tierDiff !== 0) return tierDiff;
          return b.area - a.area;
        })
        .map((entry, idx) => ({
          ...entry.item,
          priorityRank: idx + 1,
        }));

      const normalizedItems: NormalizedIdentifiedItem[] =
        prepared.length > 0
          ? prepared
          : [
              {
                name: 'Captured Household Item',
                category: 'General / Other',
                suggestedOwner: normalizeOwner(undefined, familyMembers),
                suggestedLocation: 'Living Room - TV Media Console',
                estimatedCost: 0,
                quantity: 1,
                tags: ['household'],
                shortDescription: '',
                priorityRank: 1,
                sizeTier: 'large',
                duplicateAnalysis: {
                  alreadyExists: false,
                  matchingItemNames: [],
                  existingCount: 0,
                  message: '',
                },
              },
            ];

      const primary = normalizedItems[0];
      const sceneSummary =
        (parsedData.sceneSummary || '').trim() ||
        (normalizedItems.length > 1
          ? `Detected ${normalizedItems.length} items ordered by size and priority.`
          : `Detected ${primary.name}.`);

      return {
        success: true,
        data: {
          ...primary,
          sceneSummary,
          items: normalizedItems,
        },
      };
    } catch (error: unknown) {
      console.error('Error in /api/identify-item:', error);

      if (isDemandOrRateError(error)) {
        const fallbackItem: NormalizedIdentifiedItem = {
          name: 'Captured Household Item',
          category: 'General / Other',
          suggestedOwner: normalizeOwner(undefined, familyMembers),
          suggestedLocation: 'Living Room - TV Media Console',
          estimatedCost: 0,
          quantity: 1,
          tags: ['household', 'photo-captured'],
          shortDescription: '',
          priorityRank: 1,
          sizeTier: 'large',
          duplicateAnalysis: {
            alreadyExists: false,
            matchingItemNames: [],
            existingCount: 0,
            message: '',
          },
        };

        return {
          success: true,
          data: {
            ...fallbackItem,
            sceneSummary: 'Photo captured (backend AI model temporarily busy).',
            items: [fallbackItem],
            isAiFallback: true,
            notice:
              'The backend AI model is currently busy. Please wait a moment and click Rescan, or fill in the item details manually.',
          },
        };
      }

      throw new InternalServerErrorException({
        success: false,
        error: 'The backend server could not analyze this photo right now. Please try again.',
      });
    }
  }

  async searchDuplicateCheck(body: SearchDuplicateCheckDto) {
    const query = body.query || '';
    const items = Array.isArray(body.items) ? body.items : [];

    const performLocalSearch = () => {
      const q = query.toLowerCase().trim();
      const queryWords = q.split(/\s+/).filter((w) => w.length > 2);

      const matching = items.filter((item) => {
        const haystack =
          `${item.name || ''} ${item.category || ''} ${item.owner || ''} ${item.location || ''} ${item.tags || ''} ${item.notes || ''}`.toLowerCase();
        if (haystack.includes(q)) return true;
        return queryWords.some((word) => haystack.includes(word));
      });

      const totalCount = matching.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
      const locations = Array.from(
        new Set(matching.map((it) => it.location).filter((loc): loc is string => Boolean(loc)))
      );
      const owners = Array.from(new Set(matching.map((it) => `${it.name} (${it.owner})`)));

      const summary =
        matching.length > 0
          ? `Found ${totalCount} matching in the house across ${locations.length} spots: ${owners.slice(0, 3).join(', ')}${owners.length > 3 ? ` and ${owners.length - 3} more` : ''}.`
          : `No items matching "${query}" were found in your family inventory.`;

      const speechText =
        matching.length > 0
          ? `You have ${totalCount} ${query} in the house.`
          : `No items found for ${query}.`;

      return {
        matchingIds: matching.map((it) => it.id || ''),
        totalCount,
        summary,
        speechText,
        locationsSummary: locations,
        isLocalFallback: true,
      };
    };

    try {
      const ai = this.getGeminiClient();

      const itemsJson = JSON.stringify(
        items.map((i) => ({
          id: i.id,
          name: i.name,
          category: i.category,
          owner: i.owner,
          location: i.location,
          quantity: i.quantity || 1,
          tags: i.tags || '',
          notes: i.notes || '',
        }))
      );

      const systemPrompt = `You are a household inventory search assistant. A family member (could be a kid or grandparent) is asking about an item.
Given their query and the family inventory JSON, determine:
1. Which items match or are semantically related (e.g. "water bottle" matches "Hydroflask", "cups", "flask").
2. The exact total count of matching items currently recorded.
3. Where each item is located in the home.
4. Who owns what among the matches.
5. A friendly spoken response suitable for grandparents or kids.`;

      const response = await this.executeGeminiWithFallback(ai, (model) => ({
        model,
        contents: [
          {
            text: `User query: "${query}"\n\nCurrent household items list:\n${itemsJson}`,
          },
        ],
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              matchingIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'IDs of items that match the user search query',
              },
              totalCount: {
                type: Type.NUMBER,
                description: 'Sum of quantities of matching items found',
              },
              summary: {
                type: Type.STRING,
                description:
                  'Clear, gentle natural language answer (e.g. "You have 3 scissors in the house: 1 in the Office Desk (Parent 1) and 2 in the Craft Box (Kid 1).")',
              },
              speechText: {
                type: Type.STRING,
                description: 'Short spoken sentence for audio readout',
              },
              locationsSummary: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'List of rooms/spots where these items are located',
              },
            },
            required: ['matchingIds', 'totalCount', 'summary', 'speechText', 'locationsSummary'],
          },
        },
      }));

      const text = response.text?.trim() || '{}';
      const parsedData = JSON.parse(text);

      return {
        success: true,
        data: parsedData,
      };
    } catch (error: unknown) {
      console.error('Error in /api/search-duplicate-check:', error);

      if (isDemandOrRateError(error)) {
        return {
          success: true,
          data: performLocalSearch(),
        };
      }

      const message = error instanceof Error ? error.message : 'Search analysis failed';
      throw new InternalServerErrorException({ success: false, error: message });
    }
  }
}
