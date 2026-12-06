import test from 'node:test';
import assert from 'node:assert/strict';
import { MEZMURS } from '../data/mezmurs';
import {
  buildMezmurTimeline,
  computeAudioLevelDb,
  estimateMezmurDuration,
  findBestStanzaByTranscript,
  mergeRollingTranscript,
  parseDurationString,
  resolveSyncedPosition,
  shouldAcceptTranscriptJump,
} from './audioSyncLogic';

test('parseDurationString parses MM:SS and HH:MM:SS reliably', () => {
  assert.equal(parseDurationString('04:35'), 275);
  assert.equal(parseDurationString('1:02:10'), 3730);
  assert.equal(parseDurationString(''), 0);
  assert.equal(parseDurationString('bad'), 0);
});

test('estimateMezmurDuration returns sensible duration and builds full timeline', () => {
  const m1 = MEZMURS[1];
  const est = estimateMezmurDuration(m1);
  assert.equal(est >= 40, true);

  const timeline = buildMezmurTimeline(m1, { totalDurationSec: 180 });
  assert.equal(timeline.length, m1.stanzas.length);
  assert.equal(timeline[0].startSec, 0);
  assert.equal(Math.round(timeline[timeline.length - 1].endSec), 180);

  // Midpoint lands in middle stanzas
  const mid = resolveSyncedPosition(timeline, 90);
  assert.equal(mid.stanzaIndex > 0 && mid.stanzaIndex < m1.stanzas.length - 1, true);
});

test('buildMezmurTimeline avoids over-stretching short mezmurs over long live YouTube videos', () => {
  const m1 = MEZMURS[1]; // 6 stanzas, ~155s estimated vocal duration
  // Long 10-minute video (600s) should reserve a subtle intro lead-in and keep natural cadence (~1.22x est)
  const timeline = buildMezmurTimeline(m1, { totalDurationSec: 600 });
  assert.equal(timeline[0].startSec >= 6 && timeline[0].startSec <= 12, true);
  assert.equal(timeline[timeline.length - 1].endSec < 260, true);
  const posAt65 = resolveSyncedPosition(timeline, 65);
  assert.equal(posAt65.stanzaIndex >= 1, true);
});

test('buildMezmurTimeline learns tempo scale from pinned timestamps and preserves syncOffsetSec', () => {
  const m1 = MEZMURS[1];
  // User pins Stanza 3 (index 2) at 64s and Stanza 4 (index 3) at 96s -> 32s per stanza pace
  const calibrated = buildMezmurTimeline(m1, {
    totalDurationSec: 360,
    pinnedTimestamps: [
      { stanzaId: m1.stanzas[2].id, seconds: 64, label: '01:04' },
      { stanzaId: m1.stanzas[3].id, seconds: 96, label: '01:36' },
    ],
  });

  assert.equal(Math.round(calibrated[2].startSec), 64);
  assert.equal(Math.round(calibrated[3].startSec), 96);
  const stanza4Dur = calibrated[4].endSec - calibrated[4].startSec;
  assert.equal(stanza4Dur >= 25 && stanza4Dur <= 45, true);

  const shifted = buildMezmurTimeline(m1, {
    totalDurationSec: 200,
    pinnedTimestamps: [{ stanzaId: m1.stanzas[2].id, seconds: 64, label: '01:04' }],
    syncOffsetSec: 5,
  });
  assert.equal(Math.round(shifted[2].startSec), 69);
});

test('findBestStanzaByTranscript matches Ethiopic lyrics and guards backward jumps', () => {
  const m1 = MEZMURS[1]; // ይሄው ተወለደ
  const hit = findBestStanzaByTranscript(m1, 'ሰብዓ ሰገል መጡ ሊሰግዱ');
  assert.ok(hit !== null);
  assert.equal(hit.stanzaIndex, 2);
  assert.equal(hit.confidence >= 0.4, true);

  const hit2 = findBestStanzaByTranscript(m1, 'ውሀ ሁኖልና ማርና ወተት');
  assert.ok(hit2 !== null);
  assert.equal(hit2.stanzaIndex, 4);

  const merged = mergeRollingTranscript(['ሰብአ', 'ሰገል መጡ', 'ሊሰግዱ በሙሉ']);
  assert.equal(merged, 'ሰብአ ሰገል መጡ ሊሰግዱ በሙሉ');

  assert.equal(
    shouldAcceptTranscriptJump(3, {
      stanzaIndex: 1,
      lineIndex: 0,
      confidence: 0.42,
      matchedText: 'weak backward jump',
    }),
    false
  );
  assert.equal(
    shouldAcceptTranscriptJump(3, {
      stanzaIndex: 4,
      lineIndex: 0,
      confidence: 0.42,
      matchedText: 'forward advance',
    }),
    true
  );

  const miss = findBestStanzaByTranscript(m1, 'xyz');
  assert.equal(miss, null);
});

test('computeAudioLevelDb distinguishes silence from singing energy', () => {
  const silence = new Float32Array([0, 0.001, -0.001, 0]);
  const silentRes = computeAudioLevelDb(silence);
  assert.equal(silentRes.isSinging, false);

  const singing = new Float32Array([0.12, -0.15, 0.14, -0.11]);
  const singRes = computeAudioLevelDb(singing);
  assert.equal(singRes.isSinging, true);
  assert.equal(singRes.normalized > 0.5, true);
});
