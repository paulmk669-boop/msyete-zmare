import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, ListMusic, Mic2, PlaySquare, Sparkles, HelpCircle } from 'lucide-react';
import { MEZMURS, type MezmurCategory } from './data/mezmurs';
import type { FeatureItem } from './data/featuresCatalog';
import {
  filterMezmurs,
  type MasteryStatus,
  type MezmurUserProgress,
  type ProgressMap,
} from './utils/rehearsalLogic';
import { OpeningCeremony } from './components/OpeningCeremony';
import { TopHeader, type ActiveWorkspaceView } from './components/TopHeader';
import { MezmurSidebar, type CustomPlaylist } from './components/MezmurSidebar';
import { LyricsReader } from './components/LyricsReader';
import {
  YouTubeStudioPanel,
  type YouTubePlaybackState,
  type YouTubePlayerCommand,
} from './components/YouTubeStudioPanel';
import { VocalLabPanel } from './components/VocalLabPanel';
import {
  FeaturesDirectoryView,
  PdfBookletModal,
  QuizMemorizeView,
  ScheduleView,
  ShortcutsHelpModal,
} from './components/StudyViewsModal';
import { StageProjectorModal } from './components/StageProjectorModal';

const STORAGE_PROGRESS_KEY = 'misete_zimare_progress_v1';
const STORAGE_PLAYLISTS_KEY = 'misete_zimare_playlists_v1';
const STORAGE_THEME_KEY = 'misete_zimare_dark_v1';

const DEFAULT_PROGRESS: MezmurUserProgress = {
  status: 'unstarted',
  favorite: false,
  notes: '',
  timestamps: [],
  practiceCount: 0,
};

const DEFAULT_PLAYLISTS: CustomPlaylist[] = [
  {
    id: 'tahsas-28',
    name: 'የታህሳስ 28 ምሽት',
    mezmurIds: ['m0', 'm1', 'm2', 'm4', 'm8', 'm10', 'm14', 'm15', 'm32'],
  },
];

type MobileTab = 'list' | 'reader' | 'youtube' | 'lab' | 'more';

export default function App() {
  const initialParams = useMemo(() => {
    if (typeof window === 'undefined') {
      return { autostart: false, m: 'm0', a: null, b: null };
    }
    const sp = new URLSearchParams(window.location.search);
    const aRaw = sp.get('a');
    const bRaw = sp.get('b');
    return {
      autostart: sp.get('autostart') === '1',
      m: sp.get('m') || 'm0',
      a: aRaw !== null && !Number.isNaN(Number(aRaw)) ? Number(aRaw) : null,
      b: bRaw !== null && !Number.isNaN(Number(bRaw)) ? Number(bRaw) : null,
    };
  }, []);

  const [showCeremony, setShowCeremony] = useState(!initialParams.autostart);
  const [activeView, setActiveView] = useState<ActiveWorkspaceView>('studio');
  const [mobileTab, setMobileTab] = useState<MobileTab>('reader');
  const [rightPanelTab, setRightPanelTab] = useState<'youtube' | 'lab'>('youtube');

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [progressMap, setProgressMap] = useState<ProgressMap>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
      return raw ? (JSON.parse(raw) as ProgressMap) : {};
    } catch {
      return {};
    }
  });

  const [playlists, setPlaylists] = useState<CustomPlaylist[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PLAYLISTS_KEY);
      return raw ? (JSON.parse(raw) as CustomPlaylist[]) : DEFAULT_PLAYLISTS;
    } catch {
      return DEFAULT_PLAYLISTS;
    }
  });

  const [selectedMezmurId, setSelectedMezmurId] = useState<string>(() => {
    return MEZMURS.some((m) => m.id === initialParams.m) ? initialParams.m : 'm0';
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<MezmurCategory | 'ሁሉም'>('ሁሉም');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [statusFilter, setStatusFilter] = useState<MasteryStatus | 'all'>('all');
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);

  const [currentVideoTime, setCurrentVideoTime] = useState(0);
  const [playbackState, setPlaybackState] = useState<YouTubePlaybackState>({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    isMuted: false,
    activeVideoId: '',
  });
  const [playerCommand, setPlayerCommand] = useState<YouTubePlayerCommand | null>(null);
  const [seekRequest, setSeekRequest] = useState<{ seconds: number; nonce: number } | null>(
    null
  );

  const [stageOpen, setStageOpen] = useState(false);
  const [pdfPage, setPdfPage] = useState<number | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(STORAGE_THEME_KEY, String(darkMode));
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Persist progressMap and playlists
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(progressMap));
    } catch {
      // ignore
    }
  }, [progressMap]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PLAYLISTS_KEY, JSON.stringify(playlists));
    } catch {
      // ignore
    }
  }, [playlists]);

  const activePlaylist = useMemo(
    () => playlists.find((p) => p.id === activePlaylistId) ?? null,
    [playlists, activePlaylistId]
  );

  const filteredMezmurs = useMemo(
    () =>
      filterMezmurs(MEZMURS, {
        query: searchQuery,
        category: categoryFilter,
        onlyFavorites,
        statusFilter,
        playlistIds: activePlaylist ? activePlaylist.mezmurIds : null,
        progressMap,
      }),
    [searchQuery, categoryFilter, onlyFavorites, statusFilter, activePlaylist, progressMap]
  );

  const selectedMezmur = useMemo(
    () => MEZMURS.find((m) => m.id === selectedMezmurId) ?? MEZMURS[0],
    [selectedMezmurId]
  );

  const selectedProgress: MezmurUserProgress = useMemo(
    () => progressMap[selectedMezmur.id] ?? DEFAULT_PROGRESS,
    [progressMap, selectedMezmur.id]
  );

  const updateSelectedProgress = useCallback(
    (updater: (prev: MezmurUserProgress) => MezmurUserProgress) => {
      setProgressMap((prevMap) => {
        const prevItem = prevMap[selectedMezmur.id] ?? DEFAULT_PROGRESS;
        return {
          ...prevMap,
          [selectedMezmur.id]: updater(prevItem),
        };
      });
    },
    [selectedMezmur.id]
  );

  const handleSelectMezmur = useCallback((id: string) => {
    setSelectedMezmurId(id);
    setActiveView('studio');
    setMobileTab('reader');
  }, []);

  const handlePrevMezmur = useCallback(() => {
    const idx = MEZMURS.findIndex((m) => m.id === selectedMezmur.id);
    const prevIdx = idx <= 0 ? MEZMURS.length - 1 : idx - 1;
    setSelectedMezmurId(MEZMURS[prevIdx].id);
  }, [selectedMezmur.id]);

  const handleNextMezmur = useCallback(() => {
    const idx = MEZMURS.findIndex((m) => m.id === selectedMezmur.id);
    const nextIdx = (idx + 1) % MEZMURS.length;
    setSelectedMezmurId(MEZMURS[nextIdx].id);
  }, [selectedMezmur.id]);

  const handleCommandPlayer = useCallback(
    (type: YouTubePlayerCommand['type'], value?: number) => {
      setPlayerCommand({ type, value, nonce: Date.now() + Math.random() });
    },
    []
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === '?') {
        setShortcutsOpen((v) => !v);
      } else if (e.key === '[') {
        handlePrevMezmur();
      } else if (e.key === ']') {
        handleNextMezmur();
      } else if (e.key.toLowerCase() === 'd') {
        setDarkMode((v) => !v);
      } else if (e.key.toLowerCase() === 'p') {
        setStageOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePrevMezmur, handleNextMezmur]);

  const handleCreatePlaylist = (name: string) => {
    const id = `pl-${Date.now()}`;
    setPlaylists((prev) => [...prev, { id, name, mezmurIds: [selectedMezmur.id] }]);
    setActivePlaylistId(id);
  };

  const handleDeletePlaylist = (id: string) => {
    setPlaylists((prev) => prev.filter((p) => p.id !== id));
    if (activePlaylistId === id) setActivePlaylistId(null);
  };

  const handleToggleMezmurInPlaylist = (playlistId: string, mezmurId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const exists = pl.mezmurIds.includes(mezmurId);
        return {
          ...pl,
          mezmurIds: exists
            ? pl.mezmurIds.filter((id) => id !== mezmurId)
            : [...pl.mezmurIds, mezmurId],
        };
      })
    );
  };

  const handleExportBackup = () => {
    const payload = JSON.stringify({ progressMap, playlists }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'misete-zimare-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (jsonStr: string) => {
    const parsed = JSON.parse(jsonStr) as {
      progressMap?: ProgressMap;
      playlists?: CustomPlaylist[];
    };
    if (parsed.progressMap) setProgressMap(parsed.progressMap);
    if (Array.isArray(parsed.playlists)) setPlaylists(parsed.playlists);
  };

  const handleLaunchFeature = (target?: FeatureItem['actionTarget']) => {
    if (target === 'lab') {
      setActiveView('lab');
    } else if (target === 'schedule') {
      setActiveView('schedule');
    } else if (target === 'quiz') {
      setActiveView('quiz');
    } else if (target === 'stage') {
      setStageOpen(true);
    } else if (target === 'pdf') {
      setPdfPage(selectedMezmur.page);
    } else if (target === 'youtube') {
      setActiveView('studio');
      setRightPanelTab('youtube');
      setMobileTab('youtube');
    } else {
      setActiveView('studio');
      setMobileTab('reader');
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-x-hidden pb-[56px] lg:pb-0">
      {showCeremony && (
        <OpeningCeremony
          onEnterStudio={() => {
            setShowCeremony(false);
          }}
        />
      )}

      <TopHeader
        activeView={activeView}
        onSelectView={(v) => {
          setActiveView(v);
          if (v === 'studio') setMobileTab('reader');
        }}
        onOpenStageMode={() => setStageOpen(true)}
      />

      {/* Mobile Sub-Navigation when browsing Schedule / Quiz / Features */}
      {(activeView === 'schedule' || activeView === 'quiz' || activeView === 'features') && (
        <div className="lg:hidden sticky top-14 z-20 px-3 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center gap-1.5 overflow-x-auto no-print">
          <button
            type="button"
            onClick={() => setActiveView('schedule')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
              activeView === 'schedule'
                ? 'bg-[#5B0E1E] text-[#FBF5E8]'
                : 'bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]'
            }`}
          >
            የ7 ቀን መርሀግብር
          </button>
          <button
            type="button"
            onClick={() => setActiveView('quiz')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
              activeView === 'quiz'
                ? 'bg-[#5B0E1E] text-[#FBF5E8]'
                : 'bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]'
            }`}
          >
            የቃል ፈተና
          </button>
          <button
            type="button"
            onClick={() => setActiveView('features')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
              activeView === 'features'
                ? 'bg-[#5B0E1E] text-[#FBF5E8]'
                : 'bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]'
            }`}
          >
            54+ መሳሪያዎች
          </button>
          <button
            type="button"
            onClick={() => setPdfPage(selectedMezmur.page)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)] cursor-pointer"
          >
            PDF መጽሔት
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-0">
        <div
          className={
            activeView === 'studio'
              ? 'flex-1 max-w-[1440px] w-full mx-auto grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)_360px] min-h-[calc(100vh-3.5rem)]'
              : 'hidden'
          }
        >
            {/* Left Column: 32+1 Mezmurs Index */}
            <div
              className={`${
                mobileTab === 'list' ? 'block' : 'hidden'
              } lg:block lg:h-[calc(100vh-3.5rem)] lg:sticky lg:top-14 overflow-hidden`}
            >
              <MezmurSidebar
                mezmurs={filteredMezmurs}
                allMezmurs={MEZMURS}
                selectedId={selectedMezmur.id}
                onSelectMezmur={handleSelectMezmur}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                categoryFilter={categoryFilter}
                onCategoryChange={setCategoryFilter}
                onlyFavorites={onlyFavorites}
                onToggleFavorites={() => setOnlyFavorites((v) => !v)}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                progressMap={progressMap}
                playlists={playlists}
                activePlaylistId={activePlaylistId}
                onSelectPlaylist={setActivePlaylistId}
                onCreatePlaylist={handleCreatePlaylist}
                onDeletePlaylist={handleDeletePlaylist}
              />
            </div>

            {/* Center Column: Manuscript Lyrics Reader */}
            <div
              className={`${
                mobileTab === 'reader' ? 'block' : 'hidden'
              } lg:block min-w-0`}
            >
              <LyricsReader
                mezmur={selectedMezmur}
                progress={selectedProgress}
                darkMode={darkMode}
                onToggleDarkMode={() => setDarkMode((v) => !v)}
                onUpdateStatus={(status) =>
                  updateSelectedProgress((prev) => ({
                    ...prev,
                    status,
                    lastPracticedAt: new Date().toISOString(),
                  }))
                }
                onToggleFavorite={() =>
                  updateSelectedProgress((prev) => ({
                    ...prev,
                    favorite: !prev.favorite,
                  }))
                }
                onUpdateNotes={(notes) =>
                  updateSelectedProgress((prev) => ({ ...prev, notes }))
                }
                onAddTimestamp={(stanzaId, seconds, label) =>
                  updateSelectedProgress((prev) => ({
                    ...prev,
                    timestamps: [
                      ...prev.timestamps.filter((t) => t.stanzaId !== stanzaId),
                      { stanzaId, seconds, label },
                    ],
                  }))
                }
                onRemoveTimestamp={(stanzaId) =>
                  updateSelectedProgress((prev) => ({
                    ...prev,
                    timestamps: prev.timestamps.filter((t) => t.stanzaId !== stanzaId),
                  }))
                }
                onSeekToTimestamp={(seconds) =>
                  setSeekRequest({ seconds, nonce: Date.now() })
                }
                currentVideoTime={currentVideoTime}
                playbackState={playbackState}
                onTogglePlayAudio={() => handleCommandPlayer('togglePlay')}
                onOpenPdfAtPage={(page) => setPdfPage(page)}
                onPrevMezmur={handlePrevMezmur}
                onNextMezmur={handleNextMezmur}
                playlists={playlists}
                onToggleMezmurInPlaylist={handleToggleMezmurInPlaylist}
              />
            </div>

            {/* Right Column: YouTube Aelafate Zimare + Compact Vocal Lab Switcher */}
            <div
              className={`${
                mobileTab === 'youtube' || mobileTab === 'lab' ? 'flex' : 'hidden'
              } lg:flex flex-col border-l border-[var(--border-hairline)] bg-[var(--bg-surface)]/45 lg:h-[calc(100vh-3.5rem)] lg:sticky lg:top-14 no-print`}
            >
              <div className="px-4 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setRightPanelTab('youtube');
                    setMobileTab('youtube');
                  }}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    rightPanelTab === 'youtube'
                      ? 'bg-[#5B0E1E] text-[#FBF5E8]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  ዩቲዩብ አእላፋት ዝማሬ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRightPanelTab('lab');
                    setMobileTab('lab');
                  }}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    rightPanelTab === 'lab'
                      ? 'bg-[#0F4A2B] text-[#FBF5E8]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  ከበሮ እና ቅኝት
                </button>
              </div>

              <div className="flex-1 overflow-y-auto">
                <div className={rightPanelTab === 'youtube' ? 'h-full' : 'hidden'}>
                  <YouTubeStudioPanel
                    mezmur={selectedMezmur}
                    customVideoId={selectedProgress.customVideoId}
                    onSaveCustomVideoId={(videoId) =>
                      updateSelectedProgress((prev) => ({
                        ...prev,
                        customVideoId: videoId,
                      }))
                    }
                    onTimeUpdate={setCurrentVideoTime}
                    onPlaybackStateChange={setPlaybackState}
                    playerCommand={playerCommand}
                    seekRequest={seekRequest}
                    initialLoopA={initialParams.a}
                    initialLoopB={initialParams.b}
                    onAutoNextMezmur={handleNextMezmur}
                  />
                </div>
                {rightPanelTab === 'lab' && <VocalLabPanel mezmur={selectedMezmur} compact />}
              </div>
            </div>
          </div>

        {activeView === 'lab' && <VocalLabPanel mezmur={selectedMezmur} />}

        {activeView === 'schedule' && (
          <ScheduleView
            mezmurs={MEZMURS}
            progressMap={progressMap}
            onSelectMezmur={handleSelectMezmur}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
          />
        )}

        {activeView === 'quiz' && (
          <QuizMemorizeView mezmurs={MEZMURS} onSelectMezmur={handleSelectMezmur} />
        )}

        {activeView === 'features' && (
          <FeaturesDirectoryView onLaunchFeature={handleLaunchFeature} />
        )}
      </main>

      {/* Clean Institutional Footer (Desktop) */}
      <footer className="hidden lg:flex items-center justify-between px-6 py-3 border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)] no-print">
        <span>
          ተክለ ሥላሴ ሰንበት ትምህርት ቤት ሚድያ ክፍል · ወልድያ ደብረ ብርሃን ቅድስት ሥላሴ (@tekleslase7)
        </span>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setShowCeremony(true)}
            className="hover:text-[var(--text-primary)] underline cursor-pointer"
          >
            የመክፈቻ ስነ-ስርዓቱን እንደገና እይ
          </button>
          <button
            type="button"
            onClick={() => setPdfPage(1)}
            className="hover:text-[var(--text-primary)] underline cursor-pointer"
          >
            ሙሉ የ2019 ዓ.ም PDF መጽሔት
          </button>
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>አቋራጮች (?)</span>
          </button>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Dock */}
      <nav
        aria-label="የስልክ ማውጫ"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-[56px] border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)]/95 backdrop-blur-sm grid grid-cols-5 text-[11px] no-print"
      >
        <button
          type="button"
          onClick={() => {
            setActiveView('studio');
            setMobileTab('list');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            activeView === 'studio' && mobileTab === 'list'
              ? 'text-[var(--accent-burgundy)] font-semibold'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <ListMusic className="w-4 h-4" />
          <span>ዝርዝር</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveView('studio');
            setMobileTab('reader');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            activeView === 'studio' && mobileTab === 'reader'
              ? 'text-[var(--accent-burgundy)] font-semibold'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>ንባብ</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveView('studio');
            setRightPanelTab('youtube');
            setMobileTab('youtube');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            activeView === 'studio' && mobileTab === 'youtube'
              ? 'text-[var(--accent-burgundy)] font-semibold'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <PlaySquare className="w-4 h-4" />
          <span>ዩቲዩብ</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('lab')}
          className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            activeView === 'lab'
              ? 'text-[var(--accent-burgundy)] font-semibold'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <Mic2 className="w-4 h-4" />
          <span>ላብራቶሪ</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('schedule')}
          className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            activeView === 'features' || activeView === 'schedule' || activeView === 'quiz'
              ? 'text-[var(--accent-burgundy)] font-semibold'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>መርሀግብር</span>
        </button>
      </nav>

      {/* Modals */}
      {stageOpen && (
        <StageProjectorModal
          mezmur={selectedMezmur}
          playbackState={playbackState}
          pinnedTimestamps={selectedProgress.timestamps}
          onCommandPlayer={handleCommandPlayer}
          onPinStanzaTimestamp={(stanzaId, seconds, label) =>
            updateSelectedProgress((prev) => ({
              ...prev,
              timestamps: [
                ...prev.timestamps.filter((t) => t.stanzaId !== stanzaId),
                { stanzaId, seconds, label },
              ],
            }))
          }
          onClose={() => setStageOpen(false)}
          onPrev={handlePrevMezmur}
          onNext={handleNextMezmur}
        />
      )}

      {pdfPage !== null && (
        <PdfBookletModal page={pdfPage} onClose={() => setPdfPage(null)} />
      )}

      {shortcutsOpen && (
        <ShortcutsHelpModal onClose={() => setShortcutsOpen(false)} />
      )}
    </div>
  );
}
