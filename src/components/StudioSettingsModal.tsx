import React, { useState } from 'react';
import { X } from 'lucide-react';
import { BLUEPRINT_LIMITS, CurrencyCode, StudioProfile } from '../types/catalog';

interface StudioSettingsModalProps {
  profile: Omit<StudioProfile, 'ownerId'>;
  onClose: () => void;
  onSave: (values: Omit<StudioProfile, 'ownerId'>) => Promise<void>;
}

export function StudioSettingsModal({
  profile,
  onClose,
  onSave,
}: StudioSettingsModalProps) {
  const [form, setForm] = useState(profile);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.brandName.trim() || form.brandName.trim().length > BLUEPRINT_LIMITS.brandNameMaxLength) {
      setError('Catalog name must be between 1 and 80 characters.');
      return;
    }
    if (!form.tagline.trim() || form.tagline.trim().length > BLUEPRINT_LIMITS.taglineMaxLength) {
      setError('Subtitle must be between 1 and 140 characters.');
      return;
    }
    if (form.originCity.trim().length > BLUEPRINT_LIMITS.originCityMaxLength) {
      setError('Location must be at most 80 characters.');
      return;
    }
    if (form.craftStatement.trim().length > BLUEPRINT_LIMITS.craftStatementMaxLength) {
      setError('About statement must be at most 600 characters.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        ...form,
        brandName: form.brandName.trim(),
        tagline: form.tagline.trim(),
        originCity: form.originCity.trim(),
        craftStatement: form.craftStatement.trim(),
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not update catalog settings.'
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
      aria-labelledby="studio-settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="bg-white border border-[#E4DFD7] max-w-lg w-full shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E4DFD7] flex items-center justify-between bg-[#F9F8F6]">
          <h2
            id="studio-settings-title"
            className="font-serif text-2xl font-semibold text-[#1A1816]"
          >
            Catalog Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#5A5248] hover:text-[#1A1816] cursor-pointer"
            aria-label="Close catalog settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 bg-[#FBF3F1] border border-[#E6C9C3] text-xs text-[#6B271A]"
            >
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
              Catalog / Brand Name *
            </label>
            <input
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.brandNameMaxLength}
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
                Location / Subtitle
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.originCityMaxLength}
                value={form.originCity}
                onChange={(e) => setForm({ ...form, originCity: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
                Currency
              </label>
              <select
                value={form.currency}
                onChange={(e) =>
                  setForm({ ...form, currency: e.target.value as CurrencyCode })
                }
                className="w-full px-3 py-2 text-sm bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
              Collection Tagline *
            </label>
            <input
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.taglineMaxLength}
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1A1816] mb-1.5">
              Collection Notes (Optional)
            </label>
            <textarea
              rows={3}
              maxLength={BLUEPRINT_LIMITS.craftStatementMaxLength}
              value={form.craftStatement}
              onChange={(e) => setForm({ ...form, craftStatement: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F9F8F6] border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
            />
          </div>

          <div className="pt-4 border-t border-[#E4DFD7] flex items-center justify-end gap-3">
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
              disabled={saving}
              className="px-5 py-2 text-xs font-medium bg-[#3D2817] text-[#F9F8F6] hover:bg-[#2A1B0F] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
