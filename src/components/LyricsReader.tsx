import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Star,
  Copy,
  Check,
  FileText,
  Printer,
  Eye,
  EyeOff,
  Bookmark,
  Moon,
  Sun,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ListPlus,
  BookOpen,
  Radio,
  SlidersHorizontal,
} from 'lucide-react';
import type { Mezmur } from '../data/mezmurs';
import type { CustomPlaylist } from './MezmurSidebar';
import type { YouTubePlaybackState } from './YouTubeStudioPanel';
import {
  formatTime,
  maskWordsForPractice,
  parseRepeatMarker,
  type MasteryStatus,
  type MezmurUserProgress,
} from '../utils/rehearsalLogic';
import { buildMezmurTimeline, resolveSyncedPosition } from '../utils/audioSyncLogic';

interface LyricsReaderProps {
  mezmur: Mezmur;
  progress: MezmurUserProgress;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onUpdateStatus: (status: MasteryStatus) => void;
  onToggleFavorite: () => void;
  onUpdateNotes: (notes: string) => void;
  onAddTimestamp: (stanzaId: string, seconds: number, label: string) => void;
  onRemoveTimestamp: (stanzaId: string) => void;
  onSeekToTimestamp: (seconds: number) => void;
  currentVideoTime: number;
  playbackState: YouTubePlaybackState;
  onTogglePlayAudio: () => void;
  onOpenPdfAtPage: (page: number) => void;
  onPrevMezmur: () => void;
  onNextMezmur: () => void;
  playlists: CustomPlaylist[];
  onToggleMezmurInPlaylist: (playlistId: string, mezmurId: string) => void;
}

const GEEZ_GLOSSARY: Record<string, string> = {
  'ዮም': 'ዛሬ (Today)',
  'ጎል': 'በረት / የከብቶች ማደሪያ (Manger)',
  'አፅርቅት': 'ጨርቅ / መጠቅለያ (Swaddling clothes)',
  'ተጠብለለ': 'ተጠቀለለ (Was wrapped)',
  'በእንተ': 'ስለ / በምክንያት (Because of / Concerning)',
  'ፍሥሐ': 'ደስታ (Joy / Gladness)',
  'ሰብሐዎ': 'አመስግኑት (Praise Him)',
  'ንሴብሖ': 'እናመሰግነዋለን (We praise Him)',
  'ኲሉ': 'ሁሉ (All / Every)',
  'ቤዛ': 'መድኃኒት / አዳኝ (Redeemer / Ransom)',
  'ጸናጽል': 'የመዝሙር የብር/ነሐስ መሣሪያ (Sistrum)',
  'ሶበ': 'በ… ጊዜ (When)',
  'ነዋ': 'እነሆ (Behold)',
};

const STATUS_OPTIONS: { value: MasteryStatus; label: string }[] = [
  { value: 'unstarted', label: 'አልተጀመረም' },
  { value: 'practicing', label: 'በልምምድ ላይ' },
  { value: 'memorized', label: 'በቃል ተይዟል' },
  { value: 'mastered', label: 'ተጠናቅቋል' },
];

export function LyricsReader({
  mezmur,
  progress,
  darkMode,
  onToggleDarkMode,
  onUpdateStatus,
  onToggleFavorite,
  onUpdateNotes,
  onAddTimestamp,
  onRemoveTimestamp,
  onSeekToTimestamp,
  currentVideoTime,
  playbackState,
  onTogglePlayAudio,
  onOpenPdfAtPage,
  onPrevMezmur,
  onNextMezmur,
  playlists,
  onToggleMezmurInPlaylist,
}: LyricsReaderProps) {
  const [fontSize, setFontSize] = useState(20);
  const [hidePercent, setHidePercent] = useState<0 | 25 | 50 | 75 | 100>(0);
  const [revealedWords, setRevealedWords] = useState<Record<string, boolean>>({});
  const [showTranslations, setShowTranslations] = useState(true);
  const [focusStanzaIndex, setFocusStanzaIndex] = useState<number | null>(null);
  const [autoScroll, setAutoScroll] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(2);
  const [followAudio, setFollowAudio] = useState(true);
  const [syncOffsetSec, setSyncOffsetSec] = useState(0);
  const [showMobileTools, setShowMobileTools] = useState(false);
  const [repeatCounts, setRepeatCounts] = useState<Record<string, number>>({});
  const [copiedLyrics, setCopiedLyrics] = useState(false);
  const [showGlossary, setShowGlossary] = useState(false);
  const [showPlaylistMenu, setShowPlaylistMenu] = useState(false);

  const readerContainerRef = useRef<HTMLDivElement | null>(null);
  const stanzaRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    setRevealedWords({});
    setRepeatCounts({});
    setFocusStanzaIndex(null);
    setAutoScroll(false);
    setSyncOffsetSec(0);
    if (readerContainerRef.current) {
      readerContainerRef.current.scrollTop = 0;
    }
  }, [mezmur.id]);

  useEffect(() => {
    if (!autoScroll) return;
    const id = window.setInterval(() => {
      if (readerContainerRef.current) {
        readerContainerRef.current.scrollTop += scrollSpeed;
      }
    }, 60);
    return () => window.clearInterval(id);
  }, [autoScroll, scrollSpeed]);

  // Adaptive Timeline matching Stage Projector View
  const timeline = useMemo(
    () =>
      buildMezmurTimeline(mezmur, {
        totalDurationSec: playbackState.duration,
        startOffsetSec: mezmur.defaultStartSec ?? 0,
        pinnedTimestamps: progress.timestamps,
        syncOffsetSec,
      }),
    [mezmur, playbackState.duration, progress.timestamps, syncOffsetSec]
  );

  const hasAudioActivity = playbackState.isPlaying || playbackState.currentTime > 0.4;
  const syncedPos = useMemo(() => {
    if (!followAudio || !hasAudioActivity) return null;
    return resolveSyncedPosition(timeline, playbackState.currentTime);
  }, [followAudio, hasAudioActivity, timeline, playbackState.currentTime]);

  const syncedStanzaIndex = syncedPos?.stanzaIndex ?? -1;

  // Auto-scroll active stanza cleanly into center when following audio
  useEffect(() => {
    if (!followAudio || !playbackState.isPlaying || syncedStanzaIndex < 0) return;
    const activeStanza = mezmur.stanzas[syncedStanzaIndex];
    const el = activeStanza ? stanzaRefs.current[activeStanza.id] : null;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [followAudio, playbackState.isPlaying, syncedStanzaIndex, mezmur.stanzas]);

  const handleCopyLyrics = async () => {
    const lines = mezmur.stanzas
      .map((s) =>
        s.lines
          .map((l) => (l.response ? `${l.text}  |  ${l.response}` : l.text))
          .join('\n')
      )
      .join('\n\n');
    const formatted = `${mezmur.number === 0 ? '★' : mezmur.number}. ${mezmur.title}\n\n${lines}\n\n— ተክለ ሥላሴ ሰንበት ትምህርት ቤት ሚድያ ክፍል (@tekleslase7)`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedLyrics(true);
      window.setTimeout(() => setCopiedLyrics(false), 2000);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleCycleRepeat = (key: string, maxCount: number) => {
    setRepeatCounts((prev) => {
      const current = prev[key] ?? 0;
      const next = current >= maxCount ? 0 : current + 1;
      return { ...prev, [key]: next };
    });
  };

  const renderLineText = (text: string, lineKey: string) => {
    const tokens = maskWordsForPractice(text, hidePercent);
    return (
      <span>
        {tokens.map((tok) => {
          const wordKey = `${lineKey}-${tok.index}`;
          const isHidden = tok.hidden && !revealedWords[wordKey];
          if (!isHidden) {
            return <span key={wordKey}>{tok.word} </span>;
          }
          return (
            <button
              key={wordKey}
              type="button"
              onClick={() =>
                setRevealedWords((prev) => ({ ...prev, [wordKey]: true }))
              }
              title="ቃሉን ለማየት ይንኩ"
              className="inline-block px-2 mx-0.5 rounded bg-[var(--border-hairline)] text-transparent select-none hover:bg-[var(--accent-gold)]/40 cursor-pointer"
            >
              {tok.word}
            </button>
          );
        })}
      </span>
    );
  };

  return (
    <section
      aria-label="የመዝሙር ንባብ እና ልምምድ"
      className="flex flex-col h-full min-w-0 bg-[var(--bg-canvas)]"
    >
      {/* Top Reader Toolbar: Compact Primary Row + Collapsible Tools on Mobile */}
      <div className="px-3 sm:px-6 py-2.5 sm:py-3 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-2.5 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onPrevMezmur}
              aria-label="ቀዳሚ መዝሙር"
              className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onNextMezmur}
              aria-label="ቀጣይ መዝሙር"
              className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <label htmlFor="mastery-status-select" className="sr-only">
              የመዝሙሩ የጥናት ደረጃ
            </label>
            <select
              id="mastery-status-select"
              value={progress.status}
              onChange={(e) => onUpdateStatus(e.target.value as MasteryStatus)}
              className="px-2 py-1.5 min-h-[36px] text-xs font-medium rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onToggleFavorite}
              aria-pressed={progress.favorite}
              aria-label={progress.favorite ? 'ከተወዳጆች አንሳ' : 'ወደ ተወዳጆች ጨምር'}
              className={`p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                progress.favorite
                  ? 'border-[var(--accent-gold)] bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]'
                  : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Star className={`w-4 h-4 ${progress.favorite ? 'fill-current' : ''}`} />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowPlaylistMenu((v) => !v)}
                aria-label="ወደ ዝርዝር ጨምር"
                className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <ListPlus className="w-4 h-4" />
              </button>
              {showPlaylistMenu && (
                <div className="absolute left-0 mt-1.5 w-52 z-30 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] shadow-lg p-2 space-y-1">
                  <p className="text-xs font-medium px-2 py-1 text-[var(--text-secondary)]">
                    በዝርዝር ውስጥ አካትት
                  </p>
                  {playlists.map((pl) => {
                    const included = pl.mezmurIds.includes(mezmur.id);
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => onToggleMezmurInPlaylist(pl.id, mezmur.id)}
                        className="w-full text-left px-2 py-1.5 text-xs rounded hover:bg-[var(--bg-surface)] flex items-center justify-between cursor-pointer"
                      >
                        <span className="truncate">{pl.name}</span>
                        {included && <Check className="w-3.5 h-3.5 text-[#124D2E] dark:text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Compact Mobile Audio Play/Pause Toggle */}
            <button
              type="button"
              onClick={onTogglePlayAudio}
              aria-label={playbackState.isPlaying ? 'ድምፅ አቁም' : 'ድምፅ አጫውት'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-medium cursor-pointer ${
                playbackState.isPlaying
                  ? 'bg-[#D4A843] text-[#24040C]'
                  : 'bg-[#0F4A2B] text-[#FBF5E8]'
              }`}
            >
              {playbackState.isPlaying ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
              <span className="hidden xs:inline sm:inline">
                {playbackState.isPlaying ? 'አቁም' : 'አጫውት'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'የብራና ገጽታ (Light)' : 'የምሽት መቅደስ ገጽታ (Dark)'}
              className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer sm:hidden"
            >
              {darkMode ? <Sun className="w-4 h-4 text-[#E0B653]" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setShowMobileTools((v) => !v)}
              aria-expanded={showMobileTools}
              className={`sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg border text-xs cursor-pointer ${
                showMobileTools
                  ? 'border-[var(--accent-gold)] bg-[var(--bg-surface)] text-[var(--accent-burgundy)] font-semibold'
                  : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>መሳሪያ</span>
            </button>
          </div>
        </div>

        {/* Typography, Auto-Follow & Memorization Controls (always visible on sm+, toggleable on mobile) */}
        <div
          className={`${
            showMobileTools ? 'flex' : 'hidden sm:flex'
          } flex-wrap items-center gap-2 text-xs`}
        >
          <div className="flex items-center gap-1 border border-[var(--border-hairline)] rounded-lg px-2 py-1 min-h-[34px] bg-[var(--bg-canvas)]">
            <span className="text-[var(--text-secondary)]">ፊደል</span>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.max(15, s - 2))}
              aria-label="ፊደል አሳንስ"
              className="px-1.5 font-semibold hover:text-[var(--accent-burgundy)] cursor-pointer"
            >
              ሀ-
            </button>
            <span className="font-mono-tabular w-6 text-center">{fontSize}</span>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.min(32, s + 2))}
              aria-label="ፊደል አሳድግ"
              className="px-1.5 font-semibold hover:text-[var(--accent-burgundy)] cursor-pointer"
            >
              ሀ+
            </button>
          </div>

          {/* Live Audio Auto-Follow Toggle */}
          <button
            type="button"
            onClick={() => setFollowAudio((v) => !v)}
            aria-pressed={followAudio}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg border cursor-pointer whitespace-nowrap ${
              followAudio
                ? 'border-[#C49332] bg-[#C49332]/15 text-[var(--accent-burgundy)] font-semibold'
                : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>ከድምፅ ጋር ተከተል</span>
          </button>

          {/* Hide Words Memorization Trainer */}
          <div className="flex items-center gap-1 border border-[var(--border-hairline)] rounded-lg px-2 py-1 min-h-[34px] bg-[var(--bg-canvas)]">
            {hidePercent > 0 ? (
              <EyeOff className="w-3.5 h-3.5 text-[var(--accent-burgundy)]" aria-hidden="true" />
            ) : (
              <Eye className="w-3.5 h-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
            )}
            <label htmlFor="hide-words-select" className="text-[var(--text-secondary)]">
              መደበቂያ
            </label>
            <select
              id="hide-words-select"
              value={hidePercent}
              onChange={(e) => {
                setHidePercent(Number(e.target.value) as 0 | 25 | 50 | 75 | 100);
                setRevealedWords({});
              }}
              className="bg-transparent font-mono-tabular text-[var(--text-primary)] focus:outline-none cursor-pointer"
            >
              <option value={0}>0%</option>
              <option value={25}>25%</option>
              <option value={50}>50%</option>
              <option value={75}>75%</option>
              <option value={100}>100%</option>
            </select>
          </div>

          {/* Auto-Scroll Teleprompter */}
          <button
            type="button"
            onClick={() => setAutoScroll((v) => !v)}
            aria-pressed={autoScroll}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg border cursor-pointer whitespace-nowrap ${
              autoScroll
                ? 'border-[var(--accent-gold)] bg-[#5B0E1E] text-[#FBF5E8]'
                : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {autoScroll ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>ራስ-አንሸራታች</span>
          </button>

          {autoScroll && (
            <select
              aria-label="የማንሸራተቻ ፍጥነት"
              value={scrollSpeed}
              onChange={(e) => setScrollSpeed(Number(e.target.value))}
              className="px-1.5 py-1 min-h-[34px] rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-mono-tabular"
            >
              <option value={1}>1x</option>
              <option value={2}>2x</option>
              <option value={4}>4x</option>
            </select>
          )}

          <button
            type="button"
            onClick={() => setShowGlossary((v) => !v)}
            aria-pressed={showGlossary}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>የግዕዝ መፍቻ</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenPdfAtPage(mezmur.page)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PDF ገጽ {mezmur.page}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyLyrics}
            aria-label="ግጥሙን ኮፒ አድርግ"
            className="p-1.5 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {copiedLyrics ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            aria-label="አትም"
            className="hidden sm:flex p-1.5 min-w-[34px] min-h-[34px] items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'የብራና ገጽታ (Light)' : 'የምሽት መቅደስ ገጽታ (Dark)'}
            className="hidden sm:flex p-1.5 min-w-[34px] min-h-[34px] items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4 text-[#E0B653]" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Fine Sync Calibration Ribbon shown when live audio is active */}
        {hasAudioActivity && followAudio && syncedPos && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[var(--border-hairline)]/70 text-[11px]">
            <div className="flex items-center gap-2 text-[var(--accent-burgundy)] font-medium">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              <span>
                አሁን እየተዘመረ ያለው፦ አንቀጽ {syncedPos.stanzaIndex + 1} · መስመር {syncedPos.lineIndex + 1}
              </span>
              <span className="font-mono-tabular text-[var(--text-secondary)]">
                ({formatTime(playbackState.currentTime)})
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSyncOffsetSec((s) => s - 1)}
                className="px-2 py-0.5 rounded border border-[var(--border-hairline)] font-mono-tabular hover:bg-[var(--bg-surface)] cursor-pointer"
              >
                -1s
              </button>
              <button
                type="button"
                onClick={() => setSyncOffsetSec((s) => s + 1)}
                className="px-2 py-0.5 rounded border border-[var(--border-hairline)] font-mono-tabular hover:bg-[var(--bg-surface)] cursor-pointer"
              >
                +1s
              </button>
              {syncOffsetSec !== 0 && (
                <span className="font-mono-tabular text-[var(--text-secondary)]">
                  {syncOffsetSec > 0 ? `+${syncOffsetSec}s` : `${syncOffsetSec}s`}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Ge'ez Glossary Drawer (if active) */}
      {showGlossary && (
        <div className="px-4 sm:px-6 py-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs no-print">
          <div className="max-w-3xl mx-auto flex flex-wrap gap-x-6 gap-y-1.5">
            {Object.entries(GEEZ_GLOSSARY).map(([word, meaning]) => (
              <div key={word}>
                <span className="font-semibold text-[var(--accent-burgundy)]">{word}</span>
                <span className="text-[var(--text-secondary)]"> — {meaning}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Illuminated Manuscript Reading Body */}
      <div
        ref={readerContainerRef}
        className="flex-1 overflow-y-auto px-3 sm:px-8 py-4 sm:py-8 pb-20 lg:pb-8"
      >
        <div className="max-w-3xl mx-auto border border-[#C49332]/45 bg-[var(--bg-elevated)] px-3.5 sm:px-10 py-6 sm:py-10 rounded-xl">
          {/* Manuscript Header matching PDF Page 4-50 */}
          <div className="text-center space-y-3 pb-5 sm:pb-6 border-b border-[var(--border-hairline)]">
            <div className="flex items-center justify-center gap-3">
              <span className="h-px w-10 sm:w-12 bg-[#C49332]/60" />
              <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#4B0B1A] border-2 border-[#D4A843] text-[#F6D57A] font-numeral text-sm sm:text-base font-bold flex items-center justify-center">
                {mezmur.number === 0 ? '★' : mezmur.number}
              </span>
              <span className="h-px w-10 sm:w-12 bg-[#C49332]/60" />
            </div>

            <h1 className="font-display-ethiopic text-xl sm:text-3xl font-bold text-[var(--accent-burgundy)] text-balance">
              {mezmur.title}
            </h1>

            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-[var(--text-secondary)]">
              <span>{mezmur.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">ገጽ {mezmur.page}</span>
              <span aria-hidden="true">·</span>
              <span>ቅኝት፦ {mezmur.kignit}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">ምት፦ {mezmur.recommendedBpm} BPM ({mezmur.timeSignature})</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-xs no-print">
              <button
                type="button"
                onClick={() => setShowTranslations((v) => !v)}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline cursor-pointer"
              >
                {showTranslations ? 'ትርጉም ደብቅ' : 'ትርጉም አሳይ'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setFocusStanzaIndex((idx) => (idx === null ? 0 : null))}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline cursor-pointer"
              >
                {focusStanzaIndex === null ? 'በአንድ ስንኝ ትኩረት አድርግ' : 'ሁሉንም ስንኞች አሳይ'}
              </button>
              {hidePercent > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setRevealedWords({})}
                    className="inline-flex items-center gap-1 text-[var(--accent-burgundy)] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>ቃላትን እንደገና ደብቅ</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Stanzas */}
          <div className="py-5 sm:py-6 space-y-6 sm:space-y-8">
            {mezmur.stanzas.map((stanza, sIdx) => {
              const isSyncedStanza = syncedPos?.stanzaIndex === sIdx;
              const isDimmed =
                (focusStanzaIndex !== null && focusStanzaIndex !== sIdx) ||
                (syncedPos !== null && playbackState.isPlaying && !isSyncedStanza);
              const savedTimestamp = progress.timestamps.find((t) => t.stanzaId === stanza.id);
              const stanzaSlot = timeline[sIdx];

              return (
                <div
                  key={stanza.id}
                  ref={(el) => {
                    stanzaRefs.current[stanza.id] = el;
                  }}
                  onClick={() => {
                    if (focusStanzaIndex !== null) setFocusStanzaIndex(sIdx);
                  }}
                  className={`transition-all duration-300 rounded-xl px-2.5 sm:px-4 py-3 ${
                    isSyncedStanza
                      ? 'bg-[#C49332]/[0.08] ring-1 ring-[#C49332]/65 opacity-100'
                      : isDimmed
                        ? 'opacity-45 hover:opacity-85 cursor-pointer'
                        : 'opacity-100'
                  }`}
                >
                  {stanza.sectionTitle && (
                    <div className="text-center mb-3 sm:mb-4">
                      <span className="text-xs font-semibold tracking-wide text-[var(--accent-burgundy)] border-b border-[#C49332]/40 pb-1">
                        {stanza.sectionTitle}
                      </span>
                    </div>
                  )}

                  {/* Stanza Header Bar with Timestamp Pin */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 text-xs text-[var(--text-secondary)] no-print">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular font-medium">አንቀጽ {sIdx + 1}</span>
                      {stanzaSlot && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSeekToTimestamp(savedTimestamp ? savedTimestamp.seconds : stanzaSlot.startSec);
                          }}
                          title="ድምፁን ከዚህ አንቀጽ ጀምር"
                          className="font-mono-tabular text-[11px] text-[var(--accent-burgundy)] hover:underline cursor-pointer"
                        >
                          ▶ {formatTime(savedTimestamp ? savedTimestamp.seconds : stanzaSlot.startSec)}
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {savedTimestamp ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSeekToTimestamp(savedTimestamp.seconds);
                            }}
                            className="font-mono-tabular text-[var(--accent-burgundy)] hover:underline cursor-pointer"
                          >
                            📌 {formatTime(savedTimestamp.seconds)}
                          </button>
                          <button
                            type="button"
                            aria-label="ሰዓቱን አጥፋ"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveTimestamp(stanza.id);
                            }}
                            className="p-1 text-[var(--text-secondary)] hover:text-red-600 cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddTimestamp(
                              stanza.id,
                              Math.max(0, Math.round(currentVideoTime)),
                              `አንቀጽ ${sIdx + 1}`
                            );
                          }}
                          className="inline-flex items-center gap-1 py-0.5 hover:text-[var(--text-primary)] cursor-pointer"
                          title="አሁን ያለውን የዩቲዩብ ሰዓት በዚህ ስንኝ ላይ አስር"
                        >
                          <Bookmark className="w-3 h-3" />
                          <span>ድምፁ እዚህ ነው ({formatTime(currentVideoTime)})</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Lines */}
                  <div
                    className="space-y-2 text-center font-display-ethiopic leading-relaxed text-[clamp(16px,4.4vw,22px)] sm:text-[length:var(--reader-font-size)]"
                    style={{ '--reader-font-size': `${fontSize}px` } as React.CSSProperties}
                  >
                    {stanza.lines.map((line, lIdx) => {
                      const lineKey = `${stanza.id}-l${lIdx}`;
                      const parsed = parseRepeatMarker(line.text);
                      const count = repeatCounts[lineKey] ?? 0;
                      const isActiveLine = isSyncedStanza && syncedPos?.lineIndex === lIdx;

                      if (line.response) {
                        return (
                          <div
                            key={lineKey}
                            className={`grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-1 sm:gap-4 py-1 px-2 rounded-lg transition-colors ${
                              isActiveLine ? 'bg-[#C49332]/15 font-semibold' : ''
                            }`}
                          >
                            <div className="sm:text-right text-[var(--text-primary)]">
                              {renderLineText(line.text, lineKey)}
                            </div>
                            <span
                              className="hidden sm:inline-block w-px h-5 bg-[#C49332]/60"
                              aria-hidden="true"
                            />
                            <div className="sm:text-left font-semibold text-[var(--accent-burgundy)]">
                              {line.response}
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={lineKey}
                          className={`flex flex-wrap items-center justify-center gap-2 py-0.5 px-2 rounded-lg transition-colors ${
                            isActiveLine
                              ? 'bg-[#C49332]/15 text-[var(--accent-burgundy)] font-semibold'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          <span>{renderLineText(line.text, lineKey)}</span>
                          {parsed.repeatCount > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCycleRepeat(lineKey, parsed.repeatCount);
                              }}
                              title="ድግግሞሹን ለመቁጠር ይንኩ"
                              className="text-xs font-mono-tabular px-2 py-0.5 rounded border border-[#C49332]/50 text-[var(--accent-burgundy)] hover:bg-[#C49332]/15 cursor-pointer no-print"
                            >
                              {count}/{parsed.repeatCount}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Ge'ez Translation Box (matching PDF p.47-50) */}
                  {stanza.translation && showTranslations && (
                    <div className="mt-3 sm:mt-4 px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs sm:text-sm text-[var(--text-secondary)]">
                      <span className="font-semibold text-[var(--accent-burgundy)] mr-2">
                        ትርጉም፦
                      </span>
                      <span>{stanza.translation}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Personal Conductor Notes */}
          <div className="pt-5 sm:pt-6 border-t border-[var(--border-hairline)] space-y-2 no-print">
            <label
              htmlFor="mezmur-notes-textarea"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              የዘማሪ የግል ማስታወሻ (ዜማ፣ መነሻ ድምፅ ወይም መልዕክት — በራሱ ይቀመጣል)
            </label>
            <textarea
              id="mezmur-notes-textarea"
              rows={2}
              value={progress.notes}
              onChange={(e) => onUpdateNotes(e.target.value)}
              placeholder="ለዚህ መዝሙር የዜማ ማስታወሻ እዚህ ይጻፉ..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
            />
          </div>

          {/* Manuscript Footer */}
          <div className="pt-4 mt-4 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>ተክለ ሥላሴ ሰንበት ት/ቤት</span>
            <span className="font-mono-tabular">ገጽ {mezmur.page}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
