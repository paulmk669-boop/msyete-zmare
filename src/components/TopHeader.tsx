import { Presentation } from 'lucide-react';
import { PdfCoverLogo } from './AngelArtwork';

export type ActiveWorkspaceView = 'studio' | 'lab' | 'schedule' | 'quiz' | 'features';

interface TopHeaderProps {
  activeView: ActiveWorkspaceView;
  onSelectView: (view: ActiveWorkspaceView) => void;
  onOpenStageMode: () => void;
}

export function TopHeader({
  activeView,
  onSelectView,
  onOpenStageMode,
}: TopHeaderProps) {
  const navItems: { id: ActiveWorkspaceView; label: string }[] = [
    { id: 'studio', label: 'መዝሙራት' },
    { id: 'lab', label: 'የድምፅ ላብራቶሪ' },
    { id: 'schedule', label: 'የ7 ቀን መርሀግብር' },
    { id: 'quiz', label: 'የቃል ጥናት ፈተና' },
    { id: 'features', label: '54+ መሳሪያዎች' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)]/95 backdrop-blur-sm no-print">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3 sm:gap-8">
        {/* Zone 1: Official Page-1 PDF Crest + Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('studio')}
          className="flex items-center gap-2 sm:gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)] rounded"
        >
          <PdfCoverLogo variant="compact" className="w-8 h-8 shrink-0" />
          <span className="font-display-ethiopic text-base sm:text-lg font-bold tracking-tight text-[var(--accent-burgundy)]">
            ምሴተ ዝማሬ
          </span>
        </button>

        {/* Zone 2: Concise single-line nav links (Desktop) */}
        <nav
          aria-label="ዋና ማውጫ"
          className="hidden lg:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'border-[var(--accent-gold)] text-[var(--accent-burgundy)] font-semibold'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenStageMode}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[38px] rounded-lg bg-[#5B0E1E] text-[#FBF5E8] text-xs sm:text-sm font-medium hover:bg-[#741327] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Presentation className="w-4 h-4" aria-hidden="true" />
            <span>የመድረክ እይታ</span>
          </button>
        </div>
      </div>
    </header>
  );
}
