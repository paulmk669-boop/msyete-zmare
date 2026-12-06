import type { Mezmur } from '../data/mezmurs';
import { normalizeEthiopic, parseRepeatMarker, type StanzaTimestamp } from './rehearsalLogic';

export interface TimelineLineSlot {
  lineIndex: number;
  startSec: number;
  endSec: number;
}

export interface TimelineStanzaSlot {
  stanzaIndex: number;
  stanzaId: string;
  startSec: number;
  endSec: number;
  lines: TimelineLineSlot[];
}

export interface SyncedPosition {
  stanzaIndex: number;
  lineIndex: number;
  stanzaProgress: number;
}

export function parseDurationString(text: string | undefined): number {
  if (!text) return 0;
  const cleaned = text.trim();
  if (!cleaned) return 0;
  const parts = cleaned.split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return 0;
}

interface LineCadenceEstimate {
  weight: number;
  seconds: number;
}

function estimateLineCadence(
  lineText: string,
  responseText: string | undefined,
  bpmFactor: number
): LineCadenceEstimate {
  // Handle partial phrase repeats such as "በኤፍራታ ምድር /በቤተልሔም/፪/"
  const partialMatch = lineText.match(/^(.*?)\/([^/]+)\/([፪፫፬፭፮፯፰፱])\/(.*)$/);
  const { repeatCount } = parseRepeatMarker(lineText);

  let effectiveChars = 0;
  let effectiveWords = 0;

  if (partialMatch) {
    const prefix = `${partialMatch[1]} ${partialMatch[4]}`.trim();
    const repeatedPart = partialMatch[2].trim();
    const resp = responseText?.trim() ?? '';
    const prefixWords = prefix ? prefix.split(/\s+/).filter(Boolean).length : 0;
    const repWords = repeatedPart ? repeatedPart.split(/\s+/).filter(Boolean).length : 0;
    const respWords = resp ? resp.split(/\s+/).filter(Boolean).length : 0;

    effectiveChars = Math.max(
      10,
      prefix.length + repeatedPart.length * repeatCount + resp.length
    );
    effectiveWords = prefixWords + repWords * repeatCount + respWords;
  } else {
    const cleanLine = lineText.replace(/\([፪፫፬፭፮፯፰፱]\)/g, '').trim();
    const resp = responseText?.trim() ?? '';
    const words = cleanLine ? cleanLine.split(/\s+/).filter(Boolean).length : 0;
    const respWords = resp ? resp.split(/\s+/).filter(Boolean).length : 0;

    effectiveChars = Math.max(8, cleanLine.length + resp.length) * repeatCount;
    effectiveWords = (words + respWords) * repeatCount;
  }

  const seconds = Math.max(4.2, effectiveWords * 0.85 * bpmFactor);
  return {
    weight: effectiveChars,
    seconds,
  };
}

export function estimateMezmurDuration(mezmur: Mezmur): number {
  const bpmFactor = Math.max(0.72, Math.min(1.38, 92 / (mezmur.recommendedBpm || 92)));
  let totalSec = 0;
  for (const stanza of mezmur.stanzas) {
    for (const line of stanza.lines) {
      totalSec += estimateLineCadence(line.text, line.response, bpmFactor).seconds;
    }
    totalSec += 1.5; // stanza breath pause
  }
  return Math.max(30, Math.round(totalSec));
}

export function buildMezmurTimeline(
  mezmur: Mezmur,
  options: {
    totalDurationSec?: number;
    startOffsetSec?: number;
    pinnedTimestamps?: StanzaTimestamp[];
    syncOffsetSec?: number;
  } = {}
): TimelineStanzaSlot[] {
  const stanzas = mezmur.stanzas;
  if (stanzas.length === 0) return [];

  const bpmFactor = Math.max(0.72, Math.min(1.38, 92 / (mezmur.recommendedBpm || 92)));
  const explicitStart = Math.max(0, options.startOffsetSec ?? mezmur.defaultStartSec ?? 0);
  const shift = options.syncOffsetSec ?? 0;

  const stanzaEstimates = stanzas.map((stanza) => {
    const lineInfos = stanza.lines.map((l) =>
      estimateLineCadence(l.text, l.response, bpmFactor)
    );
    const estSec = Math.max(
      4.5,
      lineInfos.reduce((acc, item) => acc + item.seconds, 0) + 1.5
    );
    const weight = Math.max(
      12,
      lineInfos.reduce((acc, item) => acc + item.weight, 0)
    );
    return { estSec, weight, lineInfos };
  });

  const estVocalTotal = Math.max(
    30,
    stanzaEstimates.reduce((acc, item) => acc + item.estSec, 0)
  );

  const pinnedByStanza = new Map<number, number>();
  for (const pin of options.pinnedTimestamps ?? []) {
    const idx = stanzas.findIndex((s) => s.id === pin.stanzaId);
    if (idx >= 0 && Number.isFinite(pin.seconds) && pin.seconds >= 0) {
      pinnedByStanza.set(idx, pin.seconds);
    }
  }

  const videoDuration =
    options.totalDurationSec && options.totalDurationSec > explicitStart + 10
      ? options.totalDurationSec
      : 0;

  // Reserve subtle instrumental intro ONLY when track is noticeably longer than natural singing length
  // and user hasn't pinned Stanza 1 or supplied a non-zero defaultStartSec.
  let autoIntroSec = 0;
  if (
    !pinnedByStanza.has(0) &&
    explicitStart === 0 &&
    videoDuration > estVocalTotal * 1.38 &&
    videoDuration - estVocalTotal >= 25
  ) {
    autoIntroSec = Math.min(12, Math.round((videoDuration - estVocalTotal) * 0.16));
  }

  const baseStart = pinnedByStanza.has(0)
    ? pinnedByStanza.get(0)!
    : explicitStart + autoIntroSec;

  const stanzaStarts = new Array<number>(stanzas.length);
  const stanzaEnds = new Array<number>(stanzas.length);

  interface Anchor {
    index: number;
    time: number;
  }

  const anchors: Anchor[] = [{ index: 0, time: baseStart }];
  const sortedPinnedIndices = [...pinnedByStanza.keys()]
    .filter((idx) => idx > 0)
    .sort((a, b) => a - b);

  for (const idx of sortedPinnedIndices) {
    const t = pinnedByStanza.get(idx)!;
    const prevTime = anchors[anchors.length - 1].time;
    if (t > prevTime) {
      anchors.push({ index: idx, time: t });
    }
  }

  // Learn empirical tempo ratio from user-calibrated segments when available
  let learnedTempoScale: number | null = null;
  if (anchors.length >= 2) {
    let actualAnchoredSec = 0;
    let estAnchoredSec = 0;
    for (let a = 0; a < anchors.length - 1; a += 1) {
      actualAnchoredSec += anchors[a + 1].time - anchors[a].time;
      for (let i = anchors[a].index; i < anchors[a + 1].index; i += 1) {
        estAnchoredSec += stanzaEstimates[i].estSec;
      }
    }
    if (estAnchoredSec > 0) {
      learnedTempoScale = Math.max(0.62, Math.min(1.58, actualAnchoredSec / estAnchoredSec));
    }
  }

  const lastAnchor = anchors[anchors.length - 1];
  let remainingEstSec = 0;
  for (let i = lastAnchor.index; i < stanzas.length; i += 1) {
    remainingEstSec += stanzaEstimates[i].estSec;
  }

  // Compute smart end boundary for remaining unpinned stanzas without stretching wildly over long outros/medleys
  let effectiveEnd: number;
  if (learnedTempoScale !== null) {
    const projectedEnd = lastAnchor.time + remainingEstSec * learnedTempoScale;
    effectiveEnd =
      videoDuration > lastAnchor.time + 10
        ? Math.min(videoDuration, Math.max(lastAnchor.time + 8, projectedEnd))
        : projectedEnd;
  } else if (videoDuration > baseStart + 10) {
    const availableAfterStart = videoDuration - baseStart;
    if (availableAfterStart <= estVocalTotal * 1.38) {
      // Single-song recording closely matching estimated singing time
      effectiveEnd = videoDuration;
    } else {
      // Long live choir/medley video: advance at realistic choral cadence rather than stretching 2x–4x
      effectiveEnd = baseStart + Math.round(estVocalTotal * 1.22);
    }
  } else {
    effectiveEnd = baseStart + remainingEstSec;
  }

  anchors.push({
    index: stanzas.length,
    time: Math.max(effectiveEnd, lastAnchor.time + Math.max(6, remainingEstSec * 0.5)),
  });

  for (let a = 0; a < anchors.length - 1; a += 1) {
    const startIdx = anchors[a].index;
    const endIdx = anchors[a + 1].index;
    const spanStart = anchors[a].time;
    const spanEnd = anchors[a + 1].time;
    const spanSec = Math.max(1, spanEnd - spanStart);

    let segmentEst = 0;
    for (let i = startIdx; i < endIdx; i += 1) {
      segmentEst += stanzaEstimates[i].estSec;
    }
    if (segmentEst <= 0) segmentEst = 1;

    let cursor = spanStart;
    for (let i = startIdx; i < endIdx; i += 1) {
      const dur = (stanzaEstimates[i].estSec / segmentEst) * spanSec;
      stanzaStarts[i] = Math.max(0, cursor + shift);
      cursor += dur;
      stanzaEnds[i] = Math.max(stanzaStarts[i] + 0.5, cursor + shift);
    }
  }

  return stanzas.map((stanza, sIdx) => {
    const sStart = stanzaStarts[sIdx];
    const sEnd = stanzaEnds[sIdx];
    const sDur = Math.max(1, sEnd - sStart);
    const lineWeights = stanzaEstimates[sIdx].lineInfos.map((li) => li.seconds);
    const totalLineWeight = lineWeights.reduce((acc, w) => acc + w, 0) || 1;

    let lineCursor = sStart;
    const lines: TimelineLineSlot[] = stanza.lines.map((_, lIdx) => {
      const lDur = (lineWeights[lIdx] / totalLineWeight) * sDur;
      const startSec = lineCursor;
      lineCursor += lDur;
      return {
        lineIndex: lIdx,
        startSec,
        endSec: lineCursor,
      };
    });

    return {
      stanzaIndex: sIdx,
      stanzaId: stanza.id,
      startSec: sStart,
      endSec: sEnd,
      lines,
    };
  });
}

export function resolveSyncedPosition(
  timeline: TimelineStanzaSlot[],
  currentTimeSec: number
): SyncedPosition {
  if (timeline.length === 0) {
    return { stanzaIndex: 0, lineIndex: 0, stanzaProgress: 0 };
  }

  const t = Math.max(0, currentTimeSec);

  if (t <= timeline[0].startSec) {
    return { stanzaIndex: 0, lineIndex: 0, stanzaProgress: 0 };
  }

  let matchedStanza = timeline[timeline.length - 1];
  for (const slot of timeline) {
    if (t >= slot.startSec && t < slot.endSec) {
      matchedStanza = slot;
      break;
    }
  }

  const sDur = Math.max(0.5, matchedStanza.endSec - matchedStanza.startSec);
  const stanzaProgress = Math.max(0, Math.min(1, (t - matchedStanza.startSec) / sDur));

  let matchedLineIdx = Math.max(0, matchedStanza.lines.length - 1);
  if (t <= matchedStanza.startSec) {
    matchedLineIdx = 0;
  } else {
    for (const line of matchedStanza.lines) {
      if (t >= line.startSec && t < line.endSec) {
        matchedLineIdx = line.lineIndex;
        break;
      }
    }
  }

  return {
    stanzaIndex: matchedStanza.stanzaIndex,
    lineIndex: matchedLineIdx,
    stanzaProgress,
  };
}

function getBigrams(text: string): Set<string> {
  const clean = text.replace(/\s+/g, '');
  const set = new Set<string>();
  for (let i = 0; i < clean.length - 1; i += 1) {
    set.add(clean.slice(i, i + 2));
  }
  return set;
}

export interface TranscriptMatchResult {
  stanzaIndex: number;
  lineIndex: number;
  confidence: number;
  matchedText: string;
}

export function mergeRollingTranscript(chunks: string[], maxChars = 140): string {
  const combined = chunks
    .map((c) => c.trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (combined.length <= maxChars) return combined;
  return combined.slice(combined.length - maxChars).trim();
}

export function shouldAcceptTranscriptJump(
  currentStanzaIdx: number,
  match: TranscriptMatchResult | null
): boolean {
  if (!match) return false;
  // Forward or same-stanza advances need standard confidence; backward jumps require strong certainty
  if (match.stanzaIndex >= currentStanzaIdx) {
    return match.confidence >= 0.34;
  }
  return match.confidence >= 0.58;
}

export function findBestStanzaByTranscript(
  mezmur: Mezmur,
  rawTranscript: string,
  currentStanzaIndex = 0
): TranscriptMatchResult | null {
  const normTranscript = normalizeEthiopic(rawTranscript)
    .replace(/[()\/፪፫፬፭፮፯፰፱።፣፤፥፦]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (normTranscript.length < 2) return null;

  const spokenWords = normTranscript.split(' ').filter((w) => w.length >= 2);
  const spokenNoSpace = normTranscript.replace(/\s+/g, '');
  const spokenBigrams = getBigrams(normTranscript);

  let best: TranscriptMatchResult | null = null;
  let bestScore = 0;

  mezmur.stanzas.forEach((stanza, sIdx) => {
    stanza.lines.forEach((line, lIdx) => {
      const candidateRaw = `${line.text} ${line.response ?? ''}`;
      const normCand = normalizeEthiopic(candidateRaw)
        .replace(/[()\/፪፫፬፭፮፯፰፱።፣፤፥፦]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (!normCand) return;

      let score = 0;

      // Exact substring match (strong signal)
      const candNoSpace = normCand.replace(/\s+/g, '');
      if (candNoSpace.includes(spokenNoSpace) && spokenNoSpace.length >= 4) {
        score += 0.85;
      } else if (spokenNoSpace.includes(candNoSpace) && candNoSpace.length >= 4) {
        score += 0.85;
      }

      // Word overlap
      const candWords = normCand.split(' ').filter((w) => w.length >= 2);
      if (spokenWords.length > 0 && candWords.length > 0) {
        let hits = 0;
        for (const sw of spokenWords) {
          if (candWords.some((cw) => cw.includes(sw) || sw.includes(cw))) {
            hits += 1;
          }
        }
        score += (hits / Math.max(spokenWords.length, 1)) * 0.65;
      }

      // Character bigram Dice similarity
      const candBigrams = getBigrams(normCand);
      if (spokenBigrams.size > 0 && candBigrams.size > 0) {
        let overlap = 0;
        for (const bg of spokenBigrams) {
          if (candBigrams.has(bg)) overlap += 1;
        }
        const dice = (2 * overlap) / (spokenBigrams.size + candBigrams.size);
        score += dice * 0.5;
      }

      // Slight proximity bias toward current or immediate next stanza when tied
      if (sIdx === currentStanzaIndex || sIdx === currentStanzaIndex + 1) {
        score += 0.06;
      }

      if (score > bestScore) {
        bestScore = score;
        best = {
          stanzaIndex: sIdx,
          lineIndex: lIdx,
          confidence: Math.min(1, Number(score.toFixed(2))),
          matchedText: line.text,
        };
      }
    });
  });

  if (!best || bestScore < 0.28) {
    return null;
  }
  return best;
}

export function computeAudioLevelDb(samples: Float32Array): {
  rms: number;
  normalized: number;
  isSinging: boolean;
} {
  if (samples.length === 0) {
    return { rms: 0, normalized: 0, isSinging: false };
  }
  let sumSq = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const v = samples[i];
    sumSq += v * v;
  }
  const rms = Math.sqrt(sumSq / samples.length);
  const normalized = Math.min(1, Math.max(0, rms * 6.5));
  return {
    rms,
    normalized,
    isSinging: rms >= 0.018,
  };
}
