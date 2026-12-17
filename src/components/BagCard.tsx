import { Plus, Check } from 'lucide-react';
import { BagItem, CurrencyCode } from '../types/catalog';
import { formatPrice } from '../utils/imageProcessor';
import { BagImage } from './BagImage';

interface BagCardProps {
  bag: BagItem;
  currency: CurrencyCode;
  inShortlist: boolean;
  onSelect: (bag: BagItem) => void;
  onToggleShortlist: (bag: BagItem) => void;
}

export function BagCard({
  bag,
  currency,
  inShortlist,
  onSelect,
  onToggleShortlist,
}: BagCardProps) {
  return (
    <article className="group flex flex-col bg-white border border-[#E4DFD7] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-12px_rgba(26,24,22,0.12)]">
      {/* Image stage (uniform 1:1 boutique ratio) */}
      <button
        type="button"
        onClick={() => onSelect(bag)}
        className="relative aspect-square w-full overflow-hidden bg-[#F2EFE9] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D2817]"
        aria-label={`Inspect ${bag.name}`}
      >
        <BagImage
          src={bag.imageUrl}
          alt={`${bag.name}${bag.colorName ? ` in ${bag.colorName}` : ''}`}
          title={bag.name}
          className="w-full h-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02]"
        />
      </button>

      {/* Clean Metadata Block */}
      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.12em] text-[#6B655E] mb-1.5">
            <span className="truncate">
              {bag.category}
              {bag.colorName ? ` · ${bag.colorName}` : ''}
              {bag.visibility === 'private' ? ' · Draft' : ''}
            </span>
            <span className="font-mono text-[11px] shrink-0 text-[#8A8279]">
              {bag.sku}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelect(bag)}
            className="text-left w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3D2817]"
          >
            <h3 className="text-base font-semibold text-[#1A1816] group-hover:text-[#3D2817] transition-colors line-clamp-1 font-sans">
              {bag.name}
            </h3>
          </button>

          {bag.leatherType && (
            <p className="text-xs text-[#6B655E] mt-1 line-clamp-1">
              {bag.leatherType}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-[#F0ECE4] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span className="text-[15px] font-medium tabular-nums text-[#1A1816]">
              {formatPrice(bag.price, currency)}
            </span>
            <span className="text-xs text-[#6B655E] truncate">
              {bag.availability}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onToggleShortlist(bag)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3D2817] ${
              inShortlist
                ? 'bg-[#3D2817] text-[#F9F8F6]'
                : 'border border-[#D8D1C7] text-[#1A1816] hover:border-[#3D2817] hover:bg-[#F9F8F6]'
            }`}
            aria-label={
              inShortlist
                ? `Remove ${bag.name} from shortlist`
                : `Add ${bag.name} to shortlist`
            }
          >
            {inShortlist ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Shortlist</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
