import { useState } from 'react';
import {
  X,
  Calendar,
  Download,
  Upload,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Search,
} from 'lucide-react';
import type { Mezmur } from '../data/mezmurs';
import { FEATURES_CATALOG, type FeatureItem } from '../data/featuresCatalog';
import { generateScheduleDays, type ProgressMap } from '../utils/rehearsalLogic';

export function ScheduleView({
  mezmurs,
  progressMap,
  onSelectMezmur,
  onExportBackup,
  onImportBackup,
}: {
  mezmurs: Mezmur[];
  progressMap: ProgressMap;
  onSelectMezmur: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (json: string) => void;
}) {
  const days = generateScheduleDays(mezmurs, 7);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        onImportBackup(String(reader.result));
        setImportStatus('የጥናት መረጃዎ በተሳካ ሁኔታ ተመልሷል!');
      } catch {
        setImportStatus('ፋይሉ ትክክለኛ አይደለም።');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-5xl mx-auto p-3.5 sm:p-6 pb-20 lg:pb-8 space-y-5 sm:space-y-6">
      {/* Program Banner matching PDF Back Cover */}
      <div className="p-4 sm:p-6 rounded-xl border border-[#C49332]/50 bg-gradient-to-r from-[#450917] to-[#26040C] text-[#FBF5E8] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#E7BC52]">ልዩ የዝማሬ ምሽት — ምሴተ ዝማሬ 2019 ዓ.ም</p>
          <h1 className="font-display-ethiopic text-lg sm:text-2xl font-bold">
            ታህሳስ 28 ከ10:00 ጀምሮ · በወልድያ ደብረ ብርሃን ቅድስት ሥላሴ
          </h1>
          <p className="text-xs text-[#F3E6CE]/80">
            አዘጋጅ፦ ተክለ ሥላሴ ሰንበት ትምህርት ቤት ሚድያና መዝሙር ክፍል · Telegram / YouTube / TikTok: @tekleslase7
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#D4A843] text-[#24040C] hover:bg-[#E7BC52] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>መረጃ አውርድ (Backup)</span>
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#D4A843]/60 text-[#FBF5E8] hover:bg-white/10 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>መረጃ ጫን</span>
            <input type="file" accept="application/json" onChange={handleFileImport} className="sr-only" />
          </label>
        </div>
      </div>

      {importStatus && (
        <p className="text-xs px-4 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
          {importStatus}
        </p>
      )}

      {/* 7-Day Remote Rehearsal Grid */}
      <div className="space-y-3">
        <h2 className="font-display-ethiopic text-lg font-semibold flex items-center gap-2 text-[var(--accent-burgundy)]">
          <Calendar className="w-5 h-5" />
          <span>የ7 ቀን የርቀት አባላት የመዝሙር ጥናት መርሀግብር</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {days.map((day) => {
            const dayMezmurs = day.mezmurIds
              .map((id) => mezmurs.find((m) => m.id === id))
              .filter(Boolean) as Mezmur[];
            const doneCount = dayMezmurs.filter((m) => {
              const st = progressMap[m.id]?.status;
              return st === 'memorized' || st === 'mastered';
            }).length;

            return (
              <div
                key={day.day}
                className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm text-[var(--accent-burgundy)]">
                    {day.title}
                  </h3>
                  <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                    {doneCount}/{dayMezmurs.length} ተጠንቷል
                  </span>
                </div>
                <div className="divide-y divide-[var(--border-hairline)]">
                  {dayMezmurs.map((m) => {
                    const st = progressMap[m.id]?.status;
                    const isDone = st === 'memorized' || st === 'mastered';
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onSelectMezmur(m.id)}
                        className="w-full py-2 flex items-center justify-between text-left text-xs hover:text-[var(--accent-burgundy)] cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <span className="font-mono-tabular text-[var(--text-secondary)]">
                            {m.number}.
                          </span>
                          <span className="font-medium">{m.title}</span>
                        </span>
                        <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                          {isDone && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#0F4A2B] dark:text-emerald-400" />
                          )}
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function QuizMemorizeView({
  mezmurs,
  onSelectMezmur,
}: {
  mezmurs: Mezmur[];
  onSelectMezmur: (id: string) => void;
}) {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  // Deterministic questions built directly from the 32 PDF mezmurs
  const quizItems = mezmurs
    .filter((m) => m.number >= 1 && m.stanzas.length >= 1 && m.stanzas[0].lines.length >= 2)
    .slice(0, 12)
    .map((m, idx) => {
      const promptLine = m.stanzas[0].lines[0].text;
      const answerLine = m.stanzas[0].lines[1].text;
      const distractors = [
        mezmurs[(idx + 3) % mezmurs.length]?.stanzas[0]?.lines[1]?.text ?? 'ጌታ ተወለደ',
        mezmurs[(idx + 7) % mezmurs.length]?.stanzas[0]?.lines[0]?.text ?? 'ሃሌ ሉያ ለእግዚአብሔር',
      ];
      const choices = [answerLine, ...distractors].sort((a, b) => a.localeCompare(b));
      return { mezmur: m, promptLine, answerLine, choices };
    });

  const current = quizItems[questionIndex % quizItems.length];

  const handleAnswer = (choice: string) => {
    if (selectedChoice) return;
    setSelectedChoice(choice);
    if (choice === current.answerLine) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    setSelectedChoice(null);
    setQuestionIndex((i) => (i + 1) % quizItems.length);
  };

  return (
    <div className="max-w-2xl mx-auto p-3.5 sm:p-6 pb-20 lg:pb-8 space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h1 className="font-display-ethiopic text-xl sm:text-2xl font-bold text-[var(--accent-burgundy)]">
            የመዝሙር የቃል ጥናት ፈተና
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            ከ32ቱ የ2019 ዓ.ም መዝሙራት የተውጣጣ ቀጣይ መስመር መገመቻ
          </p>
        </div>
        <span className="font-mono-tabular text-xs sm:text-sm font-semibold">
          ውጤት፦ {score} · ጥያቄ {questionIndex + 1}/{quizItems.length}
        </span>
      </div>

      <div className="p-4 sm:p-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-4 sm:space-y-5">
        <div className="text-xs text-[var(--text-secondary)] flex items-center justify-between">
          <span>
            መዝሙር {current.mezmur.number} · {current.mezmur.title}
          </span>
          <button
            type="button"
            onClick={() => onSelectMezmur(current.mezmur.id)}
            className="text-[var(--accent-burgundy)] hover:underline cursor-pointer"
          >
            ወደ መዝሙሩ ሂድ
          </button>
        </div>

        <p className="font-display-ethiopic text-xl font-semibold text-center py-3 border-y border-[var(--border-hairline)]">
          «{current.promptLine}»
        </p>

        <div className="space-y-2.5">
          {current.choices.map((choice) => {
            const isPicked = selectedChoice === choice;
            const isCorrect = choice === current.answerLine;
            let stateCls =
              'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent-gold)]';
            if (selectedChoice) {
              if (isCorrect) {
                stateCls = 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 font-semibold';
              } else if (isPicked) {
                stateCls = 'border-red-600 bg-red-50 dark:bg-red-950/40';
              }
            }

            return (
              <button
                key={choice}
                type="button"
                onClick={() => handleAnswer(choice)}
                className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer ${stateCls}`}
              >
                {choice}
              </button>
            );
          })}
        </div>

        {selectedChoice && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleNext}
              className="px-4 py-2 rounded-lg bg-[#5B0E1E] text-white text-sm font-medium cursor-pointer"
            >
              ቀጣይ ጥያቄ →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function FeaturesDirectoryView({
  onLaunchFeature,
}: {
  onLaunchFeature: (target?: FeatureItem['actionTarget']) => void;
}) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<'ሁሉም' | FeatureItem['category']>('ሁሉም');

  const filtered = FEATURES_CATALOG.filter((f) => {
    if (cat !== 'ሁሉም' && f.category !== cat) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return f.title.toLowerCase().includes(q) || f.detail.toLowerCase().includes(q);
  });

  return (
    <div className="max-w-6xl mx-auto p-3.5 sm:p-6 pb-20 lg:pb-8 space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h1 className="font-display-ethiopic text-xl sm:text-2xl font-bold text-[var(--accent-burgundy)]">
            54+ ዘመናዊ የመዝሙር ማስጠኛ መሳሪያዎች ማውጫ
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            በተክለ ሥላሴ ሰንበት ትምህርት ቤት ሚድያ ክፍል የተዘጋጁ ሁሉም ዘመናዊ ፊውቸሮች
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="መሳሪያ ፈልግ..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            'ሁሉም',
            'ዩቲዩብ እና ድምፅ',
            'የድምፅ ማሰልጠኛ ላብራቶሪ',
            'ንባብ እና ትምህርት',
            'የርቀት አባላት ቅንጅት',
          ] as const
        ).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`px-3 py-1.5 text-xs rounded-lg border cursor-pointer ${
              cat === c
                ? 'bg-[#5B0E1E] text-white border-[#5B0E1E]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((feat) => (
          <button
            key={feat.id}
            type="button"
            onClick={() => onLaunchFeature(feat.actionTarget)}
            className="text-left p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--accent-gold)] transition-colors space-y-1.5 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="font-mono-tabular font-semibold text-[var(--accent-burgundy)]">
                #{feat.id}
              </span>
              <span>{feat.category}</span>
            </div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{feat.title}</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{feat.detail}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

export { StageProjectorModal } from './StageProjectorModal';

export function PdfBookletModal({
  page,
  onClose,
}: {
  page: number;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ኦሪጅናል የ2019 ዓ.ም PDF መጽሔት"
    >
      <div className="w-full max-w-5xl h-[90vh] sm:h-[88vh] rounded-xl border border-[#C49332] bg-[var(--bg-elevated)] flex flex-col overflow-hidden">
        <div className="px-3 sm:px-4 py-2.5 sm:py-3 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs sm:text-sm font-semibold text-[var(--accent-burgundy)]">
            ምሴተ ዝማሬ 2019 ዓ.ም — ኦሪጅናል መጽሔት (ገጽ {page})
          </h2>
          <div className="flex items-center gap-2">
            <a
              href={`/assets/aistudio/_____________2019_1_22029553.pdf#page=${page}`}
              target="_blank"
              rel="noreferrer"
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)] text-[var(--accent-burgundy)]"
            >
              በሙሉ ገጽ ክፈት ↗
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="መጽሔቱን ዝጋ"
              className="p-1.5 rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <iframe
          title="ምሴተ ዝማሬ 2019 ዓ.ም PDF"
          src={`/assets/aistudio/_____________2019_1_22029553.pdf#page=${page}`}
          className="w-full flex-1 bg-stone-100"
        />
      </div>
    </div>
  );
}

export function ShortcutsHelpModal({ onClose }: { onClose: () => void }) {
  const rows = [
    ['?', 'የቁልፍ ሰሌዳ አቋራጭ መመሪያ መክፈት/መዝጋት'],
    ['[ / ]', 'ቀዳሚ ወይም ቀጣይ መዝሙር'],
    ['D', 'ብራና (Light) / የምሽት መቅደስ (Dark) ገጽታ መቀየር'],
    ['P', 'የመድረክ እና ፕሮጀክተር እይታ መክፈት'],
    ['Space', 'በመድረክ እይታ ላይ ድምጹን ማቆም (Pause) / ማጫወት'],
  ];
  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="የቁልፍ ሰሌዳ አቋራጮች"
    >
      <div className="w-full max-w-md rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold flex items-center gap-2 text-[var(--accent-burgundy)]">
            <HelpCircle className="w-4 h-4" />
            <span>የቁልፍ ሰሌዳ አቋራጮች</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ዝጋ"
            className="p-1 rounded border border-[var(--border-hairline)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="divide-y divide-[var(--border-hairline)] text-xs">
          {rows.map(([key, desc]) => (
            <div key={key} className="py-2.5 flex items-center justify-between gap-4">
              <kbd className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono-tabular font-semibold">
                {key}
              </kbd>
              <span className="text-[var(--text-secondary)] text-right">{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
