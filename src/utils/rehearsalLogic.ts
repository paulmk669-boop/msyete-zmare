import type { Mezmur, MezmurCategory } from '../data/mezmurs';

export type MasteryStatus = 'unstarted' | 'practicing' | 'memorized' | 'mastered';

export interface StanzaTimestamp {
  stanzaId: string;
  seconds: number;
  label: string;
}

export interface MezmurUserProgress {
  status: MasteryStatus;
  favorite: boolean;
  notes: string;
  customVideoId?: string;
  timestamps: StanzaTimestamp[];
  practiceCount: number;
  lastPracticedAt?: string;
}

export type ProgressMap = Record<string, MezmurUserProgress>;

const ETHIOPIC_NUMERAL_VALUES: Record<string, number> = {
  '፪': 2,
  '፫': 3,
  '፬': 4,
  '፭': 5,
  '፮': 6,
  '፯': 7,
  '፰': 8,
  '፱': 9,
};

export interface ParsedLineResult {
  cleanText: string;
  repeatCount: number;
  rawMarker: string | null;
}

export function parseRepeatMarker(line: string): ParsedLineResult {
  const match = line.match(/(?:\(|\/)([፪፫፬፭፮፯፰፱])(?:\)|\/)/);
  if (!match) {
    return { cleanText: line.trim(), repeatCount: 1, rawMarker: null };
  }
  const numeral = match[1];
  const repeatCount = ETHIOPIC_NUMERAL_VALUES[numeral] ?? 1;
  return {
    cleanText: line.trim(),
    repeatCount,
    rawMarker: match[0],
  };
}

export function formatTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '00:00';
  const rounded = Math.floor(totalSeconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function parseTimestamp(input: string): number | null {
  const trimmed = input.trim();
  const match = trimmed.match(/^(\d{1,3}):([0-5]\d)$/);
  if (!match) return null;
  const mins = Number(match[1]);
  const secs = Number(match[2]);
  return mins * 60 + secs;
}

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const url = new URL(trimmed);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace(/^\//, '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const vParam = url.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
      return vParam;
    }
    const embedMatch = url.pathname.match(/\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch?.[1]) {
      return embedMatch[1];
    }
  } catch {
    return null;
  }
  return null;
}

export interface MaskedWord {
  word: string;
  hidden: boolean;
  index: number;
}

export function maskWordsForPractice(
  text: string,
  hidePercent: 0 | 25 | 50 | 75 | 100
): MaskedWord[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (hidePercent === 0) {
    return words.map((word, index) => ({ word, hidden: false, index }));
  }
  if (hidePercent === 100) {
    return words.map((word, index) => ({ word, hidden: true, index }));
  }
  return words.map((word, index) => {
    const bucket = (index * 37 + word.length * 13) % 100;
    return {
      word,
      hidden: bucket < hidePercent,
      index,
    };
  });
}

export interface MasterySummary {
  total: number;
  mastered: number;
  memorized: number;
  practicing: number;
  unstarted: number;
  favorites: number;
  completionPercent: number;
}

export function computeMasteryStats(
  mezmurs: Mezmur[],
  progressMap: ProgressMap
): MasterySummary {
  let mastered = 0;
  let memorized = 0;
  let practicing = 0;
  let favorites = 0;

  for (const m of mezmurs) {
    const p = progressMap[m.id];
    if (!p) continue;
    if (p.favorite) favorites += 1;
    if (p.status === 'mastered') mastered += 1;
    else if (p.status === 'memorized') memorized += 1;
    else if (p.status === 'practicing') practicing += 1;
  }

  const total = mezmurs.length;
  const unstarted = Math.max(0, total - mastered - memorized - practicing);
  const weighted = mastered + memorized * 0.8 + practicing * 0.35;
  const completionPercent = total > 0 ? Math.round((weighted / total) * 100) : 0;

  return {
    total,
    mastered,
    memorized,
    practicing,
    unstarted,
    favorites,
    completionPercent,
  };
}

export function normalizeEthiopic(input: string): string {
  return input
    .toLowerCase()
    .replace(/[ሀሐኀሃሓኃ]/g, 'ሀ')
    .replace(/[ሁሑኁ]/g, 'ሁ')
    .replace(/[ሂሒኂ]/g, 'ሂ')
    .replace(/[ሄሔኄ]/g, 'ሄ')
    .replace(/[ህሕኅ]/g, 'ህ')
    .replace(/[ሆሖኆ]/g, 'ሆ')
    .replace(/[ሠሰ]/g, 'ሰ')
    .replace(/[ሡሱ]/g, 'ሱ')
    .replace(/[ሢሲ]/g, 'ሲ')
    .replace(/[ሣሳ]/g, 'ሳ')
    .replace(/[ሤሴ]/g, 'ሴ')
    .replace(/[ሥስ]/g, 'ስ')
    .replace(/[ሦሶ]/g, 'ሶ')
    .replace(/[አዐኣዓ]/g, 'አ')
    .replace(/[ኡዑ]/g, 'ኡ')
    .replace(/[ኢዒ]/g, 'ኢ')
    .replace(/[ኤዔ]/g, 'ኤ')
    .replace(/[እዕ]/g, 'እ')
    .replace(/[ኦዖ]/g, 'ኦ')
    .replace(/[ፀጸ]/g, 'ጸ')
    .replace(/[ፁጹ]/g, 'ጹ')
    .replace(/[ፂጺ]/g, 'ጺ')
    .replace(/[ፃጻ]/g, 'ጻ')
    .replace(/[፼ፄ]/g, 'ጼ')
    .replace(/[ፅጽ]/g, 'ጽ')
    .replace(/[ፆጾ]/g, 'ጾ');
}

export function filterMezmurs(
  mezmurs: Mezmur[],
  options: {
    query: string;
    category: MezmurCategory | 'ሁሉም';
    onlyFavorites?: boolean;
    statusFilter?: MasteryStatus | 'all';
    playlistIds?: string[] | null;
    progressMap: ProgressMap;
  }
): Mezmur[] {
  const rawQ = options.query.trim();
  const q = normalizeEthiopic(rawQ);
  const qNoSpace = q.replace(/\s+/g, '');

  return mezmurs.filter((m) => {
    if (options.category !== 'ሁሉም' && m.category !== options.category) {
      return false;
    }

    if (options.playlistIds && !options.playlistIds.includes(m.id)) {
      return false;
    }

    const prog = options.progressMap[m.id];
    if (options.onlyFavorites && !prog?.favorite) {
      return false;
    }

    if (options.statusFilter && options.statusFilter !== 'all') {
      const st = prog?.status ?? 'unstarted';
      if (st !== options.statusFilter) return false;
    }

    if (!q) return true;

    if (String(m.number) === rawQ || `ገጽ ${m.page}` === rawQ || String(m.page) === rawQ) {
      return true;
    }

    const normTitle = normalizeEthiopic(m.title);
    if (normTitle.includes(q) || normTitle.replace(/\s+/g, '').includes(qNoSpace)) {
      return true;
    }

    return m.stanzas.some((s) =>
      s.lines.some((l) => {
        const normLine = normalizeEthiopic(l.text);
        const normResp = l.response ? normalizeEthiopic(l.response) : '';
        return (
          normLine.includes(q) ||
          normLine.replace(/\s+/g, '').includes(qNoSpace) ||
          normResp.includes(q)
        );
      })
    );
  });
}

export interface ScheduleDay {
  day: number;
  title: string;
  focus: string;
  mezmurIds: string[];
}

export function generateScheduleDays(mezmurs: Mezmur[], daysCount = 7): ScheduleDay[] {
  const bookMezmurs = mezmurs.filter((m) => m.number >= 1);
  const perDay = Math.ceil(bookMezmurs.length / daysCount);
  const dayNames = [
    'ቀን 1 — የልደት መግቢያ',
    'ቀን 2 — የቤተልሔም ዜና',
    'ቀን 3 — የእረኞችና ሰብአ ሰገል',
    'ቀን 4 — የምስጋና መዝሙራት',
    'ቀን 5 — የውዳሴና ዝማሬ',
    'ቀን 6 — የእመቤታችን ዝማሬ',
    'ቀን 7 — የግዕዝና አጠቃላይ ክለሳ',
  ];

  const days: ScheduleDay[] = [];
  for (let i = 0; i < daysCount; i += 1) {
    const slice = bookMezmurs.slice(i * perDay, (i + 1) * perDay);
    if (slice.length === 0) continue;
    days.push({
      day: i + 1,
      title: dayNames[i] ?? `ቀን ${i + 1}`,
      focus: `${slice[0].title} — ${slice[slice.length - 1].title}`,
      mezmurIds: slice.map((m) => m.id),
    });
  }
  return days;
}

export function buildShareUrl(
  origin: string,
  mezmurId: string,
  loopA: number | null,
  loopB: number | null
): string {
  const params = new URLSearchParams();
  params.set('autostart', '1');
  params.set('m', mezmurId);
  if (loopA !== null) params.set('a', String(Math.floor(loopA)));
  if (loopB !== null) params.set('b', String(Math.floor(loopB)));
  return `${origin}/?${params.toString()}`;
}
