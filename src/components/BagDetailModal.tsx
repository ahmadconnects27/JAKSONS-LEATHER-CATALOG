import { useState } from 'react';
import { X, Check, Plus, Pencil, Trash2, Eye, EyeOff, Archive } from 'lucide-react';
import { BagItem, CurrencyCode } from '../types/catalog';
import { formatPrice } from '../utils/imageProcessor';
import { BagImage } from './BagImage';

interface BagDetailModalProps {
  bag: BagItem;
  currency: CurrencyCode;
  canManage: boolean;
  inShortlist: boolean;
  onClose: () => void;
  onToggleShortlist: (bag: BagItem) => void;
  onEdit: (bag: BagItem) => void;
  onToggleVisibility: (bag: BagItem) => Promise<void>;
  onToggleArchive: (bag: BagItem) => Promise<void>;
  onDelete: (bag: BagItem) => Promise<void>;
}

export function BagDetailModal({
  bag,
  currency,
  canManage,
  inShortlist,
  onClose,
  onToggleShortlist,
  onEdit,
  onToggleVisibility,
  onToggleArchive,
  onDelete,
}: BagDetailModalProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const handleAction = async (fn: () => Promise<void>) => {
    setBusyAction(true);
    try {
      await fn();
    } finally {
      setBusyAction(false);
    }
  };

  const specs = [
    { label: 'Leather', value: bag.leatherType, mono: false },
    { label: 'Dimensions', value: bag.dimensions, mono: true },
    { label: 'Weight', value: bag.weight, mono: true },
    { label: 'Hardware', value: bag.hardware, mono: false },
    { label: 'Interior Lining', value: bag.lining, mono: false },
  ].filter((s) => Boolean(s.value));

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1A1816]/50 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6 overflow-y-auto no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bag-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F9F8F6] border border-[#E4DFD7] max-w-4xl w-full my-auto shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4DFD7] bg-white">
          <div className="flex items-center gap-3 text-xs text-[#6B655E]">
            <span className="uppercase tracking-[0.12em]">{bag.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{bag.sku}</span>
            {bag.visibility === 'private' && (
              <>
                <span aria-hidden="true">·</span>
                <span>Private Draft</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#5A5248] hover:text-[#1A1816] transition-colors cursor-pointer"
            aria-label="Close detail view"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 bg-[#F2EFE9] flex flex-col justify-between p-6">
            <div className="aspect-square w-full overflow-hidden bg-[#EBE6DC]">
              <BagImage
                src={bag.imageUrl}
                alt={bag.name}
                title={bag.name}
                className="w-full h-full object-cover"
              />
            </div>

            {bag.colorName && (
              <div className="mt-5 pt-4 border-t border-[#E0D9CE] flex items-center justify-between text-xs text-[#5A5248]">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-4 h-4 border border-black/15 inline-block shrink-0"
                    style={{ backgroundColor: bag.colorHex }}
                    aria-hidden="true"
                  />
                  <span>
                    Colorway: <strong className="font-medium text-[#1A1816]">{bag.colorName}</strong>
                  </span>
                </div>
                <span className="font-mono text-[11px] uppercase">{bag.colorHex}</span>
              </div>
            )}
          </div>

          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between bg-white">
            <div>
              <h2
                id="bag-detail-title"
                className="font-serif text-3xl font-semibold text-[#1A1816] leading-tight mb-2"
              >
                {bag.name}
              </h2>

              <div className="flex items-center gap-3 mb-5">
                <span className="text-xl font-medium tabular-nums text-[#1A1816]">
                  {formatPrice(bag.price, currency)}
                </span>
                <span aria-hidden="true" className="text-[#C7BFB3]">·</span>
                <span className="text-sm text-[#5A5248]">{bag.availability}</span>
              </div>

              {bag.description && (
                <p className="text-sm text-[#423D37] leading-relaxed mb-6">
                  {bag.description}
                </p>
              )}

              {specs.length > 0 && (
                <dl className="border-t border-[#E4DFD7] divide-y divide-[#F0ECE4] text-sm">
                  {specs.map((spec) => (
                    <div key={spec.label} className="py-2.5 flex justify-between gap-4">
                      <dt className="text-[#6B655E] shrink-0">{spec.label}</dt>
                      <dd
                        className={`text-right text-[#1A1816] ${
                          spec.mono ? 'font-mono text-xs tabular-nums pt-0.5' : 'font-medium'
                        }`}
                      >
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {bag.craftNotes && (
                <div className="mt-5 pt-4 border-t border-[#E4DFD7]">
                  <p className="text-xs uppercase tracking-[0.12em] text-[#6B655E] mb-1.5">
                    Notes
                  </p>
                  <p className="text-xs text-[#5A5248] leading-relaxed">
                    {bag.craftNotes}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-8 pt-5 border-t border-[#E4DFD7] space-y-3">
              <button
                type="button"
                onClick={() => onToggleShortlist(bag)}
                className={`w-full py-3 px-5 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  inShortlist
                    ? 'bg-[#1A1816] text-[#F9F8F6] hover:bg-[#3D2817]'
                    : 'bg-[#3D2817] text-[#F9F8F6] hover:bg-[#2A1B0F]'
                }`}
              >
                {inShortlist ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Saved in Shortlist</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Add to Shortlist</span>
                  </>
                )}
              </button>

              {canManage && (
                <div className="pt-2 space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={busyAction || bag.availability === 'Archived'}
                      onClick={() => onEdit(bag)}
                      title={
                        bag.availability === 'Archived'
                          ? 'Restore piece before editing details'
                          : 'Edit bag details'
                      }
                      className="px-3 py-2 text-xs font-medium border border-[#D8D1C7] text-[#1A1816] hover:border-[#3D2817] disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleAction(() => onToggleVisibility(bag))}
                      className="px-3 py-2 text-xs font-medium border border-[#D8D1C7] text-[#1A1816] hover:border-[#3D2817] disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {bag.visibility === 'public' ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Make Draft</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Publish</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleAction(() => onToggleArchive(bag))}
                      className="px-3 py-2 text-xs font-medium border border-[#D8D1C7] text-[#1A1816] hover:border-[#3D2817] disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{bag.availability === 'Archived' ? 'Restore' : 'Archive'}</span>
                    </button>
                  </div>

                  {!confirmDelete ? (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => setConfirmDelete(true)}
                      className="w-full py-2 text-xs text-[#8C3B2B] hover:text-[#6B271A] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove from Catalog</span>
                    </button>
                  ) : (
                    <div className="p-3 bg-[#FBF3F1] border border-[#E6C9C3] flex items-center justify-between gap-3">
                      <span className="text-xs text-[#6B271A]">
                        Remove this bag permanently?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="px-2.5 py-1 text-xs border border-[#D8D1C7] bg-white text-[#1A1816] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => handleAction(() => onDelete(bag))}
                          className="px-2.5 py-1 text-xs bg-[#8C3B2B] text-white hover:bg-[#6B271A] cursor-pointer"
                        >
                          Confirm
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
