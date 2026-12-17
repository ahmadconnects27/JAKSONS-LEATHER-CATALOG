interface TopBarProps {
  brandName: string;
  shortlistCount: number;
  onOpenShortlist: () => void;
  onPrintLookbook: () => void;
  onAddBag: () => void;
  onBulkUpload: () => void;
}

export function TopBar({
  brandName,
  shortlistCount,
  onOpenShortlist,
  onPrintLookbook,
  onAddBag,
  onBulkUpload,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#F9F8F6]/95 backdrop-blur-sm border-b border-[#E4DFD7] no-print">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="font-serif text-2xl font-semibold tracking-tight text-[#1A1816] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D2817]"
        >
          {brandName}
        </a>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A5248]"
        >
          <a
            href="#collection"
            className="hover:text-[#1A1816] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            My Collection
          </a>
          <button
            type="button"
            onClick={onBulkUpload}
            className="hover:text-[#1A1816] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Bulk Upload
          </button>
          <button
            type="button"
            onClick={onPrintLookbook}
            className="hover:text-[#1A1816] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Print Catalog
          </button>
          <button
            type="button"
            onClick={onOpenShortlist}
            className="hover:text-[#1A1816] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer"
          >
            Shortlist ({shortlistCount})
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onAddBag}
            className="px-4 py-2 text-xs font-medium tracking-wide bg-[#3D2817] text-[#F9F8F6] hover:bg-[#2A1B0F] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D2817]"
          >
            List a Bag
          </button>
        </div>
      </div>
    </header>
  );
}
