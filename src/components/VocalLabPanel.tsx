import { useEffect, useRef, useState } from 'react';
import {
  Drum,
  Music,
  Mic,
  Square,
  Play,
  Volume2,
  Clock,
  Users,
  Radio,
} from 'lucide-react';
import type { KignitName, Mezmur } from '../data/mezmurs';
import { sacredAudio } from '../utils/sacredAudio';
import { formatTime } from '../utils/rehearsalLogic';

interface VocalLabPanelProps {
  mezmur: Mezmur;
  compact?: boolean;
}

const CHROMATIC_NOTES: { label: string; freq: number }[] = [
  { label: 'C4', freq: 261.63 },
  { label: 'D4', freq: 293.66 },
  { label: 'E4', freq: 329.63 },
  { label: 'F4', freq: 349.23 },
  { label: 'G4', freq: 392.0 },
  { label: 'A4', freq: 440.0 },
  { label: 'B4', freq: 493.88 },
  { label: 'C5', freq: 523.25 },
];

const KIGNITS: KignitName[] = ['ትዝታ', 'ባቲ', 'አምባሰል', 'አንቺሆዬ'];

const VOICE_PARTS = [
  {
    name: 'ቀጭን ድምፅ (Soprano)',
    range: 'C4 – G5',
    guidance: 'ዋናውን የመዝሙሩን የላይኛውን ዜማ ትይዛላችሁ፤ በረጅም ድምፅ ትንፋሽን በጋራ መከፋፈል።',
  },
  {
    name: 'መካከለኛ (Alto)',
    range: 'G3 – D5',
    guidance: 'ዜማውን የሚያደምቅ ረጋ ያለ ውስጣዊ ቃና፤ ከመሪው ጋር ፍጹም እኩል ምት ይያዙ።',
  },
  {
    name: 'ጎርናና (Tenor)',
    range: 'C3 – G4',
    guidance: 'በ«ቤተልሔም» እና «አማኑኤል» የመቀባበያ ክፍሎች ላይ ጉልህና የጠራ ድምፅ ይስጡ።',
  },
  {
    name: 'ወፍራም ድምፅ (Bass)',
    range: 'E2 – C4',
    guidance: 'የጉባኤው መሠረት እና ከበሮ ጋር የሚዋሃድ የረጋ ድጋፍ፤ የቃላት አጠራርን ግልጽ ያድርጉ።',
  },
];

export function VocalLabPanel({ mezmur, compact = false }: VocalLabPanelProps) {
  const [bpm, setBpm] = useState(mezmur.recommendedBpm);
  const [beatsPerBar, setBeatsPerBar] = useState<2 | 3 | 4 | 6>(
    mezmur.timeSignature === '2/4'
      ? 2
      : mezmur.timeSignature === '3/4'
      ? 3
      : mezmur.timeSignature === '6/8'
      ? 6
      : 4
  );
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [currentBeat, setCurrentBeat] = useState<number>(-1);
  const [droneOn, setDroneOn] = useState(false);
  const [droneFreq, setDroneFreq] = useState(261.63);
  const [activeVoicePart, setActiveVoicePart] = useState(0);

  // Warmup Timer
  const [warmupSec, setWarmupSec] = useState(0);
  const [warmupRunning, setWarmupRunning] = useState(false);

  // Session Rehearsal Timer
  const [sessionSec, setSessionSec] = useState(0);

  // Mic Recorder
  const [recording, setRecording] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const tapTimesRef = useRef<number[]>([]);

  useEffect(() => {
    setBpm(mezmur.recommendedBpm);
  }, [mezmur.id, mezmur.recommendedBpm]);

  useEffect(() => {
    if (metronomeOn) {
      sacredAudio.startMetronome(bpm, beatsPerBar, (b) => setCurrentBeat(b));
    } else {
      sacredAudio.stopMetronome();
      setCurrentBeat(-1);
    }
    return () => sacredAudio.stopMetronome();
  }, [metronomeOn, bpm, beatsPerBar]);

  useEffect(() => {
    if (droneOn) {
      sacredAudio.startDrone(droneFreq);
    } else {
      sacredAudio.stopDrone();
    }
    return () => sacredAudio.stopDrone();
  }, [droneOn, droneFreq]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSessionSec((s) => s + 1);
      if (warmupRunning) {
        setWarmupSec((w) => w + 1);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [warmupRunning]);

  const handleTapTempo = () => {
    const now = Date.now();
    const list = tapTimesRef.current.filter((t) => now - t < 2500);
    list.push(now);
    tapTimesRef.current = list;
    if (list.length >= 2) {
      const diffs: number[] = [];
      for (let i = 1; i < list.length; i += 1) {
        diffs.push(list[i] - list[i - 1]);
      }
      const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      const computed = Math.min(160, Math.max(45, Math.round(60000 / avg)));
      setBpm(computed);
    }
    sacredAudio.playKeberoHit(true);
  };

  const handleToggleRecord = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }
    setMicError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError('ይህ አሳሽ ማይክሮፎን መቅዳትን አይደግፍም።');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedAudioUrl(url);
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
    } catch {
      setMicError('ማይክሮፎን ፍቃድ አልተሰጠም ወይም አልተገኘም።');
    }
  };

  return (
    <div className={compact ? 'p-3.5 sm:p-4 pb-16 lg:pb-4 space-y-5' : 'max-w-5xl mx-auto p-3.5 sm:p-6 pb-20 lg:pb-8 space-y-5 sm:space-y-6'}>
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <h1 className="font-display-ethiopic text-xl sm:text-2xl font-bold text-[var(--accent-burgundy)]">
              የድምፅ፣ የከበሮ እና የቅኝት ማሰልጠኛ ላብራቶሪ
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              ንቁ መዝሙር፦ {mezmur.title} ({mezmur.kignit} ቅኝት · {mezmur.recommendedBpm} BPM)
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono-tabular px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
            <Clock className="w-3.5 h-3.5 text-[var(--accent-burgundy)]" />
            <span>የዛሬ ልምምድ፦ {formatTime(sessionSec)}</span>
          </div>
        </div>
      )}

      <div className={compact ? 'space-y-4' : 'grid grid-cols-1 md:grid-cols-2 gap-6'}>
        {/* 1. Kebero Metronome */}
        <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2 text-[var(--accent-burgundy)]">
              <Drum className="w-4 h-4" />
              <span>የከበሮ ምት መቆጣጠሪያ (Kebero)</span>
            </h3>
            <span className="font-mono-tabular text-sm font-bold">{bpm} BPM</span>
          </div>

          <input
            type="range"
            aria-label="የከበሮ ፍጥነት BPM"
            min={45}
            max={160}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="w-full accent-[#5B0E1E]"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {([2, 3, 4, 6] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBeatsPerBar(b)}
                  className={`px-2 py-1 text-xs font-mono-tabular rounded border cursor-pointer ${
                    beatsPerBar === b
                      ? 'bg-[#5B0E1E] text-white border-[#5B0E1E]'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                  }`}
                >
                  {b === 6 ? '6/8' : `${b}/4`}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTapTempo}
                className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)] cursor-pointer"
              >
                በንክኪ ለካ (Tap)
              </button>
              <button
                type="button"
                onClick={() => setMetronomeOn((v) => !v)}
                className={`px-3.5 py-1.5 text-xs rounded-lg font-medium cursor-pointer ${
                  metronomeOn
                    ? 'bg-red-700 text-white'
                    : 'bg-[#0F4A2B] text-white'
                }`}
              >
                {metronomeOn ? 'ከበሮ አቁም' : 'ከበሮ አስነሳ'}
              </button>
            </div>
          </div>

          {/* Visual Beat Indicator Boxes */}
          <div className="flex items-center gap-2 pt-1">
            {Array.from({ length: beatsPerBar }).map((_, idx) => (
              <div
                key={idx}
                className={`h-2.5 flex-1 rounded transition-colors ${
                  currentBeat === idx
                    ? idx === 0
                      ? 'bg-[#5B0E1E] dark:bg-[#E0B653]'
                      : 'bg-[#0F4A2B] dark:bg-[#C49332]/70'
                    : 'bg-[var(--border-hairline)]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* 2. Ethiopian Kignit & Pitch Pipe */}
        <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold flex items-center gap-2 text-[var(--accent-burgundy)]">
              <Music className="w-4 h-4 shrink-0" />
              <span>ቅኝት እና የድምፅ መቃኛ</span>
            </h3>
            <button
              type="button"
              onClick={() => setDroneOn((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded border cursor-pointer ${
                droneOn
                  ? 'bg-[#5B0E1E] text-white border-[#5B0E1E]'
                  : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
              }`}
            >
              <Radio className="w-3 h-3" />
              <span>{droneOn ? 'ድጋፍ ዝጋ' : 'የጸሎት ድጋፍ ድምፅ'}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {KIGNITS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => sacredAudio.playKignitScale(k, droneFreq)}
                className={`px-3 py-1.5 text-xs rounded-lg border cursor-pointer transition-colors ${
                  mezmur.kignit === k
                    ? 'border-[var(--accent-gold)] bg-[var(--bg-surface)] font-semibold text-[var(--accent-burgundy)]'
                    : 'border-[var(--border-hairline)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                ▶ {k} ቅኝት
              </button>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {CHROMATIC_NOTES.map((note) => (
              <button
                key={note.label}
                type="button"
                onClick={() => {
                  setDroneFreq(note.freq);
                  sacredAudio.playTone(note.freq, 0.9, 0.16, 'triangle');
                }}
                className={`py-1.5 text-xs font-mono-tabular rounded border cursor-pointer ${
                  droneFreq === note.freq
                    ? 'border-[var(--accent-gold)] bg-[var(--accent-gold)]/15 font-semibold'
                    : 'border-[var(--border-hairline)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                {note.label}
              </button>
            ))}
          </div>
        </div>

        {/* 3. Microphone Self-Recorder */}
        <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2 text-[var(--accent-burgundy)]">
              <Mic className="w-4 h-4" />
              <span>የራስ ድምፅ መቅጃ እና መገምገሚያ</span>
            </h3>
            <button
              type="button"
              onClick={handleToggleRecord}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg font-medium cursor-pointer ${
                recording ? 'bg-red-700 text-white' : 'bg-[#5B0E1E] text-white'
              }`}
            >
              {recording ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>መቅዳት አቁም</span>
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" />
                  <span>ድምፅህን ቅዳ</span>
                </>
              )}
            </button>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            መዝሙሩን ሲለማመዱ የራስዎን ድምፅ በማይክሮፎን ቀድተው ወዲያውኑ መልሰው ይገምግሙ።
          </p>
          {micError && (
            <p className="text-xs text-red-600 dark:text-red-400">{micError}</p>
          )}
          {recordedAudioUrl && (
            <audio controls src={recordedAudioUrl} className="w-full h-9" />
          )}
        </div>

        {/* 4. 4-Part SATB Choir Guide + Warmup Timer */}
        <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold flex items-center gap-2 text-[var(--accent-burgundy)]">
              <Users className="w-4 h-4 shrink-0" />
              <span>የ4 ድምፅ ክፍሎች እና ማሟሟቂያ</span>
            </h3>
            <div className="flex items-center gap-2">
              <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                {formatTime(warmupSec)}
              </span>
              <button
                type="button"
                onClick={() => setWarmupRunning((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded border border-[var(--border-hairline)] cursor-pointer hover:bg-[var(--bg-surface)]"
              >
                {warmupRunning ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{warmupRunning ? 'አቁም' : 'ማሟሟቂያ ጀምር'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {VOICE_PARTS.map((vp, idx) => (
              <button
                key={vp.name}
                type="button"
                onClick={() => setActiveVoicePart(idx)}
                className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                  activeVoicePart === idx
                    ? 'bg-[#0F4A2B] text-white border-[#0F4A2B]'
                    : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                }`}
              >
                {vp.name.split(' ')[0]}
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-[var(--border-hairline)] text-xs space-y-1.5">
            <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
              <span>{VOICE_PARTS[activeVoicePart].name}</span>
              <span className="font-mono-tabular text-[var(--accent-burgundy)]">
                {VOICE_PARTS[activeVoicePart].range}
              </span>
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              {VOICE_PARTS[activeVoicePart].guidance}
            </p>
            <button
              type="button"
              onClick={() => {
                sacredAudio.playTone(261.63, 0.5, 0.14);
                window.setTimeout(() => sacredAudio.playTone(329.63, 0.5, 0.14), 450);
                window.setTimeout(() => sacredAudio.playTone(392.0, 0.7, 0.14), 900);
              }}
              className="mt-1 inline-flex items-center gap-1 text-[var(--accent-burgundy)] hover:underline cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>የመነሻ ድምፅ ማሟሟቂያ ስማ</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
