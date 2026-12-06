import test from 'node:test';
import assert from 'node:assert/strict';
import { MEZMURS } from '../data/mezmurs';
import {
  buildShareUrl,
  computeMasteryStats,
  extractYouTubeVideoId,
  filterMezmurs,
  formatTime,
  generateScheduleDays,
  maskWordsForPractice,
  parseRepeatMarker,
  parseTimestamp,
  type ProgressMap,
} from './rehearsalLogic';

test('catalog contains opening mezmur plus all 32 booklet mezmurs', () => {
  assert.equal(MEZMURS.length, 33);
  assert.equal(MEZMURS[0].number, 0);
  assert.equal(MEZMURS[1].number, 1);
  assert.equal(MEZMURS[32].number, 32);
  assert.equal(MEZMURS[32].title, 'እንዴት ብለህ ተገኘህ');
});

test('parseRepeatMarker extracts Ethiopic repeat numerals accurately', () => {
  assert.deepEqual(parseRepeatMarker('ይሄው ተወለደ የዓለም መድሐኒት (፫)'), {
    cleanText: 'ይሄው ተወለደ የዓለም መድሐኒት (፫)',
    repeatCount: 3,
    rawMarker: '(፫)',
  });
  assert.deepEqual(parseRepeatMarker('በሰማይ በምድር /፮/'), {
    cleanText: 'በሰማይ በምድር /፮/',
    repeatCount: 6,
    rawMarker: '/፮/',
  });
  assert.deepEqual(parseRepeatMarker('ጸናጽል /፭/ ለአሮን ካህን'), {
    cleanText: 'ጸናጽል /፭/ ለአሮን ካህን',
    repeatCount: 5,
    rawMarker: '/፭/',
  });
  assert.equal(parseRepeatMarker('ጌታ ተወለደ').repeatCount, 1);
});

test('formatTime and parseTimestamp round-trip cleanly', () => {
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(65), '01:05');
  assert.equal(formatTime(-4), '00:00');
  assert.equal(parseTimestamp('01:05'), 65);
  assert.equal(parseTimestamp('12:30'), 750);
  assert.equal(parseTimestamp('invalid'), null);
  assert.equal(parseTimestamp('1:75'), null);
});

test('extractYouTubeVideoId handles standard, short, embed, and raw IDs', () => {
  assert.equal(extractYouTubeVideoId('b8gdFTnUCHQ'), 'b8gdFTnUCHQ');
  assert.equal(
    extractYouTubeVideoId('https://www.youtube.com/watch?v=b8gdFTnUCHQ&t=18s'),
    'b8gdFTnUCHQ'
  );
  assert.equal(
    extractYouTubeVideoId('https://youtu.be/mBpXJK_l5Vo?si=abc'),
    'mBpXJK_l5Vo'
  );
  assert.equal(
    extractYouTubeVideoId('https://www.youtube.com/embed/bkzgL-hvw-g'),
    'bkzgL-hvw-g'
  );
  assert.equal(extractYouTubeVideoId('not-a-url'), null);
});

test('maskWordsForPractice hides 0% and 100% deterministically', () => {
  const line = 'በኤፍራታ ምድር ጌታ ተወለደ';
  const none = maskWordsForPractice(line, 0);
  assert.equal(none.length, 4);
  assert.equal(none.every((w) => !w.hidden), true);

  const all = maskWordsForPractice(line, 100);
  assert.equal(all.length, 4);
  assert.equal(all.every((w) => w.hidden), true);

  const half = maskWordsForPractice(line, 50);
  assert.equal(half.length, 4);
});

test('computeMasteryStats calculates progress breakdown accurately', () => {
  const sample = MEZMURS.slice(0, 4);
  const progress: ProgressMap = {
    [sample[0].id]: {
      status: 'mastered',
      favorite: true,
      notes: '',
      timestamps: [],
      practiceCount: 3,
    },
    [sample[1].id]: {
      status: 'memorized',
      favorite: false,
      notes: '',
      timestamps: [],
      practiceCount: 2,
    },
    [sample[2].id]: {
      status: 'practicing',
      favorite: true,
      notes: '',
      timestamps: [],
      practiceCount: 1,
    },
  };

  const stats = computeMasteryStats(sample, progress);
  assert.equal(stats.total, 4);
  assert.equal(stats.mastered, 1);
  assert.equal(stats.memorized, 1);
  assert.equal(stats.practicing, 1);
  assert.equal(stats.unstarted, 1);
  assert.equal(stats.favorites, 2);
  assert.equal(stats.completionPercent, 54);
});

test('filterMezmurs matches by number, page, category, favorite, and lyrics', () => {
  const progress: ProgressMap = {
    m4: {
      status: 'mastered',
      favorite: true,
      notes: '',
      timestamps: [],
      practiceCount: 1,
    },
  };

  const byNum = filterMezmurs(MEZMURS, {
    query: '4',
    category: 'ሁሉም',
    progressMap: progress,
  });
  assert.equal(byNum.some((m) => m.id === 'm4'), true);

  const byLyrics = filterMezmurs(MEZMURS, {
    query: 'ሰብአ ሰገል',
    category: 'ልደት',
    progressMap: progress,
  });
  assert.equal(byLyrics.length >= 2, true);

  const onlyFav = filterMezmurs(MEZMURS, {
    query: '',
    category: 'ሁሉም',
    onlyFavorites: true,
    progressMap: progress,
  });
  assert.deepEqual(onlyFav.map((m) => m.id), ['m4']);
});

test('generateScheduleDays distributes all 32 booklet mezmurs across 7 days', () => {
  const schedule = generateScheduleDays(MEZMURS, 7);
  assert.equal(schedule.length, 7);
  const totalScheduled = schedule.reduce((acc, d) => acc + d.mezmurIds.length, 0);
  assert.equal(totalScheduled, 32);
});

test('buildShareUrl encodes mezmur and loop markers cleanly', () => {
  const url = buildShareUrl('https://example.com', 'm15', 12, 48);
  assert.equal(url, 'https://example.com/?autostart=1&m=m15&a=12&b=48');
});
