import React, { useState } from 'react';
import { X, Upload, Trash2 } from 'lucide-react';
import {
  BAG_CATEGORIES,
  BagCategory,
  BagFormValues,
  BLUEPRINT_LIMITS,
  CurrencyCode,
} from '../types/catalog';
import { compressImageFile } from '../utils/imageProcessor';

interface BatchRow {
  tempId: string;
  imageUrl: string;
  name: string;
  category: BagCategory;
  price: string;
  colorName: string;
  leatherType: string;
}

interface BatchUploadModalProps {
  currency: CurrencyCode;
  onClose: () => void;
  onSaveBatch: (items: BagFormValues[]) => Promise<void>;
}

function cleanFileNameToTitle(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^/.]+$/, '');
  const spaced = withoutExt.replace(/[-_]+/g, ' ').trim();
  if (!spaced) return 'Leather Bag';
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function BatchUploadModal({
  currency,
  onClose,
  onSaveBatch,
}: BatchUploadModalProps) {
  const [rows, setRows] = useState<BatchRow[]>([]);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files).slice(0, 12);
    setProcessing(true);
    setError(null);

    try {
      const processed: BatchRow[] = [];
      for (const file of fileArray) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageFile(file);
        processed.push({
          tempId: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          imageUrl: dataUrl,
          name: cleanFileNameToTitle(file.name).slice(0, BLUEPRINT_LIMITS.nameMaxLength),
          category: 'Totes',
          price: '250',
          colorName: '',
          leatherType: '',
        });
      }
      if (processed.length === 0) {
        setError('Please select valid PNG, JPEG, or WebP image files.');
      } else {
        setRows((prev) => [...prev, ...processed]);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to process one or more photos.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const updateRow = <K extends keyof BatchRow>(
    tempId: string,
    key: K,
    value: BatchRow[K]
  ) => {
    setRows((prev) =>
      prev.map((row) => (row.tempId === tempId ? { ...row, [key]: value } : row))
    );
  };

  const removeRow = (tempId: string) => {
    setRows((prev) => prev.filter((row) => row.tempId !== tempId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rows.length === 0) {
      setError('Upload at least one bag photo first.');
      return;
    }

    for (const row of rows) {
      const priceNum = Number(row.price);
      if (!row.name.trim()) {
        setError('Every bag needs a name.');
        return;
      }
      if (!Number.isFinite(priceNum) || priceNum <= 0 || priceNum > BLUEPRINT_LIMITS.maxPrice) {
        setError(`Enter a valid price for "${row.name}".`);
        return;
      }
    }

    setSaving(true);
    setError(null);
    try {
      const payload: BagFormValues[] = rows.map((row, index) => ({
        name: row.name.trim(),
        sku: `BAG-${Date.now().toString().slice(-4)}-${index + 1}`,
        category: row.category,
        leatherType: row.leatherType.trim(),
        colorName: row.colorName.trim(),
        colorHex: '#6F3B22',
        price: row.price,
        dimensions: '',
        weight: '',
        hardware: '',
        lining: '',
        availability: 'In Stock',
        visibility: 'public',
        imageUrl: row.imageUrl,
        description: '',
        craftNotes: '',
      }));
      await onSaveBatch(payload);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not list your bags.'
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
      aria-labelledby="batch-upload-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="bg-white border border-[#E4DFD7] max-w-4xl w-full my-auto shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E4DFD7] flex items-center justify-between bg-[#F9F8F6]">
          <div>
            <h2
              id="batch-upload-title"
              className="font-serif text-2xl font-semibold text-[#1A1816]"
            >
              Bulk Upload Your Collection
            </h2>
            <p className="text-xs text-[#6B655E]">
              Select multiple photos of your leather bags to list them all at once.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-2 text-[#5A5248] hover:text-[#1A1816] cursor-pointer"
            aria-label="Close bulk upload"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="p-3 bg-[#FBF3F1] border border-[#E6C9C3] text-xs text-[#6B271A]"
            >
              {error}
            </div>
          )}

          {/* Multi-file dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              void handleFiles(e.dataTransfer.files);
            }}
            className={`border border-dashed p-6 text-center transition-colors ${
              dragActive
                ? 'border-[#3D2817] bg-[#F2EFE9]'
                : 'border-[#C7BFB3] bg-[#F9F8F6]'
            }`}
          >
            <p className="text-sm font-medium text-[#1A1816] mb-1">
              Drop up to 12 leather bag photos here
            </p>
            <p className="text-xs text-[#6B655E] mb-4">
              Each photo becomes a catalog entry you can name and price below.
            </p>
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#3D2817] text-[#F9F8F6] hover:bg-[#2A1B0F] cursor-pointer">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{processing ? 'Processing Photos...' : 'Select Bag Photos'}</span>
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  void handleFiles(e.target.files);
                  e.target.value = '';
                }}
                disabled={processing || saving}
                className="sr-only"
              />
            </label>
          </div>

          {rows.length > 0 && (
            <div className="space-y-3">
              {rows.map((row) => (
                <div
                  key={row.tempId}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-3 border border-[#E4DFD7] bg-[#F9F8F6]"
                >
                  <div className="md:col-span-2 aspect-[4/3] bg-[#EFECE5] overflow-hidden">
                    <img
                      src={row.imageUrl}
                      alt={row.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-[11px] text-[#6B655E] mb-1">
                      Bag Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={row.name}
                      onChange={(e) => updateRow(row.tempId, 'name', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D8D1C7]"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] text-[#6B655E] mb-1">
                      Category
                    </label>
                    <select
                      value={row.category}
                      onChange={(e) =>
                        updateRow(row.tempId, 'category', e.target.value as BagCategory)
                      }
                      className="w-full px-2 py-1.5 text-xs bg-white border border-[#D8D1C7]"
                    >
                      {BAG_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] text-[#6B655E] mb-1">
                      Price ({currency}) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={row.price}
                      onChange={(e) => updateRow(row.tempId, 'price', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs tabular-nums bg-white border border-[#D8D1C7]"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] text-[#6B655E] mb-1">
                      Color / Hide
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Tan"
                      value={row.colorName}
                      onChange={(e) => updateRow(row.tempId, 'colorName', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D8D1C7]"
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end pt-4 md:pt-0">
                    <button
                      type="button"
                      onClick={() => removeRow(row.tempId)}
                      className="p-2 text-[#8A8279] hover:text-[#8C3B2B] cursor-pointer"
                      aria-label={`Remove ${row.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-[#E4DFD7] flex items-center justify-between gap-3">
            <span className="text-xs text-[#6B655E] tabular-nums">
              {rows.length} {rows.length === 1 ? 'bag' : 'bags'} ready to list
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium border border-[#D8D1C7] text-[#1A1816] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || processing || rows.length === 0}
                className="px-5 py-2 text-xs font-medium bg-[#3D2817] text-[#F9F8F6] hover:bg-[#2A1B0F] disabled:opacity-50 cursor-pointer"
              >
                {saving
                  ? 'Publishing...'
                  : `List ${rows.length} ${rows.length === 1 ? 'Bag' : 'Bags'}`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
