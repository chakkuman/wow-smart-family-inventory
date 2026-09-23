import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Camera,
  Upload,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  DollarSign,
  Tag,
  User,
  Folder,
  Layers,
  HelpCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { InventoryItem, saveInventoryItem, FamilyMember } from '../lib/firebase.ts';
import {
  OWNER_PRESETS,
  CATEGORY_PRESETS,
  COMMON_LOCATIONS,
  speakText,
} from '../lib/constants.ts';

interface ItemCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingItems: InventoryItem[];
  members?: FamilyMember[];
  grandparentMode: boolean;
  onItemAdded?: () => void;
}

export const ItemCaptureModal: React.FC<ItemCaptureModalProps> = ({
  isOpen,
  onClose,
  existingItems,
  members = OWNER_PRESETS,
  grandparentMode,
  onItemAdded,
}) => {
  const [mode, setMode] = useState<'camera' | 'upload'>('upload');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [owner, setOwner] = useState('Kid 1');
  const [category, setCategory] = useState('Toys & Games');
  const [location, setLocation] = useState('Living Room - TV Media Console');
  const [cost, setCost] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState('');

  // Camera video ref & stream
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Reset state when opened
  useEffect(() => {
    if (isOpen) {
      setImagePreview(null);
      setDuplicateWarning(null);
      setAiNotice(null);
      setName('');
      setCost('');
      setQuantity(1);
      setNotes('');
      setTags('');
    } else {
      stopCamera();
    }
  }, [isOpen]);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: any) {
      console.error('Camera access error:', err);
      setCameraError('Camera access denied or unavailable. Please use file upload.');
      setMode('upload');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
  };

  const capturePhotoFromCamera = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setImagePreview(dataUrl);
    stopCamera();
    analyzeImageWithAI(dataUrl);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setImagePreview(dataUrl);
      analyzeImageWithAI(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const analyzeImageWithAI = async (base64Image: string) => {
    setIsAnalyzing(true);
    setDuplicateWarning(null);
    setAiNotice(null);

    try {
      const res = await fetch('/api/identify-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Image,
          mimeType: 'image/jpeg',
          existingItems: existingItems.map((i) => ({
            name: i.name,
            owner: i.owner,
            category: i.category,
            location: i.location,
            quantity: i.quantity || 1,
          })),
          familyMembers: members.map((m) => ({
            name: m.name,
            role: m.role,
          })),
        }),
      });

      const json = await res.json();
      if (json.success && json.data) {
        const d = json.data;
        setName(d.name || 'Captured Item');
        if (d.category) setCategory(d.category);
        else if (d.suggestedCategory) setCategory(d.suggestedCategory);

        if (d.suggestedOwner) setOwner(d.suggestedOwner);
        if (d.suggestedLocation) setLocation(d.suggestedLocation);
        if (typeof d.estimatedCost === 'number' && d.estimatedCost > 0) {
          setCost(d.estimatedCost.toFixed(2));
        }
        if (typeof d.quantity === 'number') setQuantity(d.quantity);
        if (Array.isArray(d.tags)) setTags(d.tags.join(', '));
        if (d.shortDescription) setNotes(d.shortDescription);

        if (d.notice) {
          setAiNotice(d.notice);
        }

        // Check duplicate analysis
        if (d.duplicateAnalysis?.alreadyExists) {
          setDuplicateWarning(d.duplicateAnalysis.message);
          speakText(
            `Found ${d.name}. Warning: you already have ${d.duplicateAnalysis.existingCount} similar items in the house.`
          );
        } else if (!d.isAiFallback) {
          speakText(`Identified ${d.name}. Suggested for ${d.suggestedOwner}.`);
        }
      } else {
        setName('Household Item');
        setAiNotice('Photo saved! Please enter the item name and storage room to finish adding it.');
      }
    } catch (err) {
      console.error('AI item recognition error:', err);
      setName('Household Item');
      setAiNotice('Photo saved! Please enter the item name and storage room to finish adding it.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSaving(true);
    try {
      const newItem: InventoryItem = {
        id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        name: name.trim(),
        owner: owner.trim(),
        category: category.trim(),
        location: location.trim(),
        cost: cost ? parseFloat(cost) : 0,
        quantity: quantity > 0 ? quantity : 1,
        tags: tags.trim(),
        notes: notes.trim(),
        imageUrl: imagePreview || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await saveInventoryItem(newItem);

      // Trigger celebratory confetti for kids & family!
      try {
        confetti({
          particleCount: 75,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch (e) {
        // ignore
      }

      onItemAdded?.();
      onClose();
    } catch (err: any) {
      console.error('Failed to save item:', err);
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`font-bold text-slate-900 dark:text-white ${grandparentMode ? 'text-2xl' : 'text-lg sm:text-xl'}`}>
                Add & Organize Item
              </h3>
              <p className="text-xs text-slate-500">
                AI vision auto-identifies object, owner, and home spot
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSaveItem} className="p-4 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Step 1: Capture or Upload Photo */}
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Take photo or upload
            </label>

            {/* Toggle Camera vs Upload */}
            {!imagePreview && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode('upload');
                    stopCamera();
                    fileInputRef.current?.click();
                  }}
                  className={`flex-1 py-3 px-4 rounded-2xl border flex items-center justify-center gap-2 font-semibold text-sm transition ${
                    mode === 'upload'
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700'
                  }`}
                >
                  <Upload className="w-4 h-4 text-indigo-600" />
                  <span>Upload Photo</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('camera');
                    startCamera();
                  }}
                  className={`flex-1 py-3 px-4 rounded-2xl border flex items-center justify-center gap-2 font-semibold text-sm transition ${
                    mode === 'camera'
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700'
                  }`}
                >
                  <Camera className="w-4 h-4 text-indigo-600" />
                  <span>Open Camera</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            )}

            {/* Active Camera View */}
            {mode === 'camera' && !imagePreview && (
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={capturePhotoFromCamera}
                  className="absolute bottom-4 px-6 py-3 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center gap-2 shadow-xl active:scale-95 transition"
                >
                  <Camera className="w-5 h-5" />
                  <span>Snap Photo</span>
                </button>
              </div>
            )}

            {cameraError && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 text-xs text-amber-800">
                {cameraError}
              </div>
            )}

            {/* Image Preview & AI Scanner Status */}
            {imagePreview && (
              <div className="relative rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <img
                  src={imagePreview}
                  alt="Captured item"
                  className="w-full h-56 object-cover"
                />

                {isAnalyzing && (
                  <div className="absolute inset-0 bg-indigo-950/60 backdrop-blur-sm flex flex-col items-center justify-center text-white gap-2">
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-300" />
                    <span className="font-bold text-sm tracking-wide">
                      AI is identifying object & checking duplicates...
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setImagePreview(null);
                    setDuplicateWarning(null);
                  }}
                  className="absolute top-3 right-3 px-3 py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-xs font-bold text-slate-700 shadow-md hover:bg-white"
                >
                  Retake Photo
                </button>
              </div>
            )}
          </div>

          {/* Duplicate Detection Alert */}
          {duplicateWarning && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-amber-900 dark:text-amber-200 text-sm">
                  Duplicate Item Alert
                </h4>
                <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-300 mt-0.5">
                  {duplicateWarning}
                </p>
              </div>
            </div>
          )}

          {/* AI Notice Banner (High demand or fallback notice) */}
          {aiNotice && (
            <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs sm:text-sm text-indigo-800 dark:text-indigo-300 flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>{aiNotice}</span>
            </div>
          )}

          {/* Step 2: Item Details Auto-Populated by AI */}
          <div className="space-y-4">
            {/* Item Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Item Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Blue Hydroflask Water Bottle, LEGO Starfighter"
                className={`w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none ${
                  grandparentMode ? 'text-xl' : 'text-base'
                }`}
              />
            </div>

            {/* Who Owns What (Family Member Selection) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" /> Who Owns This? *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {members.map((member) => {
                  const isSelected =
                    owner.toLowerCase() === member.name.toLowerCase() ||
                    owner.toLowerCase() === member.shortLabel.toLowerCase();

                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => setOwner(member.name)}
                      className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition ${
                        isSelected
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-md font-bold'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-lg">{member.avatar}</span>
                      <span className="text-xs sm:text-sm truncate">{member.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Home Storage Location */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-rose-500" /> Home Storage Location (Where is it kept?) *
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Living Room TV Unit, Kid 1 Toy Bin, Kitchen Pantry"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none mb-2"
              />

              {/* Quick Preset Location Chips */}
              <div className="flex flex-wrap gap-1.5 text-xs">
                {COMMON_LOCATIONS.slice(0, 6).map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setLocation(loc)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 transition"
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>

            {/* Category & Quantity & Cost Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Category */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1">
                  <Folder className="w-3.5 h-3.5" /> Category Folder *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  {CATEGORY_PRESETS.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.icon} {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Quantity
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-9 h-9 rounded-xl bg-slate-200 dark:bg-slate-700 font-bold text-slate-700 dark:text-slate-200"
                  >
                    -
                  </button>
                  <span className="font-bold text-sm text-slate-900 dark:text-white w-6 text-center">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-9 h-9 rounded-xl bg-slate-200 dark:bg-slate-700 font-bold text-slate-700 dark:text-slate-200"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Cost */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5" /> Cost ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Tags */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5" /> Category Tags (comma separated)
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="e.g. lego, building, red, birthday-gift, plastic"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Additional Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes for family, warranty, spare parts, care instructions..."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Submit Actions */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-slate-600 dark:text-slate-300 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || !name.trim()}
              className={`px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center gap-2 shadow-lg shadow-indigo-600/30 active:scale-95 disabled:opacity-50 transition ${
                grandparentMode ? 'text-lg py-3.5 px-8' : 'text-sm sm:text-base'
              }`}
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Syncing to Cloud...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Save to Family Inventory</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
