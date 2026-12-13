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

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isDemandOrRateError(error: unknown): boolean {
  const err = error as { message?: string; status?: string; code?: number; error?: { code?: number } };
  const msg = (err?.message || String(error || '')).toLowerCase();
  const status = (err?.status || '').toUpperCase();
  const code = err?.code || err?.error?.code;

  return (
    code === 503 ||
    code === 429 ||
    code === 500 ||
    status === 'UNAVAILABLE' ||
    status === 'RESOURCE_EXHAUSTED' ||
    status === 'INTERNAL' ||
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
    const base64Data = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');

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

      const systemPrompt = `You are a family home inventory assistant that identifies household items from photos.
Your job is to:
1. Identify the primary object shown in the photo with a clear, kid-and-grandparent friendly name.
2. Choose the best category from: ["Toys & Games", "Electronics & Gadgets", "Clothing & Shoes", "Kitchen & Dining", "Books & Stationery", "Tools & Hardware", "Medicine & Health", "Sports & Outdoors", "Personal & Valuables", "Home & Decor", "General / Other"].
3. Suggest the most sensible family owner from the available family members: ${familyMembersList}.
4. Suggest a logical room storage location in a typical home (e.g. "Kid's Bedroom Toy Bin", "Living Room TV Console", "Kitchen Pantry Top Shelf", "Hallway Closet", "Garage Tool Rack").
5. Estimate a realistic replacement cost in USD (as a number, e.g. 15.00, or 0 if unknown).
6. Provide 3-5 short tags (e.g. "plastic", "batteries", "lego", "indoor").
7. Check the existing inventory list below to see if the family already owns identical or very similar items. If so, specify the duplicate count and details.

${existingInventorySummary}`;

      const response = await this.executeGeminiWithFallback(ai, (model) => ({
        model,
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: base64Data,
                },
              },
              {
                text: 'Examine this item photo carefully. Identify the item, categorize it, suggest owner and home storage location, and check for duplicates.',
              },
            ],
          },
        ],
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: {
                type: Type.STRING,
                description:
                  'Clear, concise name of the identified item (e.g. Blue Hydroflask Water Bottle, LEGO Star Wars X-Wing)',
              },
              category: {
                type: Type.STRING,
                description: 'One category from standard categories list',
              },
              suggestedOwner: {
                type: Type.STRING,
                description:
                  'Suggested owner e.g. Kid 1, Kid 2, Parent 1, Parent 2, Grandparents, Common / Shared',
              },
              suggestedLocation: {
                type: Type.STRING,
                description:
                  'Specific room and spot in the house e.g. Kitchen Cupboard 3, Kid 1 Toy Bin',
              },
              estimatedCost: {
                type: Type.NUMBER,
                description: 'Estimated replacement value in dollars',
              },
              quantity: {
                type: Type.NUMBER,
                description: 'Estimated count of this item seen in the image (usually 1)',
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
            },
            required: [
              'name',
              'category',
              'suggestedOwner',
              'suggestedLocation',
              'estimatedCost',
              'quantity',
              'tags',
              'shortDescription',
              'duplicateAnalysis',
            ],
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
      console.error('Error in /api/identify-item:', error);

      if (isDemandOrRateError(error)) {
        return {
          success: true,
          data: {
            name: 'Captured Household Item',
            category: 'General / Other',
            suggestedOwner: 'Common / Shared',
            suggestedLocation: 'Living Room - TV Media Console',
            estimatedCost: 0,
            quantity: 1,
            tags: ['household', 'photo-captured'],
            shortDescription:
              'Photo captured. The AI model is experiencing a temporary demand spike, so details are prefilled for you to adjust and save.',
            duplicateAnalysis: {
              alreadyExists: false,
              matchingItemNames: [],
              existingCount: 0,
              message: 'AI model is currently experiencing high demand. Please verify name and room.',
            },
            isAiFallback: true,
            notice:
              'AI model is currently busy with high demand. We pre-filled the form so you can quickly review and save!',
          },
        };
      }

      const message = error instanceof Error ? error.message : 'Failed to analyze item image with AI';
      throw new InternalServerErrorException({ success: false, error: message });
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
