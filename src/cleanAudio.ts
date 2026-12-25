/**
 * Cleans up a voice recording entirely in the browser: removes low rumble, reduces steady
 * background noise, trims the silence before and after the word, evens out the volume and
 * stores the result as a compact mono WAV.
 */

/** Speech needs little bandwidth; 24 kHz keeps recordings small and still clear. */
export const SAMPLE_RATE = 24_000;

const WINDOW_MS = 10;
/** Quieter gaps than this inside a word (stops, pauses) do not split it. */
const MAX_GAP_MS = 200;
/** Shorter bursts than this are clicks, e.g. the mouse button that started the recording. */
const MIN_BURST_MS = 60;
const PAD_BEFORE_MS = 60;
const PAD_AFTER_MS = 120;

const FFT_SIZE = 512;
const HOP = FFT_SIZE / 4;
/** How strongly the noise estimate is subtracted, and the most any frequency is turned down. */
const OVER_SUBTRACTION = 2;
const MIN_GAIN = 0.18;
/** Frequencies kept at least this much are treated as clearly part of the voice. */
const STRONG_GAIN = 0.8;
const MIN_NOISE_FRAMES = 8;

const TARGET_PEAK = 0.89;
const MAX_NORMALIZE_GAIN = 8;

function rms(samples: Float32Array, from: number, to: number): number {
  let sum = 0;
  for (let i = from; i < to; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / Math.max(1, to - from));
}

function percentile(sorted: number[], fraction: number): number {
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))];
}

export interface SpeechBounds {
  /** First and one-past-last sample of the spoken part, before padding. */
  start: number;
  end: number;
  /** Loudness below which a stretch of audio counts as background. */
  threshold: number;
}

/**
 * Locates the spoken part of a recording. Returns undefined when there is nothing but
 * silence, in which case the recording should be left alone.
 */
export function findSpeech(samples: Float32Array, sampleRate: number): SpeechBounds | undefined {
  const windowSize = Math.round((sampleRate * WINDOW_MS) / 1000);
  const levels: number[] = [];
  for (let i = 0; i + windowSize <= samples.length; i += windowSize) levels.push(rms(samples, i, i + windowSize));
  if (levels.length === 0) return undefined;

  const sorted = [...levels].sort((a, b) => a - b);
  const loud = percentile(sorted, 0.95);
  if (loud < 0.002) return undefined;
  const floor = percentile(sorted, 0.1);
  // Well above the background, but never so high that soft syllables are cut off.
  const threshold = Math.min(Math.max(floor * 3, loud * 0.05), loud * 0.2);

  // Group loud windows into bursts, bridging short gaps.
  const maxGap = MAX_GAP_MS / WINDOW_MS;
  const bursts: { first: number; last: number }[] = [];
  levels.forEach((level, i) => {
    if (level < threshold) return;
    const current = bursts[bursts.length - 1];
    if (current && i - current.last <= maxGap) current.last = i;
    else bursts.push({ first: i, last: i });
  });
  if (bursts.length === 0) return undefined;

  const minWindows = MIN_BURST_MS / WINDOW_MS;
  const spoken = bursts.filter((b) => b.last - b.first + 1 >= minWindows);
  const kept = spoken.length ? spoken : bursts;
  return {
    start: kept[0].first * windowSize,
    end: Math.min(samples.length, (kept[kept.length - 1].last + 1) * windowSize),
    threshold,
  };
}

/** In-place radix-2 FFT. Pass `inverse` to transform back (the result is scaled by 1/n). */
export function fft(re: Float64Array, im: Float64Array, inverse = false): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / size;
    const stepRe = Math.cos(angle);
    const stepIm = Math.sin(angle);
    for (let start = 0; start < n; start += size) {
      let wRe = 1;
      let wIm = 0;
      for (let k = 0; k < size / 2; k++) {
        const a = start + k;
        const b = a + size / 2;
        const tRe = re[b] * wRe - im[b] * wIm;
        const tIm = re[b] * wIm + im[b] * wRe;
        re[b] = re[a] - tRe;
        im[b] = im[a] - tIm;
        re[a] += tRe;
        im[a] += tIm;
        const nextRe = wRe * stepRe - wIm * stepIm;
        wIm = wRe * stepIm + wIm * stepRe;
        wRe = nextRe;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
}

/**
 * Spectral noise reduction. The stretches quieter than `threshold` are taken as a sample
 * of the room's background noise; that noise is then subtracted from every moment of the
 * recording, frequency by frequency. Returns the input unchanged when there is too little
 * background on its own to learn from.
 */
export function reduceNoise(samples: Float32Array, threshold: number): Float32Array {
  const frameCount = Math.floor((samples.length - FFT_SIZE) / HOP) + 1;
  if (frameCount < MIN_NOISE_FRAMES) return samples;

  const window = new Float64Array(FFT_SIZE);
  for (let i = 0; i < FFT_SIZE; i++) window[i] = Math.sin((Math.PI * (i + 0.5)) / FFT_SIZE);
  const bins = FFT_SIZE / 2 + 1;

  // Learn the noise profile from the quiet frames.
  const noise = new Float64Array(bins);
  let noiseFrames = 0;
  const re = new Float64Array(FFT_SIZE);
  const im = new Float64Array(FFT_SIZE);
  const load = (frame: number) => {
    const offset = frame * HOP;
    for (let i = 0; i < FFT_SIZE; i++) {
      re[i] = samples[offset + i] * window[i];
      im[i] = 0;
    }
    fft(re, im);
  };
  for (let frame = 0; frame < frameCount; frame++) {
    if (rms(samples, frame * HOP, frame * HOP + FFT_SIZE) >= threshold) continue;
    load(frame);
    for (let k = 0; k < bins; k++) noise[k] += Math.hypot(re[k], im[k]);
    noiseFrames++;
  }
  if (noiseFrames < MIN_NOISE_FRAMES) return samples;
  for (let k = 0; k < bins; k++) noise[k] /= noiseFrames;

  const out = new Float32Array(samples.length);
  const weight = new Float32Array(samples.length);
  const gain = new Float64Array(bins);
  const previous = new Float64Array(bins).fill(MIN_GAIN);
  for (let frame = 0; frame < frameCount; frame++) {
    load(frame);
    for (let k = 0; k < bins; k++) {
      const magnitude = Math.hypot(re[k], im[k]);
      const raw = magnitude > 0 ? 1 - (OVER_SUBTRACTION * noise[k]) / magnitude : 0;
      // Let the gain fall gradually after a sound, so word endings are not chopped off.
      gain[k] = Math.max(MIN_GAIN, raw, previous[k] * 0.7);
    }
    previous.set(gain);
    for (let k = 0; k < bins; k++) {
      // Averaging neighbouring frequencies avoids the chirpy artefacts of isolated bins.
      // Clear peaks are exempt: they are the voice, and averaging would dull them.
      const average = (gain[Math.max(0, k - 1)] + gain[k] + gain[Math.min(bins - 1, k + 1)]) / 3;
      const smooth = gain[k] > STRONG_GAIN ? Math.max(gain[k], average) : average;
      re[k] *= smooth;
      im[k] *= smooth;
      if (k > 0 && k < bins - 1) {
        re[FFT_SIZE - k] *= smooth;
        im[FFT_SIZE - k] *= smooth;
      }
    }
    fft(re, im, true);
    const offset = frame * HOP;
    for (let i = 0; i < FFT_SIZE; i++) {
      out[offset + i] += re[i] * window[i];
      weight[offset + i] += window[i] * window[i];
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = weight[i] > 0.01 ? out[i] / weight[i] : samples[i];
  return out;
}

/** Cuts to the spoken part with a little breathing room, fades the edges and sets the volume. */
export function trimAndLevel(samples: Float32Array, bounds: SpeechBounds, sampleRate: number): Float32Array {
  const ms = (value: number) => Math.round((sampleRate * value) / 1000);
  const start = Math.max(0, bounds.start - ms(PAD_BEFORE_MS));
  const end = Math.min(samples.length, bounds.end + ms(PAD_AFTER_MS));
  const out = samples.slice(start, end);

  let peak = 0;
  for (const sample of out) peak = Math.max(peak, Math.abs(sample));
  const gain = peak > 0 ? Math.min(MAX_NORMALIZE_GAIN, TARGET_PEAK / peak) : 1;
  const fadeIn = Math.min(ms(8), out.length);
  const fadeOut = Math.min(ms(40), out.length);
  for (let i = 0; i < out.length; i++) {
    let level = gain;
    if (i < fadeIn) level *= i / fadeIn;
    if (i >= out.length - fadeOut) level *= (out.length - 1 - i) / fadeOut;
    out[i] *= level;
  }
  return out;
}

/** The whole clean-up, on raw mono samples. Returns undefined for a silent recording. */
export function cleanSamples(samples: Float32Array, sampleRate: number): Float32Array | undefined {
  const bounds = findSpeech(samples, sampleRate);
  if (!bounds) return undefined;
  return trimAndLevel(reduceNoise(samples, bounds.threshold), bounds, sampleRate);
}

export function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  text(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, Math.round(clamped * 0x7fff), true);
  }
  return new Blob([view.buffer], { type: "audio/wav" });
}

/** Decodes any audio the browser can play into mono samples, with low rumble filtered out. */
/** Decodes any audio the browser can read into mono samples at SAMPLE_RATE. */
export async function decodeMono(blob: Blob): Promise<Float32Array> {
  // Decoding through a context at the target rate also resamples.
  const decoder = new OfflineAudioContext(1, 1, SAMPLE_RATE);
  const decoded = await decoder.decodeAudioData(await blob.arrayBuffer());
  const context = new OfflineAudioContext(1, decoded.length, SAMPLE_RATE);
  const source = context.createBufferSource();
  source.buffer = decoded;
  const highPass = context.createBiquadFilter();
  highPass.type = "highpass";
  highPass.frequency.value = 85;
  source.connect(highPass).connect(context.destination);
  source.start();
  const rendered = await context.startRendering();
  return rendered.getChannelData(0);
}

/**
 * Cleans a recording or an uploaded audio file. If the audio cannot be decoded or holds
 * no sound, the original is returned untouched.
 */
export async function cleanRecording(blob: Blob): Promise<Blob> {
  try {
    const cleaned = cleanSamples(await decodeMono(blob), SAMPLE_RATE);
    return cleaned ? encodeWav(cleaned, SAMPLE_RATE) : blob;
  } catch (error) {
    console.warn("Could not clean up the recording; keeping the original.", error);
    return blob;
  }
}
