import React, { useState } from 'react';
import { X, Upload, ImagePlus } from 'lucide-react';
import {
  AVAILABILITY_OPTIONS,
  BAG_CATEGORIES,
  BagFormValues,
  BagItem,
  BLUEPRINT_LIMITS,
  CurrencyCode,
} from '../types/catalog';
import { compressImageFile } from '../utils/imageProcessor';
import { BagImage } from './BagImage';

interface BagFormModalProps {
  initialBag: BagItem | null;
  currency: CurrencyCode;
  onClose: () => void;
  onSave: (values: BagFormValues, existingId?: string) => Promise<void>;
}

function generateAutoSku(): string {
  const num = Math.floor(100 + Math.random() * 900);
  return `BAG-${num}`;
}

export function BagFormModal({
  initialBag,
  currency,
  onClose,
  onSave,
}: BagFormModalProps) {
  const [form, setForm] = useState<BagFormValues>(() =>
    initialBag
      ? {
          name: initialBag.name,
          sku: initialBag.sku,
          category: initialBag.category,
          leatherType: initialBag.leatherType,
          colorName: initialBag.colorName,
          colorHex: initialBag.colorHex,
          price: String(initialBag.price),
          dimensions: initialBag.dimensions,
          weight: initialBag.weight,
          hardware: initialBag.hardware,
          lining: initialBag.lining,
          availability: initialBag.availability,
          visibility: initialBag.visibility,
          imageUrl: initialBag.imageUrl,
          description: initialBag.description,
          craftNotes: initialBag.craftNotes,
        }
      : {
          name: '',
          sku: generateAutoSku(),
          category: 'Totes',
          leatherType: '',
          colorName: '',
          colorHex: '#6F3B22',
          price: '',
          dimensions: '',
          weight: '',
          hardware: '',
          lining: '',
          availability: 'In Stock',
          visibility: 'public',
          imageUrl: '',
          description: '',
          craftNotes: '',
        }
  );

  const [error, setError] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const updateField = <K extends keyof BagFormValues>(
    key: K,
    value: BagFormValues[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError(null);
  };

  const processFile = async (file: File) => {
    setCompressing(true);
    setError(null);
    try {
      const compressed = await compressImageFile(file);
      updateField('imageUrl', compressed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not process selected photo.'
      );
    } finally {
      setCompressing(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
    e.target.value = '';
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processFile(file);
    }
  };

  const validate = (): string | null => {
    const name = form.name.trim();
    const sku = (form.sku.trim() || generateAutoSku()).replace(/[^a-zA-Z0-9_-]/g, '-');
    const priceNum = Number(form.price);

    if (!form.imageUrl.trim()) {
      return 'Please upload a photo of your leather bag.';
    }
    if (form.imageUrl.length > BLUEPRINT_LIMITS.imageUrlMaxLength) {
      return 'Image exceeds size limit. Please choose a smaller photo.';
    }
    if (!name || name.length > BLUEPRINT_LIMITS.nameMaxLength) {
      return `Bag name must be between 1 and ${BLUEPRINT_LIMITS.nameMaxLength} characters.`;
    }
    if (!sku || sku.length > BLUEPRINT_LIMITS.skuMaxLength || !BLUEPRINT_LIMITS.skuPattern.test(sku)) {
      return 'SKU must be 1–32 characters using letters, numbers, hyphens, or underscores.';
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0 || priceNum > BLUEPRINT_LIMITS.maxPrice) {
      return `Please enter a valid price between 1 and ${BLUEPRINT_LIMITS.maxPrice.toLocaleString()}.`;
    }
    if (!BLUEPRINT_LIMITS.colorHexPattern.test(form.colorHex.trim())) {
      return 'Color swatch must be a valid 6-digit hex color.';
    }
    if (form.leatherType.trim().length > BLUEPRINT_LIMITS.leatherTypeMaxLength) {
      return `Leather type must be at most ${BLUEPRINT_LIMITS.leatherTypeMaxLength} characters.`;
    }
    if (form.colorName.trim().length > BLUEPRINT_LIMITS.colorNameMaxLength) {
      return `Color name must be at most ${BLUEPRINT_LIMITS.colorNameMaxLength} characters.`;
    }
    if (form.dimensions.trim().length > BLUEPRINT_LIMITS.dimensionsMaxLength) {
      return 'Dimensions are too long.';
    }
    if (form.weight.trim().length > BLUEPRINT_LIMITS.weightMaxLength) {
      return 'Weight is too long.';
    }
    if (form.hardware.trim().length > BLUEPRINT_LIMITS.hardwareMaxLength) {
      return 'Hardware description is too long.';
    }
    if (form.lining.trim().length > BLUEPRINT_LIMITS.liningMaxLength) {
      return 'Lining description is too long.';
    }
    if (form.description.trim().length > BLUEPRINT_LIMITS.descriptionMaxLength) {
      return `Description must be at most ${BLUEPRINT_LIMITS.descriptionMaxLength} characters.`;
    }
    if (form.craftNotes.trim().length > BLUEPRINT_LIMITS.craftNotesMaxLength) {
      return `Notes must be at most ${BLUEPRINT_LIMITS.craftNotesMaxLength} characters.`;
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    const cleanSku = (form.sku.trim() || generateAutoSku()).replace(/[^a-zA-Z0-9_-]/g, '-');
    setSaving(true);
    setError(null);
    try {
      await onSave(
        {
          ...form,
          name: form.name.trim(),
          sku: cleanSku,
          leatherType: form.leatherType.trim(),
          colorName: form.colorName.trim(),
          colorHex: form.colorHex.trim(),
          dimensions: form.dimensions.trim(),
          weight: form.weight.trim(),
          hardware: form.hardware.trim(),
          lining: form.lining.trim(),
          description: form.description.trim(),
          craftNotes: form.craftNotes.trim(),
        },
        initialBag?.id
      );
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save bag to catalog.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1A1816]/50 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6 overflow-y-auto no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bag-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="bg-white border border-[#E4DFD7] max-w-3xl w-full my-auto shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E4DFD7] flex items-center justify-between bg-[#F9F8F6]">
          <div>
            <h2
              id="bag-form-title"
              className="font-serif text-2xl font-semibold text-[#1A1816]"
            >
              {initialBag ? 'Edit Listed Bag' : 'List Your Leather Bag'}
            </h2>
            <p className="text-xs text-[#6B655E]">
              Upload a photo of your bag and fill in the details you want shown in your catalog.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-2 text-[#5A5248] hover:text-[#1A1816] cursor-pointer"
            aria-label="Close form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="p-3.5 bg-[#FBF3F1] border border-[#E6C9C3] text-xs text-[#6B271A]"
            >
              {error}
            </div>
          )}

          {/* Photo Upload Dropzone */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center pb-6 border-b border-[#EFECE5]">
            <div className="md:col-span-5">
              <div className="aspect-[4/3] w-full bg-[#F2EFE9] border border-[#E4DFD7] overflow-hidden flex items-center justify-center">
                {form.imageUrl ? (
                  <BagImage
                    src={form.imageUrl}
                    alt={form.name || 'Uploaded bag preview'}
                    title={form.name || 'Your Bag'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-4 text-[#8A8279]">
                    <ImagePlus className="w-8 h-8 mx-auto mb-2 stroke-[1.5]" />
                    <p className="text-xs">No photo uploaded yet</p>
                  </div>
                )}
              </div>
            </div>

            <div className="md:col-span-7">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={`border border-dashed p-5 text-center transition-colors ${
                  dragActive
                    ? 'border-[#3D2817] bg-[#F2EFE9]'
                    : 'border-[#C7BFB3] bg-[#F9F8F6]'
                }`}
              >
                <p className="text-sm font-medium text-[#1A1816] mb-1">
                  {form.imageUrl ? 'Replace bag photo' : 'Upload a photo of your bag'}
                </p>
                <p className="text-xs text-[#6B655E] mb-4">
                  Drag and drop an image here, or browse from your device (PNG, JPG, WebP).
                </p>
                <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#3D2817] text-[#F9F8F6] hover:bg-[#2A1B0F] transition-colors cursor-pointer">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{compressing ? 'Optimizing Photo...' : 'Choose Photo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileUpload}
                    disabled={compressing || saving}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Required Core Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
                Bag Name *
              </label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.nameMaxLength}
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="e.g., Saddle Leather Tote"
                className="w-full px-3 py-2 text-sm bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
                  Category *
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    updateField('category', e.target.value as BagFormValues['category'])
                  }
                  className="w-full px-3 py-2 text-sm bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
                >
                  {BAG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
                  Price ({currency}) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={BLUEPRINT_LIMITS.maxPrice}
                  step="1"
                  value={form.price}
                  onChange={(e) => updateField('price', e.target.value)}
                  placeholder="350"
                  className="w-full px-3 py-2 text-sm tabular-nums bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
                  SKU / Code
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.skuMaxLength}
                  value={form.sku}
                  onChange={(e) => updateField('sku', e.target.value)}
                  placeholder="BAG-101"
                  className="w-full px-3 py-2 text-sm font-mono bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
                  Availability
                </label>
                <select
                  value={form.availability}
                  onChange={(e) =>
                    updateField(
                      'availability',
                      e.target.value as BagFormValues['availability']
                    )
                  }
                  className="w-full px-3 py-2 text-sm bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
                >
                  {AVAILABILITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
                  Color (Optional)
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.colorNameMaxLength}
                  value={form.colorName}
                  onChange={(e) => updateField('colorName', e.target.value)}
                  placeholder="e.g., Cognac Brown"
                  className="w-full px-3 py-2 text-sm bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
                  Swatch
                </label>
                <input
                  type="color"
                  value={form.colorHex}
                  onChange={(e) => updateField('colorHex', e.target.value)}
                  aria-label="Color swatch hex"
                  className="w-full h-[38px] p-1 bg-[#F9F8F6] border border-[#D8D1C7] cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
                Leather Type (Optional)
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.leatherTypeMaxLength}
                value={form.leatherType}
                onChange={(e) => updateField('leatherType', e.target.value)}
                placeholder="e.g., Full-Grain Cowhide"
                className="w-full px-3 py-2 text-sm bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
                Visibility
              </label>
              <select
                value={form.visibility}
                onChange={(e) =>
                  updateField(
                    'visibility',
                    e.target.value as BagFormValues['visibility']
                  )
                }
                className="w-full px-3 py-2 text-sm bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
              >
                <option value="public">Public Catalog</option>
                <option value="private">Private Draft</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
                Dimensions (Optional)
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.dimensionsMaxLength}
                value={form.dimensions}
                onChange={(e) => updateField('dimensions', e.target.value)}
                placeholder="e.g., 38 × 29 × 14 cm"
                className="w-full px-3 py-2 text-sm font-mono bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
                Hardware / Weight (Optional)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.hardwareMaxLength}
                  value={form.hardware}
                  onChange={(e) => updateField('hardware', e.target.value)}
                  placeholder="Brass"
                  className="w-full px-3 py-2 text-sm bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
                />
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.weightMaxLength}
                  value={form.weight}
                  onChange={(e) => updateField('weight', e.target.value)}
                  placeholder="1.1 kg"
                  className="w-full px-3 py-2 text-sm font-mono bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              maxLength={BLUEPRINT_LIMITS.descriptionMaxLength}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Notes on pockets, strap length, fit, or finish..."
              className="w-full px-3 py-2 text-sm bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
            />
          </div>

          <div className="pt-4 border-t border-[#E4DFD7] flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium border border-[#D8D1C7] text-[#1A1816] hover:border-[#3D2817] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || compressing}
              className="px-5 py-2 text-xs font-medium bg-[#3D2817] text-[#F9F8F6] hover:bg-[#2A1B0F] disabled:opacity-60 cursor-pointer"
            >
              {saving
                ? 'Saving...'
                : initialBag
                ? 'Save Changes'
                : 'List Bag in Catalog'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
