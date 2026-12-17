import { useState } from 'react';
import { X, Trash2, Printer, Copy, Check } from 'lucide-react';
import { BagItem, CurrencyCode } from '../types/catalog';
import { formatPrice } from '../utils/imageProcessor';
import { BagImage } from './BagImage';

interface ShortlistDrawerProps {
  open: boolean;
  items: BagItem[];
  currency: CurrencyCode;
  brandName: string;
  onClose: () => void;
  onRemove: (bagId: string) => void;
  onClear: () => void;
  onPrint: () => void;
}

export function ShortlistDrawer({
  open,
  items,
  currency,
  brandName,
  onClose,
  onRemove,
  onClear,
  onPrint,
}: ShortlistDrawerProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const totalValue = items.reduce((sum, item) => sum + item.price, 0);

  const handleCopySummary = async () => {
    const lines = [
      `${brandName} — Selected Leather Bag Shortlist`,
      '-------------------------------------------',
      ...items.map(
        (item) =>
          `• ${item.name} (${item.sku}) — ${item.colorName} ${item.leatherType} — ${formatPrice(item.price, currency)} [${item.availability}]`
      ),
      '-------------------------------------------',
      `Total Estimated Value: ${formatPrice(totalValue, currency)}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored silently if clipboard unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1A1816]/45 backdrop-blur-[2px] flex justify-end no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Catalog shortlist drawer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F9F8F6] w-full max-w-md h-full border-l border-[#E4DFD7] flex flex-col justify-between shadow-2xl">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E4DFD7] bg-white flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#1A1816]">
              Curated Shortlist
            </h2>
            <p className="text-xs text-[#6B655E] mt-0.5 tabular-nums">
              {items.length} {items.length === 1 ? 'piece' : 'pieces'} selected
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#5A5248] hover:text-[#1A1816] cursor-pointer"
            aria-label="Close shortlist drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Itemized list */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-serif text-xl text-[#1A1816] mb-2">
                Your shortlist is empty
              </p>
              <p className="text-sm text-[#6B655E] max-w-xs mx-auto">
                Save leather bags from the catalog to compare dimensions, prepare a line sheet, or share specifications.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex gap-4 bg-white border border-[#E4DFD7] p-3"
              >
                <div className="w-24 aspect-[4/3] bg-[#F2EFE9] shrink-0 overflow-hidden">
                  <BagImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#1A1816] truncate">
                        {item.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        className="text-[#8A8279] hover:text-[#8C3B2B] transition-colors cursor-pointer shrink-0"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#6B655E] truncate mt-0.5">
                      {item.colorName} · {item.dimensions}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-2">
                    <span className="font-mono text-[#6B655E]">{item.sku}</span>
                    <span className="font-medium tabular-nums text-[#1A1816]">
                      {formatPrice(item.price, currency)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Summary & Actions */}
        {items.length > 0 && (
          <div className="p-6 border-t border-[#E4DFD7] bg-white space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs uppercase tracking-[0.12em] text-[#6B655E]">
                Catalog Total
              </span>
              <span className="text-xl font-medium tabular-nums text-[#1A1816]">
                {formatPrice(totalValue, currency)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleCopySummary}
                className="px-4 py-2.5 text-xs font-medium border border-[#D8D1C7] text-[#1A1816] hover:border-[#3D2817] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#3D2817]" aria-hidden="true" />
                    <span>Copied Specs</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Line Sheet</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setTimeout(onPrint, 120);
                }}
                className="px-4 py-2.5 text-xs font-medium bg-[#3D2817] text-[#F9F8F6] hover:bg-[#2A1B0F] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print Sheet</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClear}
              className="w-full py-1.5 text-xs text-[#6B655E] hover:text-[#1A1816] cursor-pointer"
            >
              Clear Shortlist
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
