import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, ArrowRight, Play, Sparkles } from 'lucide-react';
import { ChariotArchFrame, FlyingAngelLeft, FlyingAngelRight, PdfCoverLogo } from './AngelArtwork';
import { sacredAudio } from '../utils/sacredAudio';

interface OpeningCeremonyProps {
  onEnterStudio: (startWithExcerpt?: boolean) => void;
}

const EXCERPT_VIDEO_ID = 'b8gdFTnUCHQ'; // መድኃኔዓለም የለም የሚሳነው | 2018 የአእላፋት ዝማሬ
const EXCERPT_START_SEC = 18;
const EXCERPT_END_SEC = 52;

export function OpeningCeremony({ onEnterStudio }: OpeningCeremonyProps) {
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [excerptPlaying, setExcerptPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<{
    playVideo?: () => void;
    pauseVideo?: () => void;
    unMute?: () => void;
    mute?: () => void;
    seekTo?: (sec: number, allow: boolean) => void;
    getCurrentTime?: () => number;
    destroy?: () => void;
  } | null>(null);

  useEffect(() => {
    let timerId: number | null = null;
    let mounted = true;

    const initYouTube = () => {
      const YT = (window as unknown as {
        YT?: {
          Player: new (
            el: HTMLElement,
            opts: Record<string, unknown>
          ) => NonNullable<typeof ytPlayerRef.current>;
        };
      }).YT;

      if (!YT?.Player || !playerContainerRef.current || !mounted) return;

      ytPlayerRef.current = new YT.Player(playerContainerRef.current, {
        width: '1',
        height: '1',
        videoId: EXCERPT_VIDEO_ID,
        playerVars: {
          autoplay: 1,
          mute: 1,
          start: EXCERPT_START_SEC,
          end: EXCERPT_END_SEC,
          controls: 0,
          rel: 0,
          playsinline: 1,
        },
        events: {
          onReady: (ev: { target: NonNullable<typeof ytPlayerRef.current> }) => {
            setExcerptPlaying(true);
            ev.target.playVideo?.();
          },
          onStateChange: (ev: { data: number }) => {
            // 1 = PLAYING, 0 = ENDED
            if (ev.data === 1) {
              setExcerptPlaying(true);
            } else if (ev.data === 0) {
              ytPlayerRef.current?.seekTo?.(EXCERPT_START_SEC, true);
              ytPlayerRef.current?.playVideo?.();
            }
          },
        },
      });
    };

    if (!(window as unknown as { YT?: { Player?: unknown } }).YT?.Player) {
      const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]');
      if (!existingScript) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
      const prevCallback = (window as unknown as { onYouTubeIframeAPIReady?: () => void })
        .onYouTubeIframeAPIReady;
      (window as unknown as { onYouTubeIframeAPIReady?: () => void }).onYouTubeIframeAPIReady =
        () => {
          prevCallback?.();
          initYouTube();
        };
    } else {
      initYouTube();
    }

    timerId = window.setInterval(() => {
      if (audioUnlocked) {
        setElapsedSec((prev) => (prev + 1) % 34);
      }
    }, 1000);

    return () => {
      mounted = false;
      if (timerId !== null) window.clearInterval(timerId);
      sacredAudio.stopExcerptTimers();
      try {
        ytPlayerRef.current?.destroy?.();
      } catch {
        // ignore cleanup error
      }
    };
  }, [audioUnlocked]);

  const handleEnableExcerptAudio = () => {
    setAudioUnlocked(true);
    setExcerptPlaying(true);
    sacredAudio.playSacredChimeExcerpt();
    try {
      ytPlayerRef.current?.unMute?.();
      ytPlayerRef.current?.seekTo?.(EXCERPT_START_SEC, true);
      ytPlayerRef.current?.playVideo?.();
    } catch {
      // Web Audio sacred chime plays as immediate audio confirmation
    }
  };

  const handleToggleMute = () => {
    if (!audioUnlocked) {
      handleEnableExcerptAudio();
      return;
    }
    setAudioUnlocked(false);
    sacredAudio.stopExcerptTimers();
    try {
      ytPlayerRef.current?.mute?.();
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-y-auto overflow-x-hidden bg-gradient-to-b from-[#450917] via-[#2F0610] to-[#1D0309] text-[#FBF5E8] px-4 py-5 sm:py-10"
      role="dialog"
      aria-modal="true"
      aria-label="የምሴተ ዝማሬ መክፈቻ መርሀግብር"
    >
      {/* Hidden YouTube Excerpt Audio Engine */}
      <div className="sr-only" aria-hidden="true">
        <div ref={playerContainerRef} />
      </div>

      {/* Ornate Corner Gold Frame */}
      <div
        className="pointer-events-none fixed inset-2 sm:inset-5 border border-[#D4A843]/45"
        aria-hidden="true"
      />

      {/* Top Institutional Header */}
      <div className="relative z-10 text-center space-y-1 pt-1 px-2">
        <p className="text-[11px] sm:text-sm tracking-wider sm:tracking-widest text-[#E7BC52] font-medium">
          ወልድያ ደብረ ብርሃን ቅድስት ሥላሴ ቤተ ክርስቲያን
        </p>
        <p className="text-[11px] sm:text-xs text-[#F3E6CE]/80">
          በተክለ ሥላሴ ሰንበት ትምህርት ቤት ሚድያ ክፍል የተዘጋጀ
        </p>
      </div>

      {/* Ceremonial Centerpiece: Flying Angels + Chariot Central Page-1 PDF Logo */}
      <div className="relative z-10 flex flex-col items-center my-auto py-3 sm:py-4 w-full max-w-4xl">
        <div className="flex items-center justify-center gap-1 sm:gap-8 w-full">
          {/* Left Flying Angel */}
          <div className="w-16 sm:w-40 md:w-44 shrink-0 animate-angel-left">
            <FlyingAngelLeft className="w-full h-auto drop-shadow-[0_10px_24px_rgba(212,168,67,0.3)]" />
          </div>

          {/* Central Page-1 PDF Logo entering in Chariot / ሰረገላ style */}
          <div className="animate-chariot-enter shrink-0">
            <ChariotArchFrame>
              <PdfCoverLogo className="w-24 h-24 sm:w-36 sm:h-36 md:w-40 md:h-40 rounded-2xl" />
            </ChariotArchFrame>
          </div>

          {/* Right Flying Angel */}
          <div className="w-16 sm:w-40 md:w-44 shrink-0 animate-angel-right">
            <FlyingAngelRight className="w-full h-auto drop-shadow-[0_10px_24px_rgba(212,168,67,0.3)]" />
          </div>
        </div>

        {/* Title Lockup */}
        <div className="mt-4 sm:mt-6 text-center space-y-1.5 sm:space-y-2 max-w-2xl px-1">
          <h1 className="font-display-ethiopic text-2xl sm:text-5xl font-bold text-[#F6D57A] tracking-tight text-balance">
            ምሴተ ዝማሬ — ዝማሬ ደብረ ብርሃን
          </h1>
          <p className="text-xs sm:text-base text-[#F5EAD6]/90 leading-relaxed">
            ለርቀት አባላት ዘመናዊ የመዝሙር ማስጠኛ ስቱዲዮ · 2019 ዓ.ም (32ቱ መዝሙራት ከአእላፋት ዝማሬ ጋር)
          </p>
        </div>

        {/* Opening Excerpt Audio Strip: መድኃኔዓለም የለም የሚሳነው */}
        <div className="mt-4 sm:mt-6 w-full max-w-xl border border-[#D4A843]/40 bg-[#24040C]/85 px-3.5 py-3 sm:px-6 sm:py-4 rounded-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 text-left">
              <div className="text-xs text-[#E7BC52] font-medium flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>የመክፈቻ ተቀንጭቦ ዝማሬ (አእላፋት ዝማሬ)</span>
              </div>
              <p className="font-display-ethiopic text-base sm:text-lg font-semibold text-white">
                መድኃኔዓለም የለም የሚሳነው
              </p>
              <p className="text-xs text-[#E8D8BC]/75 font-mono-tabular">
                {audioUnlocked
                  ? `ድምፅ እየተሰማ ነው · 00:${String(elapsedSec + 18).padStart(2, '0')} / 00:52`
                  : excerptPlaying
                  ? 'ዝግጁ ነው — ድምፁን ለመስማት «ድምፅ ይክፈቱ» የሚለውን ይጫኑ'
                  : 'ከዩቲዩብ የአእላፋት ዝማሬ ሰርቨር ጋር በመገናኘት ላይ...'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleMute}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-[#D4A843] text-[#24040C] font-semibold text-sm hover:bg-[#E7BC52] transition-colors cursor-pointer whitespace-nowrap"
              >
                {audioUnlocked ? (
                  <>
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    <span>ድምፅ ዝጋ</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>ድምፅ ይክፈቱ</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Primary Action Controls */}
        <div className="mt-4 sm:mt-6 flex flex-col sm:flex-row w-full max-w-md sm:max-w-none items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              sacredAudio.playTone(392, 0.4, 0.1, 'sine');
              onEnterStudio(true);
            }}
            className="inline-flex items-center justify-center gap-2.5 px-5 py-3 min-h-[46px] rounded-lg bg-[#0F4A2B] border border-[#D4A843]/70 text-[#FBF5E8] font-semibold text-sm sm:text-base hover:bg-[#145D37] transition-colors cursor-pointer"
          >
            <span>ወደ መዝሙር ማስጠኛው ይግቡ</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onEnterStudio(false)}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-lg border border-[#D4A843]/40 text-[#F3E6CE] text-sm hover:bg-white/5 transition-colors cursor-pointer"
          >
            <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>በጸጥታ ይጀምሩ</span>
          </button>
        </div>
      </div>

      {/* Footer Attribution */}
      <div className="relative z-10 text-center text-[11px] sm:text-xs text-[#E8D8BC]/70 pb-1 px-2">
        ታህሳስ 28 ከ10:00 ጀምሮ · በወልድያ ደብረ ብርሃን ቅድስት ሥላሴ · @tekleslase7
      </div>
    </div>
  );
}
