import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Hand,
  Mic,
  MicOff,
  Pause,
  Play,
  Radio,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Mezmur } from '../data/mezmurs';
import { formatTime, type StanzaTimestamp } from '../utils/rehearsalLogic';
import {
  buildMezmurTimeline,
  computeAudioLevelDb,
  findBestStanzaByTranscript,
  mergeRollingTranscript,
  resolveSyncedPosition,
  shouldAcceptTranscriptJump,
} from '../utils/audioSyncLogic';
import { PdfCoverLogo } from './AngelArtwork';
import type { YouTubePlaybackState, YouTubePlayerCommand } from './YouTubeStudioPanel';

type StageSyncMode = 'youtube' | 'mic' | 'manual';

interface SpeechRecognitionAlternativeLike {
  transcript?: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface StageProjectorModalProps {
  mezmur: Mezmur;
  playbackState: YouTubePlaybackState;
  pinnedTimestamps: StanzaTimestamp[];
  onCommandPlayer: (type: YouTubePlayerCommand['type'], value?: number) => void;
  onPinStanzaTimestamp: (stanzaId: string, seconds: number, label: string) => void;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function StageProjectorModal({
  mezmur,
  playbackState,
  pinnedTimestamps,
  onCommandPlayer,
  onPinStanzaTimestamp,
  onClose,
  onPrev,
  onNext,
}: StageProjectorModalProps) {
  const [stanzaIdx, setStanzaIdx] = useState(0);
  const [activeLineIdx, setActiveLineIdx] = useState(0);
  const [syncMode, setSyncMode] = useState<StageSyncMode>('youtube');
  const [syncOffsetSec, setSyncOffsetSec] = useState(0);
  const [showMobileCalibration, setShowMobileCalibration] = useState(false);
  const [calibratingNotice, setCalibratingNotice] = useState<string | null>(null);

  // Live microphone audio detection state
  const [micActive, setMicActive] = useState(false);
  const [micPaused, setMicPaused] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [voiceDetected, setVoiceDetected] = useState(false);
  const [heardTranscript, setHeardTranscript] = useState<string>('');
  const [matchedPhraseHint, setMatchedPhraseHint] = useState<string | null>(null);

  const micStreamRef = useRef<MediaStream | null>(null);
  const micAudioCtxRef = useRef<AudioContext | null>(null);
  const speechRecRef = useRef<SpeechRecognitionLike | null>(null);
  const micLineElapsedRef = useRef(0);
  const micSilenceStreakRef = useRef(0);
  const transcriptChunksRef = useRef<string[]>([]);
  const stanzaIdxRef = useRef(stanzaIdx);
  stanzaIdxRef.current = stanzaIdx;
  const activeLineIdxRef = useRef(activeLineIdx);
  activeLineIdxRef.current = activeLineIdx;
  const micPausedRef = useRef(micPaused);
  micPausedRef.current = micPaused;
  const mezmurRef = useRef(mezmur);
  mezmurRef.current = mezmur;

  // Reset stanza & offset whenever user switches mezmur
  useEffect(() => {
    setStanzaIdx(0);
    setActiveLineIdx(0);
    setSyncOffsetSec(0);
    setMatchedPhraseHint(null);
    setHeardTranscript('');
    transcriptChunksRef.current = [];
    micLineElapsedRef.current = 0;
    micSilenceStreakRef.current = 0;
  }, [mezmur.id]);

  // Compute adaptive repeat-weighted timeline for this mezmur
  const timeline = useMemo(
    () =>
      buildMezmurTimeline(mezmur, {
        totalDurationSec: playbackState.duration,
        startOffsetSec: mezmur.defaultStartSec ?? 0,
        pinnedTimestamps,
        syncOffsetSec,
      }),
    [mezmur, playbackState.duration, pinnedTimestamps, syncOffsetSec]
  );

  // Sync stanza and active line to live YouTube currentTime
  useEffect(() => {
    if (syncMode !== 'youtube') return;
    if (!playbackState.isPlaying && playbackState.currentTime <= 0.2) return;
    const pos = resolveSyncedPosition(timeline, playbackState.currentTime);
    setStanzaIdx(pos.stanzaIndex);
    setActiveLineIdx(pos.lineIndex);
  }, [syncMode, timeline, playbackState.currentTime, playbackState.isPlaying]);

  const stopMicEngine = useCallback(() => {
    if (speechRecRef.current) {
      try {
        speechRecRef.current.onend = null;
        speechRecRef.current.stop();
      } catch {
        // ignore
      }
      speechRecRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (micAudioCtxRef.current) {
      micAudioCtxRef.current.close().catch(() => {});
      micAudioCtxRef.current = null;
    }
    setMicActive(false);
    setVoiceDetected(false);
    setAudioLevel(0);
  }, []);

  // Manage Microphone vocal-energy + breath-boundary cadence + Amharic SpeechRecognition when syncMode === 'mic'
  useEffect(() => {
    if (syncMode !== 'mic') {
      stopMicEngine();
      return;
    }

    let cancelled = false;
    let pollId: number | null = null;

    const advanceToNextLine = () => {
      micLineElapsedRef.current = 0;
      micSilenceStreakRef.current = 0;
      const currentM = mezmurRef.current;
      const curStanza = currentM.stanzas[stanzaIdxRef.current];
      if (curStanza && activeLineIdxRef.current + 1 < curStanza.lines.length) {
        setActiveLineIdx((l) => l + 1);
      } else if (stanzaIdxRef.current + 1 < currentM.stanzas.length) {
        setStanzaIdx((s) => s + 1);
        setActiveLineIdx(0);
      }
    };

    const startMic = async () => {
      setMicError(null);
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setMicError('ይህ አሳሽ ማይክሮፎን አይደግፍም፤ በዩቲዩብ ድምፅ ማስተካከያ ይጠቀሙ።');
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        micStreamRef.current = stream;

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        micAudioCtxRef.current = ctx;

        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        source.connect(analyser);

        const buf = new Float32Array(analyser.fftSize);
        setMicActive(true);

        const WinRec =
          (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike })
            .SpeechRecognition ||
          (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
            .webkitSpeechRecognition;

        if (WinRec) {
          try {
            const rec = new WinRec();
            rec.lang = 'am-ET';
            rec.continuous = true;
            rec.interimResults = true;
            rec.onresult = (ev) => {
              if (micPausedRef.current) return;
              let latest = '';
              for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
                latest += ` ${ev.results[i][0]?.transcript ?? ''}`;
              }
              const trimmed = latest.trim();
              if (!trimmed) return;
              transcriptChunksRef.current = [...transcriptChunksRef.current.slice(-4), trimmed];
              const rollingPhrase = mergeRollingTranscript(transcriptChunksRef.current);
              setHeardTranscript(rollingPhrase);

              const match = findBestStanzaByTranscript(
                mezmurRef.current,
                rollingPhrase,
                stanzaIdxRef.current
              );
              if (shouldAcceptTranscriptJump(stanzaIdxRef.current, match) && match) {
                setStanzaIdx(match.stanzaIndex);
                setActiveLineIdx(match.lineIndex);
                micLineElapsedRef.current = 0;
                micSilenceStreakRef.current = 0;
                setMatchedPhraseHint(`ድምፅ ተለይቷል፦ አንቀጽ ${match.stanzaIndex + 1}`);
              }
            };
            rec.onerror = () => {
              // Keep RMS vocal cadence running silently
            };
            rec.onend = () => {
              if (!cancelled && speechRecRef.current === rec) {
                try {
                  rec.start();
                } catch {
                  // ignore
                }
              }
            };
            rec.start();
            speechRecRef.current = rec;
          } catch {
            // Fall back smoothly to RMS vocal energy + breath cadence
          }
        }

        // Poll microphone vocal energy every 180ms to track singing + breath boundaries
        pollId = window.setInterval(() => {
          analyser.getFloatTimeDomainData(buf);
          const { normalized, isSinging } = computeAudioLevelDb(buf);
          setAudioLevel(normalized);
          setVoiceDetected(isSinging && !micPausedRef.current);

          if (micPausedRef.current) return;

          const activeSlot = timeline[stanzaIdxRef.current];
          const lineSlot = activeSlot?.lines[activeLineIdxRef.current];
          const expectedLineDur = Math.max(
            3.2,
            lineSlot ? lineSlot.endSec - lineSlot.startSec : 5
          );

          if (isSinging) {
            micSilenceStreakRef.current = 0;
            micLineElapsedRef.current += 0.18;
            if (micLineElapsedRef.current >= expectedLineDur) {
              advanceToNextLine();
            }
          } else {
            micSilenceStreakRef.current += 0.18;
            // Breath boundary after singing at least 55% of line -> crisp advance to next phrase
            if (
              micLineElapsedRef.current >= Math.max(1.8, expectedLineDur * 0.55) &&
              micSilenceStreakRef.current >= 0.68
            ) {
              advanceToNextLine();
            }
          }
        }, 180);
      } catch {
        setMicError('የማይክሮፎን ፍቃድ አልተገኘም፤ በዩቲዩብ ድምፅ ማስተካከያ ወይም በእጅ መቆጣጠሪያ ይጠቀሙ።');
        setMicActive(false);
      }
    };

    void startMic();

    return () => {
      cancelled = true;
      if (pollId !== null) window.clearInterval(pollId);
      stopMicEngine();
    };
  }, [syncMode, stopMicEngine, timeline]);

  // Unified Pause / Play inside Stage View (handles YouTube audio & mic tracking pause)
  const handleStageTogglePause = useCallback(() => {
    if (syncMode === 'mic') {
      setMicPaused((p) => !p);
    }
    onCommandPlayer('togglePlay');
  }, [syncMode, onCommandPlayer]);

  // Keyboard shortcuts inside Stage Projector View
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        handleStageTogglePause();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setStanzaIdx((i) => Math.min(mezmur.stanzas.length - 1, i + 1));
        setActiveLineIdx(0);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStanzaIdx((i) => Math.max(0, i - 1));
        setActiveLineIdx(0);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleStageTogglePause, mezmur.stanzas.length, onClose]);

  const stanza = mezmur.stanzas[stanzaIdx] ?? mezmur.stanzas[0];
  const nextStanza = mezmur.stanzas[stanzaIdx + 1];
  const currentSlot = timeline[stanzaIdx];
  const stanzaProgressRatio = useMemo(() => {
    if (!currentSlot) return 0;
    const dur = Math.max(0.5, currentSlot.endSec - currentSlot.startSec);
    return Math.max(0, Math.min(1, (playbackState.currentTime - currentSlot.startSec) / dur));
  }, [currentSlot, playbackState.currentTime]);

  const handleJumpToStanza = (idx: number) => {
    setStanzaIdx(idx);
    setActiveLineIdx(0);
    micLineElapsedRef.current = 0;
    micSilenceStreakRef.current = 0;
    if (syncMode === 'youtube' && timeline[idx]) {
      onCommandPlayer('seekTo', timeline[idx].startSec);
    }
  };

  const handlePinCurrentStanzaToAudio = () => {
    const t = Math.max(0, Math.round(playbackState.currentTime));
    onPinStanzaTimestamp(stanza.id, t, formatTime(t));
    setCalibratingNotice(`አንቀጽ ${stanzaIdx + 1} በ ${formatTime(t)} ላይ ተስተካክሏል — ፍጥነቱም ተምሯል`);
    window.setTimeout(() => setCalibratingNotice(null), 3200);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#26040C] text-[#FBF5E8] flex flex-col justify-between p-3 sm:p-8 overflow-y-auto overflow-x-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="የመድረክ እና ፕሮጀክተር እይታ"
    >
      {/* Top Header */}
      <div className="space-y-2.5 border-b border-[#D4A843]/30 pb-2.5 sm:pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <PdfCoverLogo variant="compact" className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />
            <div className="min-w-0">
              <p className="font-display-ethiopic text-sm sm:text-lg font-bold text-[#F6D57A] truncate">
                {mezmur.number === 0 ? '★' : `${mezmur.number}.`} {mezmur.title}
              </p>
              <p className="text-[11px] sm:text-xs text-[#E8D8BC]/80 truncate">
                አንቀጽ {stanzaIdx + 1}/{mezmur.stanzas.length} ·{' '}
                {syncMode === 'youtube'
                  ? playbackState.isPlaying
                    ? 'ከዩቲዩብ ድምፅ ጋር እኩል'
                    : 'የዩቲዩብ ድምፅ ቆሟል'
                  : syncMode === 'mic'
                    ? micPaused
                      ? 'የማይክ ድምፅ ቆሟል'
                      : voiceDetected
                        ? 'ድምፅ ተለይቷል'
                        : 'ድምፅ በመጠበቅ ላይ...'
                    : 'በእጅ መቆጣጠሪያ'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onPrev}
              aria-label="ቀዳሚ መዝሙር"
              className="px-2 sm:px-3 py-1.5 min-h-[36px] text-xs rounded border border-[#D4A843]/40 hover:bg-white/10 cursor-pointer"
            >
              <span className="sm:hidden">ቀዳሚ</span>
              <span className="hidden sm:inline">ቀዳሚ መዝሙር</span>
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="ቀጣይ መዝሙር"
              className="px-2 sm:px-3 py-1.5 min-h-[36px] text-xs rounded border border-[#D4A843]/40 hover:bg-white/10 cursor-pointer"
            >
              <span className="sm:hidden">ቀጣይ</span>
              <span className="hidden sm:inline">ቀጣይ መዝሙር</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="የመድረክ እይታን ዝጋ"
              className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border border-[#D4A843]/50 hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Auto-Sync Mode Bar (compact single-row scrollable/wrappable on mobile) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSyncMode('youtube')}
              aria-pressed={syncMode === 'youtube'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg border cursor-pointer transition-colors ${
                syncMode === 'youtube'
                  ? 'bg-[#D4A843] text-[#24040C] border-[#D4A843] font-semibold'
                  : 'border-[#D4A843]/35 text-[#E8D8BC] hover:bg-white/10'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>ዩቲዩብ እኩል</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMicPaused(false);
                setSyncMode('mic');
              }}
              aria-pressed={syncMode === 'mic'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg border cursor-pointer transition-colors ${
                syncMode === 'mic'
                  ? 'bg-[#0F4A2B] text-[#FFF9EC] border-emerald-400 font-semibold'
                  : 'border-[#D4A843]/35 text-[#E8D8BC] hover:bg-white/10'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>በማይክ መለያ</span>
            </button>

            <button
              type="button"
              onClick={() => setSyncMode('manual')}
              aria-pressed={syncMode === 'manual'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg border cursor-pointer transition-colors ${
                syncMode === 'manual'
                  ? 'bg-white/20 text-[#FFF9EC] border-[#F6D57A] font-semibold'
                  : 'border-[#D4A843]/35 text-[#E8D8BC] hover:bg-white/10'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              <span>በእጅ</span>
            </button>

            {syncMode === 'youtube' && (
              <button
                type="button"
                onClick={() => setShowMobileCalibration((v) => !v)}
                aria-expanded={showMobileCalibration}
                className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg border border-[#F6D57A]/50 text-[#F6D57A] cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>ማስተካከያ</span>
              </button>
            )}
          </div>

          {/* Right side: Fine Calibration Tools (always shown on sm+, toggleable on mobile) */}
          {syncMode === 'youtube' && (
            <div
              className={`${
                showMobileCalibration ? 'flex' : 'hidden sm:flex'
              } flex-wrap items-center gap-1.5 w-full sm:w-auto`}
            >
              <span className="text-[#E8D8BC]/75 font-mono-tabular">
                {syncOffsetSec >= 0 ? `+${syncOffsetSec}s` : `${syncOffsetSec}s`}
              </span>
              <button
                type="button"
                onClick={() => setSyncOffsetSec((s) => s - 2)}
                aria-label="ግጥሙን 2 ሰከንድ አፋጥን"
                className="px-2 py-1 min-h-[32px] rounded border border-[#D4A843]/35 hover:bg-white/10 font-mono-tabular cursor-pointer"
              >
                -2s
              </button>
              <button
                type="button"
                onClick={() => setSyncOffsetSec((s) => s - 1)}
                aria-label="ግጥሙን 1 ሰከንድ አፋጥን"
                className="px-2 py-1 min-h-[32px] rounded border border-[#D4A843]/35 hover:bg-white/10 font-mono-tabular cursor-pointer"
              >
                -1s
              </button>
              <button
                type="button"
                onClick={() => setSyncOffsetSec((s) => s + 1)}
                aria-label="ግጥሙን 1 ሰከንድ አዘግይ"
                className="px-2 py-1 min-h-[32px] rounded border border-[#D4A843]/35 hover:bg-white/10 font-mono-tabular cursor-pointer"
              >
                +1s
              </button>
              <button
                type="button"
                onClick={() => setSyncOffsetSec((s) => s + 2)}
                aria-label="ግጥሙን 2 ሰከንድ አዘግይ"
                className="px-2 py-1 min-h-[32px] rounded border border-[#D4A843]/35 hover:bg-white/10 font-mono-tabular cursor-pointer"
              >
                +2s
              </button>
              <button
                type="button"
                onClick={handlePinCurrentStanzaToAudio}
                className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded border border-[#F6D57A]/60 text-[#F6D57A] hover:bg-[#D4A843]/20 cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>አሁን ያለው ድምፅ እዚህ ነው</span>
              </button>
            </div>
          )}

          {syncMode === 'mic' && (
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="flex items-end gap-0.5 h-4 px-2 py-1 rounded bg-black/30 border border-[#D4A843]/30"
                aria-label="የተለየ ድምፅ መጠን"
              >
                {[0.2, 0.4, 0.6, 0.8, 1].map((threshold, barIdx) => (
                  <span
                    key={barIdx}
                    className={`w-1 rounded-sm transition-all ${
                      micActive && !micPaused && audioLevel >= threshold * 0.65
                        ? 'bg-emerald-400 h-full'
                        : 'bg-white/20 h-1'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setMicPaused((p) => !p)}
                className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[34px] rounded border border-[#D4A843]/40 hover:bg-white/10 cursor-pointer"
              >
                {micPaused ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                <span>{micPaused ? 'ድምፅ መለያ ቀጥል' : 'ድምፅ መለያ ቆም'}</span>
              </button>
            </div>
          )}
        </div>

        {calibratingNotice && (
          <p className="text-xs text-emerald-300">{calibratingNotice}</p>
        )}

        {syncMode === 'mic' && micError && (
          <p className="text-xs text-amber-200 bg-black/30 px-3 py-1.5 rounded border border-amber-400/40">
            {micError}
          </p>
        )}

        {syncMode === 'mic' && !micError && (matchedPhraseHint || heardTranscript) && (
          <p className="text-xs text-emerald-300 truncate">
            {matchedPhraseHint ? `${matchedPhraseHint} · ` : ''}
            {heardTranscript ? `የተሰማ፦ «${heardTranscript}»` : ''}
          </p>
        )}
      </div>

      {/* Center Stage Lyrics */}
      <div className="my-auto py-3 sm:py-4 max-w-4xl w-full mx-auto text-center space-y-3 sm:space-y-4">
        {stanza.sectionTitle && (
          <p className="text-xs sm:text-sm uppercase tracking-wider text-[#E7BC52]/80">
            {stanza.sectionTitle}
          </p>
        )}

        <div className="space-y-2 sm:space-y-4">
          {stanza.lines.map((line, i) => {
            const isAutoMode = syncMode !== 'manual';
            const isCurrent = isAutoMode && i === activeLineIdx;
            const isPast = isAutoMode && i < activeLineIdx;
            const lineSlot = currentSlot?.lines[i];

            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setActiveLineIdx(i);
                  if (syncMode === 'youtube' && lineSlot) {
                    onCommandPlayer('seekTo', lineSlot.startSec);
                  }
                }}
                className={`block w-full text-center font-display-ethiopic text-xl sm:text-4xl md:text-5xl font-semibold leading-snug transition-all duration-300 cursor-pointer rounded-xl px-2.5 sm:px-4 py-1.5 ${
                  isCurrent
                    ? 'text-[#F6D57A] bg-[#D4A843]/12 ring-1 ring-[#D4A843]/45'
                    : isPast
                      ? 'text-[#FFF9EC]/55 hover:text-[#FFF9EC]/85'
                      : 'text-[#FFF9EC] hover:bg-white/5'
                }`}
              >
                {line.text}{' '}
                {line.response && (
                  <span className={isCurrent ? 'text-[#FFE89E]' : 'text-[#F6D57A]'}>
                    — {line.response}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {stanza.translation && (
          <p className="text-sm sm:text-xl text-[#E7BC52]/90 pt-1">
            ትርጉም፦ {stanza.translation}
          </p>
        )}

        {/* Thin progress bar inside current stanza */}
        {syncMode === 'youtube' && (
          <div className="max-w-md mx-auto pt-1">
            <div className="h-1 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-[#F6D57A] transition-all duration-200"
                style={{ width: `${Math.round(stanzaProgressRatio * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Next stanza pickup preview */}
        {nextStanza?.lines[0] && (
          <p className="text-xs sm:text-sm text-[#E8D8BC]/55 pt-1 truncate px-2">
            ቀጣይ አንቀጽ፦ {nextStanza.lines[0].text}
          </p>
        )}
      </div>

      {/* Bottom Controls: Stanza Index + Live Audio Play/Pause/Seek Transport */}
      <div className="space-y-2.5 border-t border-[#D4A843]/30 pt-2.5 sm:pt-3">
        {/* Quick stanza selector strip */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {mezmur.stanzas.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => handleJumpToStanza(idx)}
              aria-label={`አንቀጽ ${idx + 1}`}
              className={`min-w-[2rem] min-h-[32px] px-2 py-1 text-xs rounded font-mono-tabular cursor-pointer transition-colors ${
                idx === stanzaIdx
                  ? 'bg-[#D4A843] text-[#24040C] font-bold'
                  : 'border border-[#D4A843]/30 text-[#E8D8BC]/75 hover:bg-white/10'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        {/* Audio Transport + Stanza Prev/Next */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 w-full sm:w-auto justify-center">
            <button
              type="button"
              disabled={stanzaIdx === 0}
              onClick={() => handleJumpToStanza(Math.max(0, stanzaIdx - 1))}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-3 py-2 min-h-[40px] text-xs sm:text-sm rounded-lg border border-[#D4A843]/40 disabled:opacity-35 hover:bg-white/10 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>ቀዳሚ አንቀጽ</span>
            </button>
            <button
              type="button"
              disabled={stanzaIdx >= mezmur.stanzas.length - 1}
              onClick={() =>
                handleJumpToStanza(Math.min(mezmur.stanzas.length - 1, stanzaIdx + 1))
              }
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-3 py-2 min-h-[40px] text-xs sm:text-sm rounded-lg border border-[#D4A843]/40 disabled:opacity-35 hover:bg-white/10 cursor-pointer"
            >
              <span>ቀጣይ አንቀጽ</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Direct Stage Audio Pause / Play / Seek Controls */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => onCommandPlayer('seekDelta', -5)}
              aria-label="ድምፁን 5 ሰከንድ ወደ ኋላ መልስ"
              className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] text-xs rounded-lg border border-[#D4A843]/40 hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>-5s</span>
            </button>

            <button
              type="button"
              onClick={handleStageTogglePause}
              aria-label={playbackState.isPlaying ? 'ድምጹን አቁም (Pause)' : 'ድምጹን አጫውት'}
              className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2 min-h-[42px] text-xs sm:text-sm font-semibold rounded-lg cursor-pointer transition-colors ${
                playbackState.isPlaying
                  ? 'bg-[#D4A843] text-[#24040C] hover:bg-[#E7BC52]'
                  : 'bg-[#751328] text-[#FFF9EC] border border-[#D4A843] hover:bg-[#8E1832]'
              }`}
            >
              {playbackState.isPlaying ? (
                <>
                  <Pause className="w-4 h-4 fill-current" />
                  <span>ድምጹን አቁም (Pause)</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>ድምጹን አጫውት</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onCommandPlayer('seekDelta', 5)}
              aria-label="ድምፁን 5 ሰከንድ ወደ ፊት አራምድ"
              className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] text-xs rounded-lg border border-[#D4A843]/40 hover:bg-white/10 cursor-pointer"
            >
              <span>+5s</span>
              <RotateCw className="w-3.5 h-3.5" />
            </button>

            <span className="font-mono-tabular text-xs text-[#E8D8BC]/85 px-1">
              {formatTime(playbackState.currentTime)}
              {playbackState.duration > 0 ? ` / ${formatTime(playbackState.duration)}` : ''}
            </span>

            <button
              type="button"
              onClick={() => onCommandPlayer('toggleMute')}
              aria-label={playbackState.isMuted ? 'ድምፅ ክፈት' : 'ድምፅ ዝጋ'}
              className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-[#D4A843]/40 hover:bg-white/10 cursor-pointer"
            >
              {playbackState.isMuted ? (
                <VolumeX className="w-4 h-4 text-amber-300" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
