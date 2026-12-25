import { SAMPLE_RATE, fft } from "./cleanAudio";

/**
 * Compares a learner's recording with a reference recording of the same word.
 *
 * This measures how alike two clips sound, not pronunciation as such: there is
 * no model of the language behind it. The sounds are compared as MFCCs aligned
 * with dynamic time warping, and the melody as pitch contours, each relative
 * to the speaker's own register so that a deep and a high voice can match.
 */

const FRAME = Math.round(SAMPLE_RATE * 0.025);
const HOP = Math.round(SAMPLE_RATE * 0.01);
const FFT_SIZE = 1024;
const MEL_BANDS = 26;
const CEPSTRA = 12;
const MEL_LOW_HZ = 100;
const MEL_HIGH_HZ = 6800;
const PRE_EMPHASIS = 0.97;
/** How much the change between frames counts next to the frames themselves. */
const DELTA_WEIGHT = 0.5;

const PITCH_WINDOW = Math.round(SAMPLE_RATE * 0.04);
const PITCH_MIN_HZ = 70;
const PITCH_MAX_HZ = 500;
/** Normalised autocorrelation a frame needs to count as voiced. */
const VOICING = 0.55;
/** Frames quieter than this fraction of the loudest frame are never voiced. */
const VOICING_LEVEL = 0.08;
const MIN_TONE_FRAMES = 8;

// Distances that map to a score of 100 and 0, calibrated on 18 synthetic Mandarin voices
// saying ten words. With these, the same word in another voice rates close or very close
// in about 85% of pairs and a different word rates far in about 73%; the right syllable
// with the wrong tone is only marked down about half the time.
const SOUNDS_BEST = 22;
const SOUNDS_WORST = 52;
const TONE_BEST = 0.6;
const TONE_WORST = 3;
/** Share of the overall score that comes from the melody, when it could be followed. */
const TONE_WEIGHT = 0.45;
const VERY_CLOSE = 70;
const CLOSE = 40;

export type Closeness = "far" | "close" | "veryClose";

export interface Comparison {
  /** Overall similarity, 0 to 100. */
  score: number;
  /** Similarity of the sounds (vowels and consonants), 0 to 100. */
  sounds: number;
  /** Similarity of the melody, 0 to 100; null when no pitch could be followed. */
  tone: number | null;
  closeness: Closeness;
  /**
   * Pitch over time in semitones, on the reference's timeline, shifted so both
   * sit in the same register. Null where there is no voiced sound.
   */
  contour: { reference: (number | null)[]; attempt: (number | null)[] };
}

// ---------------------------------------------------------------------------
// Sounds: mel-frequency cepstral coefficients

const hzToMel = (hz: number) => 2595 * Math.log10(1 + hz / 700);
const melToHz = (mel: number) => 700 * (10 ** (mel / 2595) - 1);

/** Triangular filters as [first bin, weights] pairs. */
const MEL_FILTERS: { from: number; weights: number[] }[] = (() => {
  const low = hzToMel(MEL_LOW_HZ);
  const high = hzToMel(MEL_HIGH_HZ);
  const centres = Array.from({ length: MEL_BANDS + 2 }, (_, i) =>
    (melToHz(low + ((high - low) * i) / (MEL_BANDS + 1)) * FFT_SIZE) / SAMPLE_RATE,
  );
  return Array.from({ length: MEL_BANDS }, (_, band) => {
    const [left, centre, right] = [centres[band], centres[band + 1], centres[band + 2]];
    const from = Math.ceil(left);
    const weights: number[] = [];
    for (let bin = from; bin < right; bin++) {
      weights.push(bin <= centre ? (bin - left) / (centre - left) : (right - bin) / (right - centre));
    }
    return { from, weights };
  });
})();

const HANN = Float64Array.from({ length: FRAME }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FRAME - 1)));

function frameCount(length: number): number {
  return Math.max(0, Math.floor((length - FRAME) / HOP) + 1);
}

/** One feature vector per 10 ms: 12 cepstra and their change over time, mean-normalised. */
export function soundFeatures(samples: Float32Array): Float64Array[] {
  const frames = frameCount(samples.length);
  const cepstra: Float64Array[] = [];
  const re = new Float64Array(FFT_SIZE);
  const im = new Float64Array(FFT_SIZE);
  const bands = new Float64Array(MEL_BANDS);

  for (let f = 0; f < frames; f++) {
    const start = f * HOP;
    re.fill(0);
    im.fill(0);
    for (let i = 0; i < FRAME; i++) {
      const previous = start + i > 0 ? samples[start + i - 1] : 0;
      re[i] = (samples[start + i] - PRE_EMPHASIS * previous) * HANN[i];
    }
    fft(re, im);
    for (let band = 0; band < MEL_BANDS; band++) {
      const { from, weights } = MEL_FILTERS[band];
      let energy = 0;
      for (let k = 0; k < weights.length; k++) {
        const bin = from + k;
        energy += weights[k] * (re[bin] * re[bin] + im[bin] * im[bin]);
      }
      bands[band] = Math.log(energy + 1e-10);
    }
    const c = new Float64Array(CEPSTRA);
    for (let n = 1; n <= CEPSTRA; n++) {
      let sum = 0;
      for (let band = 0; band < MEL_BANDS; band++) sum += bands[band] * Math.cos((Math.PI * n * (band + 0.5)) / MEL_BANDS);
      c[n - 1] = sum;
    }
    cepstra.push(c);
  }

  // Subtracting each clip's average removes most of the microphone and the voice's fixed colour.
  const mean = new Float64Array(CEPSTRA);
  for (const c of cepstra) for (let n = 0; n < CEPSTRA; n++) mean[n] += c[n] / Math.max(1, frames);
  for (const c of cepstra) for (let n = 0; n < CEPSTRA; n++) c[n] -= mean[n];

  return cepstra.map((c, f) => {
    const out = new Float64Array(CEPSTRA * 2);
    out.set(c);
    const before = cepstra[Math.max(0, f - 2)];
    const after = cepstra[Math.min(frames - 1, f + 2)];
    for (let n = 0; n < CEPSTRA; n++) out[CEPSTRA + n] = DELTA_WEIGHT * (after[n] - before[n]);
    return out;
  });
}

// ---------------------------------------------------------------------------
// Alignment: dynamic time warping

export interface Alignment {
  /** Average distance per step along the best path. */
  distance: number;
  /** Matched frame pairs [a, b], from start to end. */
  path: [number, number][];
}

function euclidean(a: Float64Array, b: Float64Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return Math.sqrt(sum);
}

/** Aligns two feature sequences, letting either stretch in time. */
export function align(a: Float64Array[], b: Float64Array[]): Alignment {
  const n = a.length;
  const m = b.length;
  const cost = new Float64Array(n * m).fill(Infinity);
  // 0 = diagonal, 1 = step in a only, 2 = step in b only.
  const from = new Uint8Array(n * m);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const d = euclidean(a[i], b[j]);
      if (i === 0 && j === 0) {
        cost[0] = 2 * d;
        continue;
      }
      // A diagonal step covers a frame of both clips, so it weighs double.
      const diagonal = i > 0 && j > 0 ? cost[(i - 1) * m + j - 1] + 2 * d : Infinity;
      const up = i > 0 ? cost[(i - 1) * m + j] + d : Infinity;
      const left = j > 0 ? cost[i * m + j - 1] + d : Infinity;
      const best = Math.min(diagonal, up, left);
      cost[i * m + j] = best;
      from[i * m + j] = best === diagonal ? 0 : best === up ? 1 : 2;
    }
  }

  const path: [number, number][] = [];
  for (let i = n - 1, j = m - 1; i >= 0 && j >= 0; ) {
    path.push([i, j]);
    if (i === 0 && j === 0) break;
    const step = from[i * m + j];
    if (step === 0) {
      i--;
      j--;
    } else if (step === 1) i--;
    else j--;
  }
  path.reverse();
  return { distance: cost[n * m - 1] / (n + m), path };
}

// ---------------------------------------------------------------------------
// Melody: pitch contours

function median(values: number[]): number {
  const sorted = [...values].sort((x, y) => x - y);
  return sorted[Math.floor(sorted.length / 2)];
}

/**
 * Pitch per 10 ms frame in semitones around the speaker's median pitch, null
 * where the sound is unvoiced. Frames line up with soundFeatures.
 */
export function pitchContour(samples: Float32Array): (number | null)[] {
  const frames = frameCount(samples.length);
  const minLag = Math.floor(SAMPLE_RATE / PITCH_MAX_HZ);
  const maxLag = Math.ceil(SAMPLE_RATE / PITCH_MIN_HZ);
  const hz: (number | null)[] = [];
  const levels: number[] = [];
  const correlation = new Float64Array(maxLag + 2);

  for (let f = 0; f < frames; f++) {
    // Centre the longer pitch window on the sound frame.
    const centre = f * HOP + FRAME / 2;
    const start = Math.max(0, Math.min(samples.length - PITCH_WINDOW - maxLag - 1, Math.round(centre - PITCH_WINDOW / 2)));
    if (start < 0 || samples.length < PITCH_WINDOW + maxLag + 1) {
      hz.push(null);
      levels.push(0);
      continue;
    }
    let energy = 0;
    for (let i = 0; i < PITCH_WINDOW; i++) energy += samples[start + i] ** 2;
    levels.push(Math.sqrt(energy / PITCH_WINDOW));

    let best = 0;
    for (let lag = minLag - 1; lag <= maxLag + 1; lag++) {
      let sum = 0;
      let shifted = 0;
      for (let i = 0; i < PITCH_WINDOW; i++) {
        sum += samples[start + i] * samples[start + i + lag];
        shifted += samples[start + i + lag] ** 2;
      }
      correlation[lag] = sum / (Math.sqrt(energy * shifted) + 1e-12);
      if (lag >= minLag && lag <= maxLag && correlation[lag] > best) best = correlation[lag];
    }
    if (best < VOICING) {
      hz.push(null);
      continue;
    }
    // The first strong peak, not the strongest: later peaks are the same pitch an octave down.
    let lag = minLag;
    for (; lag <= maxLag; lag++) {
      const c = correlation[lag];
      if (c >= 0.9 * best && c >= correlation[lag - 1] && c >= correlation[lag + 1]) break;
    }
    if (lag > maxLag) {
      hz.push(null);
      continue;
    }
    const [y0, y1, y2] = [correlation[lag - 1], correlation[lag], correlation[lag + 1]];
    const curvature = y0 - 2 * y1 + y2;
    const refined = lag + (curvature < 0 ? (0.5 * (y0 - y2)) / curvature : 0);
    hz.push(SAMPLE_RATE / refined);
  }

  const loudest = Math.max(...levels, 0);
  for (let f = 0; f < frames; f++) if (levels[f] < VOICING_LEVEL * loudest) hz[f] = null;

  const voiced = hz.filter((v): v is number => v !== null);
  if (voiced.length === 0) return hz.map(() => null);
  const centre = median(voiced);

  const semitones = hz.map((v) => {
    if (v === null) return null;
    // A single frame an octave away from the rest is a tracking slip, not a tone.
    let value = v;
    while (value > centre * 1.9) value /= 2;
    while (value < centre / 1.9) value *= 2;
    return 12 * Math.log2(value / centre);
  });

  // A short median filter removes isolated jumps without flattening real movement.
  return semitones.map((v, f) => {
    if (v === null) return null;
    const near: number[] = [];
    for (let k = f - 2; k <= f + 2; k++) {
      const other = semitones[k];
      if (other !== null && other !== undefined) near.push(other);
    }
    return near.length >= 3 ? median(near) : v;
  });
}

// ---------------------------------------------------------------------------
// Scoring

function toScore(distance: number, best: number, worst: number): number {
  return Math.round(100 * Math.max(0, Math.min(1, (worst - distance) / (worst - best))));
}

export interface RawComparison {
  soundDistance: number;
  /** Average pitch difference in semitones after removing the register; null when untrackable. */
  toneDistance: number | null;
  contour: Comparison["contour"];
}

/** Everything the comparison needs to know about one clip. */
export interface ClipAnalysis {
  sounds: Float64Array[];
  pitch: (number | null)[];
}

export function analyse(samples: Float32Array): ClipAnalysis {
  return { sounds: soundFeatures(samples), pitch: pitchContour(samples) };
}

/** The underlying distances, before they are turned into scores. */
export function measure(reference: ClipAnalysis, attempt: ClipAnalysis): RawComparison | undefined {
  const refSounds = reference.sounds;
  const attSounds = attempt.sounds;
  if (refSounds.length < 5 || attSounds.length < 5) return undefined;
  const { distance, path } = align(refSounds, attSounds);

  const refPitch = reference.pitch;
  const attPitch = attempt.pitch;

  // The attempt's pitch, moved onto the reference's timeline.
  const sums = new Float64Array(refSounds.length);
  const counts = new Uint16Array(refSounds.length);
  for (const [i, j] of path) {
    const value = attPitch[j];
    if (value !== null) {
      sums[i] += value;
      counts[i]++;
    }
  }
  const warped = Array.from(sums, (sum, i) => (counts[i] ? sum / counts[i] : null));

  const differences: number[] = [];
  for (let i = 0; i < refPitch.length; i++) {
    const a = refPitch[i];
    const b = warped[i];
    if (a !== null && b !== null) differences.push(b - a);
  }
  let toneDistance: number | null = null;
  let offset = 0;
  if (differences.length >= MIN_TONE_FRAMES) {
    // Whatever constant difference is left is register, not melody.
    offset = differences.reduce((sum, d) => sum + d, 0) / differences.length;
    toneDistance = differences.reduce((sum, d) => sum + Math.abs(d - offset), 0) / differences.length;
  }

  return {
    soundDistance: distance,
    toneDistance,
    contour: { reference: refPitch, attempt: warped.map((v) => (v === null ? null : v - offset)) },
  };
}

/** Turns measured distances into scores and a rating. */
export function grade(raw: RawComparison): Comparison {
  const sounds = toScore(raw.soundDistance, SOUNDS_BEST, SOUNDS_WORST);
  const tone = raw.toneDistance === null ? null : toScore(raw.toneDistance, TONE_BEST, TONE_WORST);
  const score = tone === null ? sounds : Math.round((1 - TONE_WEIGHT) * sounds + TONE_WEIGHT * tone);
  return {
    score,
    sounds,
    tone,
    closeness: score >= VERY_CLOSE ? "veryClose" : score >= CLOSE ? "close" : "far",
    contour: raw.contour,
  };
}

/** Compares two cleaned clips at SAMPLE_RATE. Undefined when either is too short to judge. */
export function compare(reference: Float32Array, attempt: Float32Array): Comparison | undefined {
  const raw = measure(analyse(reference), analyse(attempt));
  return raw && grade(raw);
}
