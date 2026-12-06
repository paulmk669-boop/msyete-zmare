import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Repeat,
  Volume2,
  VolumeX,
  Link2,
  Share2,
  Check,
  Loader2,
  Headphones,
  Video,
  Timer,
  Search,
} from 'lucide-react';
import type { Mezmur } from '../data/mezmurs';
import { searchYouTubeMezmur, type YouTubeVideoItem } from '../utils/youtubeApi';
import {
  buildShareUrl,
  extractYouTubeVideoId,
  formatTime,
} from '../utils/rehearsalLogic';
import { parseDurationString } from '../utils/audioSyncLogic';
import { PdfCoverLogo } from './AngelArtwork';

export interface YouTubePlayerCommand {
  type: 'togglePlay' | 'play' | 'pause' | 'seekDelta' | 'seekTo' | 'toggleMute';
  value?: number;
  nonce: number;
}

export interface YouTubePlaybackState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isMuted: boolean;
  activeVideoId: string;
  activeTitle?: string;
}

interface YouTubeStudioPanelProps {
  mezmur: Mezmur;
  customVideoId?: string;
  onSaveCustomVideoId: (videoId: string) => void;
  onTimeUpdate: (seconds: number) => void;
  onPlaybackStateChange?: (state: YouTubePlaybackState) => void;
  playerCommand?: YouTubePlayerCommand | null;
  seekRequest: { seconds: number; nonce: number } | null;
  initialLoopA?: number | null;
  initialLoopB?: number | null;
  onAutoNextMezmur: () => void;
}

interface YTPlayerInstance {
  playVideo?: () => void;
  pauseVideo?: () => void;
  seekTo?: (sec: number, allow: boolean) => void;
  getCurrentTime?: () => number;
  getDuration?: () => number;
  setPlaybackRate?: (rate: number) => void;
  setVolume?: (vol: number) => void;
  mute?: () => void;
  unMute?: () => void;
  loadVideoById?: (id: string, startSeconds?: number) => void;
  destroy?: () => void;
}

export function YouTubeStudioPanel({
  mezmur,
  customVideoId,
  onSaveCustomVideoId,
  onTimeUpdate,
  onPlaybackStateChange,
  playerCommand,
  seekRequest,
  initialLoopA = null,
  initialLoopB = null,
  onAutoNextMezmur,
}: YouTubeStudioPanelProps) {
  const [results, setResults] = useState<YouTubeVideoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string>(
    customVideoId || mezmur.defaultVideoId || ''
  );
  const [audioOnlyMode, setAudioOnlyMode] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(85);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loopA, setLoopA] = useState<number | null>(initialLoopA);
  const [loopB, setLoopB] = useState<number | null>(initialLoopB);
  const [autoNext, setAutoNext] = useState(true);
  const [sleepMinutes, setSleepMinutes] = useState<number>(0);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number>(0);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [customUrlError, setCustomUrlError] = useState<string | null>(null);
  const [customSearchInput, setCustomSearchInput] = useState('');
  const [copiedShare, setCopiedShare] = useState(false);

  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const activeVideoRef = useRef(activeVideoId);
  activeVideoRef.current = activeVideoId;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  // Fetch real Aelafate Zimare recordings from YouTube server when mezmur changes
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setErrorMsg(null);
    setLoopA(null);
    setLoopB(null);
    setCurrentTime(0);

    const preferredId = customVideoId || mezmur.defaultVideoId || '';
    if (preferredId) {
      setActiveVideoId(preferredId);
    }

    searchYouTubeMezmur(mezmur.youtubeQuery, 'aelafate', controller.signal)
      .then((data) => {
        setResults(data.results);
        if (!preferredId && data.results.length > 0) {
          setActiveVideoId(data.results[0].id);
        }
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setErrorMsg('የዩቲዩብ ሰርቨር ፍለጋ ለጊዜው አልተሳካም፤ ከታች የራስዎን ሊንክ ማስገባት ይችላሉ።');
      })
      .finally(() => {
        setLoading(false);
      });

    return () => controller.abort();
  }, [mezmur.id, mezmur.youtubeQuery, mezmur.defaultVideoId, customVideoId]);

  // Initialize or load YouTube IFrame Player API
  useEffect(() => {
    if (!activeVideoId || !ytContainerRef.current) return;

    const setupPlayer = () => {
      const YT = (window as unknown as {
        YT?: {
          Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayerInstance;
        };
      }).YT;
      if (!YT?.Player || !ytContainerRef.current) return;

      if (playerRef.current?.loadVideoById) {
        playerRef.current.loadVideoById(activeVideoId, mezmur.defaultStartSec ?? 0);
        return;
      }

      playerRef.current = new YT.Player(ytContainerRef.current, {
        width: '100%',
        height: '100%',
        host: 'https://www.youtube-nocookie.com',
        videoId: activeVideoId,
        playerVars: {
          autoplay: 0,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          start: mezmur.defaultStartSec ?? 0,
        },
        events: {
          onReady: (ev: { target: YTPlayerInstance }) => {
            ev.target.setVolume?.(volume);
            ev.target.setPlaybackRate?.(playbackRate);
          },
          onStateChange: (ev: { data: number }) => {
            // 1: playing, 2: paused, 0: ended
            if (ev.data === 1) setIsPlaying(true);
            else if (ev.data === 2) setIsPlaying(false);
            else if (ev.data === 0) {
              setIsPlaying(false);
              if (autoNext) {
                onAutoNextMezmur();
              }
            }
          },
        },
      });
    };

    if (!(window as unknown as { YT?: { Player?: unknown } }).YT?.Player) {
      const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
      if (!existing) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
      const prev = (window as unknown as { onYouTubeIframeAPIReady?: () => void })
        .onYouTubeIframeAPIReady;
      (window as unknown as { onYouTubeIframeAPIReady?: () => void }).onYouTubeIframeAPIReady =
        () => {
          prev?.();
          setupPlayer();
        };
    } else {
      setupPlayer();
    }
  }, [activeVideoId]);

  // Poll YouTube player time & enforce A-B Loop
  useEffect(() => {
    const interval = window.setInterval(() => {
      const p = playerRef.current;
      if (!p?.getCurrentTime) return;
      const t = p.getCurrentTime() || 0;
      const d = p.getDuration?.() || 0;
      if (d > 0) setDuration(d);
      if (isPlayingRef.current || t > 0) {
        setCurrentTime(t);
        onTimeUpdate(t);
      }

      if (loopA !== null && loopB !== null && loopB > loopA && t >= loopB) {
        p.seekTo?.(loopA, true);
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [loopA, loopB, onTimeUpdate]);

  // Handle stanza timestamp seek requests
  useEffect(() => {
    if (!seekRequest) return;
    playerRef.current?.seekTo?.(seekRequest.seconds, true);
    playerRef.current?.playVideo?.();
    setCurrentTime(seekRequest.seconds);
  }, [seekRequest]);

  // Broadcast live playback state up for Stage Projector View & sync engine
  useEffect(() => {
    const activeItem = results.find((r) => r.id === activeVideoId);
    const effectiveDuration =
      duration > 0 ? duration : parseDurationString(activeItem?.duration);
    onPlaybackStateChange?.({
      isPlaying,
      currentTime,
      duration: effectiveDuration,
      isMuted,
      activeVideoId,
      activeTitle: activeItem?.title,
    });
  }, [
    isPlaying,
    currentTime,
    duration,
    isMuted,
    activeVideoId,
    results,
    onPlaybackStateChange,
  ]);

  // Handle remote commands from Stage Projector View (Play/Pause/Seek/Mute)
  useEffect(() => {
    if (!playerCommand) return;
    const p = playerRef.current;
    if (playerCommand.type === 'togglePlay') {
      if (isPlaying) {
        p?.pauseVideo?.();
        setIsPlaying(false);
      } else {
        p?.playVideo?.();
      }
    } else if (playerCommand.type === 'play') {
      p?.playVideo?.();
    } else if (playerCommand.type === 'pause') {
      p?.pauseVideo?.();
      setIsPlaying(false);
    } else if (playerCommand.type === 'seekDelta') {
      const target = Math.max(0, currentTime + (playerCommand.value ?? 0));
      p?.seekTo?.(target, true);
      setCurrentTime(target);
      onTimeUpdate(target);
    } else if (playerCommand.type === 'seekTo') {
      const target = Math.max(0, playerCommand.value ?? 0);
      p?.seekTo?.(target, true);
      setCurrentTime(target);
      onTimeUpdate(target);
    } else if (playerCommand.type === 'toggleMute') {
      if (isMuted) {
        p?.unMute?.();
        setIsMuted(false);
      } else {
        p?.mute?.();
        setIsMuted(true);
      }
    }
  }, [playerCommand]);

  // Sleep Timer Countdown
  useEffect(() => {
    if (sleepMinutes <= 0) {
      setSleepRemainingSec(0);
      return;
    }
    setSleepRemainingSec(sleepMinutes * 60);
  }, [sleepMinutes]);

  useEffect(() => {
    if (sleepRemainingSec <= 0) return;
    const id = window.setInterval(() => {
      setSleepRemainingSec((prev) => {
        if (prev <= 1) {
          playerRef.current?.pauseVideo?.();
          setSleepMinutes(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [sleepRemainingSec]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      playerRef.current?.pauseVideo?.();
    } else {
      playerRef.current?.playVideo?.();
    }
  };

  const handleSeekOffset = (delta: number) => {
    const target = Math.max(0, currentTime + delta);
    playerRef.current?.seekTo?.(target, true);
    setCurrentTime(target);
  };

  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    playerRef.current?.setPlaybackRate?.(rate);
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    playerRef.current?.setVolume?.(val);
    if (val > 0 && isMuted) {
      setIsMuted(false);
      playerRef.current?.unMute?.();
    }
  };

  const handleToggleMute = () => {
    if (isMuted) {
      playerRef.current?.unMute?.();
      setIsMuted(false);
    } else {
      playerRef.current?.mute?.();
      setIsMuted(true);
    }
  };

  const handleBindCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeVideoId(customUrlInput);
    if (!id) {
      setCustomUrlError('ትክክለኛ የዩቲዩብ ሊንክ ወይም ባለ 11 ፊደል ID ያስገቡ።');
      return;
    }
    setCustomUrlError(null);
    setActiveVideoId(id);
    onSaveCustomVideoId(id);
    setCustomUrlInput('');
  };

  const handleManualYouTubeSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = customSearchInput.trim();
    if (!q) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await searchYouTubeMezmur(q, 'raw');
      setResults(data.results);
      if (data.results.length > 0) {
        setActiveVideoId(data.results[0].id);
      }
    } catch {
      setErrorMsg('ፍለጋው አልተሳካም።');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyShareLink = async () => {
    const share = buildShareUrl(window.location.origin, mezmur.id, loopA, loopB);
    try {
      await navigator.clipboard.writeText(share);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // ignore
    }
  };

  const activeResult = results.find((r) => r.id === activeVideoId);

  return (
    <div className="flex flex-col h-full divide-y divide-[var(--border-hairline)] overflow-y-auto pb-16 lg:pb-0">
      {/* Header & Audio-Only / Video Toggle */}
      <div className="p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--accent-burgundy)]">
              የአእላፋት ዝማሬ (YouTube)
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              ከዩቲዩብ ሰርቨር ጋር በቀጥታ የተገናኘ
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
            <button
              type="button"
              onClick={() => setAudioOnlyMode(false)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded cursor-pointer ${
                !audioOnlyMode
                  ? 'bg-[#5B0E1E] text-[#FBF5E8] font-medium'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              <span>ቪዲዮ</span>
            </button>
            <button
              type="button"
              onClick={() => setAudioOnlyMode(true)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded cursor-pointer ${
                audioOnlyMode
                  ? 'bg-[#0F4A2B] text-[#FBF5E8] font-medium'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>ድምፅ ብቻ</span>
            </button>
          </div>
        </div>

        {/* Embedded YouTube Player Frame (or clean Audio-Focus Cover) */}
        <div className="relative rounded-xl overflow-hidden border border-[var(--border-hairline)] bg-[#1A050A]">
          <div className={audioOnlyMode ? 'h-0 overflow-hidden' : 'aspect-video w-full'}>
            <div ref={ytContainerRef} className="w-full h-full" />
          </div>

          {audioOnlyMode && (
            <div className="p-5 text-center space-y-2 text-[#FBF5E8]">
              <PdfCoverLogo className="w-16 h-16 mx-auto" />
              <p className="text-sm font-semibold">{mezmur.title}</p>
              <p className="text-xs text-[#E8D8BC]/80">
                {activeResult?.title ?? 'የድምፅ ማስጠኛ ሁነታ (ዳታ ቆጣቢ)'}
              </p>
            </div>
          )}
        </div>

        {/* Transport & Speed Controls */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between text-xs font-mono-tabular text-[var(--text-secondary)]">
            <span>{formatTime(currentTime)}</span>
            <span>{duration > 0 ? formatTime(duration) : activeResult?.duration || '--:--'}</span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSeekOffset(-10)}
                aria-label="10 ሰከንድ ወደ ኋላ"
                className="px-2 py-1.5 text-xs font-mono-tabular rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)] cursor-pointer"
              >
                -10s
              </button>
              <button
                type="button"
                onClick={() => handleSeekOffset(-5)}
                aria-label="5 ሰከንድ ወደ ኋላ"
                className="p-1.5 rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? 'አቁም' : 'አጫውት'}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#5B0E1E] text-[#FBF5E8] text-xs font-medium hover:bg-[#751328] cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span>{isPlaying ? 'አቁም' : 'አጫውት'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSeekOffset(5)}
                aria-label="5 ሰከንድ ወደ ፊት"
                className="p-1.5 rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)] cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={isMuted ? 'ድምፅ ክፈት' : 'ድምፅ ዝጋ'}
                className="p-1.5 rounded border border-[var(--border-hairline)] cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <input
                type="range"
                aria-label="የድምፅ መጠን"
                min={0}
                max={100}
                value={volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="w-16 accent-[#C49332]"
              />
            </div>
          </div>

          {/* Playback Speed */}
          <div className="space-y-1 text-xs">
            <div className="flex items-center justify-between text-[var(--text-secondary)]">
              <span>የመዝሙር ፍጥነት</span>
              {activeVideoId && (
                <a
                  href={`https://www.youtube.com/watch?v=${activeVideoId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-[var(--accent-burgundy)] hover:underline"
                >
                  በዩቲዩብ ክፈት ↗
                </a>
              )}
            </div>
            <div className="grid grid-cols-6 gap-1">
              {[0.5, 0.75, 0.85, 1, 1.15, 1.25].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => handleSpeedChange(rate)}
                  className={`py-1 rounded text-[11px] font-mono-tabular border cursor-pointer text-center ${
                    playbackRate === rate
                      ? 'bg-[#0F4A2B] text-white border-[#0F4A2B]'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>

          {/* A-B Loop Controls */}
          <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
                <Repeat className="w-3.5 h-3.5 text-[var(--accent-burgundy)]" />
                <span>A-B መደጋገሚያ</span>
              </span>
              {(loopA !== null || loopB !== null) && (
                <button
                  type="button"
                  onClick={() => {
                    setLoopA(null);
                    setLoopB(null);
                  }}
                  className="text-[var(--accent-burgundy)] hover:underline cursor-pointer"
                >
                  አጽዳ
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setLoopA(Math.floor(currentTime))}
                className="px-2.5 py-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] font-mono-tabular cursor-pointer hover:border-[var(--accent-gold)]"
              >
                መነሻ (A): {loopA !== null ? formatTime(loopA) : '--:--'}
              </button>
              <button
                type="button"
                onClick={() => setLoopB(Math.floor(currentTime))}
                className="px-2.5 py-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] font-mono-tabular cursor-pointer hover:border-[var(--accent-gold)]"
              >
                መድረሻ (B): {loopB !== null ? formatTime(loopB) : '--:--'}
              </button>
            </div>
          </div>

          {/* Sleep Timer, Auto-Next & Share Link */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={autoNext}
                onChange={(e) => setAutoNext(e.target.checked)}
                className="accent-[#0F4A2B]"
              />
              <span>ተከታታይ (Auto-Next)</span>
            </label>

            <div className="inline-flex items-center gap-1.5">
              <Timer className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
              <select
                aria-label="የእንቅልፍ ሰዓት ቆጣሪ"
                value={sleepMinutes}
                onChange={(e) => setSleepMinutes(Number(e.target.value))}
                className="px-1.5 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-mono-tabular"
              >
                <option value={0}>ሰዓት ቆጣሪ የለም</option>
                <option value={10}>10 ደቂቃ</option>
                <option value={20}>20 ደቂቃ</option>
                <option value={30}>30 ደቂቃ</option>
                <option value={60}>60 ደቂቃ</option>
              </select>
              {sleepRemainingSec > 0 && (
                <span className="font-mono-tabular text-[var(--accent-burgundy)]">
                  {formatTime(sleepRemainingSec)}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)] cursor-pointer"
            >
              {copiedShare ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copiedShare ? 'ተቀድቷል' : 'ሊንክ ላክ'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live YouTube Results List + Manual Search + Custom URL */}
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
            የተገኙ የዩቲዩብ ቅጂዎች ({results.length})
          </h3>
          {loading && <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-gold)]" />}
        </div>

        {errorMsg && (
          <p className="text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 p-2 rounded border border-red-200 dark:border-red-900">
            {errorMsg}
          </p>
        )}

        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {results.map((item) => {
            const isActive = item.id === activeVideoId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveVideoId(item.id)}
                className={`w-full text-left p-2 rounded-lg border flex items-start gap-2.5 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[var(--accent-gold)] bg-[var(--bg-surface)]'
                    : 'border-[var(--border-hairline)] hover:bg-[var(--bg-surface)]/60'
                }`}
              >
                <img
                  src={item.thumbnail}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-16 h-10 rounded object-cover shrink-0 bg-stone-800"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[var(--text-primary)] line-clamp-2">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                    {item.channel} {item.duration ? `· ${item.duration}` : ''}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom YouTube Search */}
        <form onSubmit={handleManualYouTubeSearch} className="flex gap-1.5">
          <input
            type="text"
            value={customSearchInput}
            onChange={(e) => setCustomSearchInput(e.target.value)}
            placeholder="ሌላ የዩቲዩብ ቅጂ ፈልግ..."
            className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
          />
          <button
            type="submit"
            aria-label="በዩቲዩብ ፈልግ"
            className="px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Custom YouTube Link Binder */}
        <form onSubmit={handleBindCustomUrl} className="space-y-1">
          <div className="flex gap-1.5">
            <input
              type="text"
              value={customUrlInput}
              onChange={(e) => setCustomUrlInput(e.target.value)}
              placeholder="የዩቲዩብ ሊንክ (URL) ለዚህ መዝሙር እሰር..."
              className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg bg-[#0F4A2B] text-white font-medium cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>እሰር</span>
            </button>
          </div>
          {customUrlError && (
            <p className="text-[11px] text-red-600 dark:text-red-400">{customUrlError}</p>
          )}
        </form>
      </div>
    </div>
  );
}
