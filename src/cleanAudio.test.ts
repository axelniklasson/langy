import { describe, expect, it } from "vitest";
import { cleanSamples, encodeWav, fft, findSpeech, reduceNoise } from "./cleanAudio";

const RATE = 24_000;

/** Deterministic white noise, so the tests do not flake. */
function noiseSource(seed = 1) {
  let state = seed;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 2_147_483_648 - 1;
  };
}

/** Half a second of room noise, half a second of a "word" (a tone) in noise, then noise again. */
function recording(noiseLevel = 0.01): Float32Array {
  const noise = noiseSource();
  const samples = new Float32Array(RATE * 1.5);
  for (let i = 0; i < samples.length; i++) {
    const speaking = i >= RATE * 0.5 && i < RATE;
    samples[i] = noiseLevel * noise() + (speaking ? 0.3 * Math.sin((2 * Math.PI * 440 * i) / RATE) : 0);
  }
  return samples;
}

function level(samples: Float32Array, fromSeconds: number, toSeconds: number): number {
  let sum = 0;
  const from = Math.round(fromSeconds * RATE);
  const to = Math.round(toSeconds * RATE);
  for (let i = from; i < to; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / (to - from));
}

describe("findSpeech", () => {
  it("finds the spoken part between stretches of background noise", () => {
    const bounds = findSpeech(recording(), RATE)!;
    expect(bounds.start / RATE).toBeCloseTo(0.5, 1);
    expect(bounds.end / RATE).toBeCloseTo(1.0, 1);
  });

  it("ignores a click at the very start, such as the record button", () => {
    const samples = recording();
    for (let i = RATE * 0.05; i < RATE * 0.055; i++) samples[i] = 0.6;
    expect(findSpeech(samples, RATE)!.start / RATE).toBeCloseTo(0.5, 1);
  });

  it("keeps a word together across a short pause", () => {
    const samples = recording();
    for (let i = RATE * 0.7; i < RATE * 0.8; i++) samples[i] = 0;
    const bounds = findSpeech(samples, RATE)!;
    expect(bounds.start / RATE).toBeCloseTo(0.5, 1);
    expect(bounds.end / RATE).toBeCloseTo(1.0, 1);
  });

  it("reports nothing for a silent recording", () => {
    expect(findSpeech(new Float32Array(RATE), RATE)).toBeUndefined();
  });

  it("does not cut into a recording that has no silence around it", () => {
    const samples = new Float32Array(RATE / 2);
    for (let i = 0; i < samples.length; i++) samples[i] = 0.3 * Math.sin((2 * Math.PI * 300 * i) / RATE);
    const bounds = findSpeech(samples, RATE)!;
    expect(bounds.start).toBe(0);
    expect(bounds.end).toBe(samples.length);
  });
});

describe("fft", () => {
  it("round-trips a signal", () => {
    const re = Float64Array.from({ length: 64 }, (_, i) => Math.sin(i / 3) + (i % 7) / 10);
    const original = [...re];
    const im = new Float64Array(64);
    fft(re, im);
    fft(re, im, true);
    re.forEach((value, i) => expect(value).toBeCloseTo(original[i], 9));
  });

  it("puts a pure tone in a single bin", () => {
    const re = Float64Array.from({ length: 64 }, (_, i) => Math.cos((2 * Math.PI * 5 * i) / 64));
    const im = new Float64Array(64);
    fft(re, im);
    expect(Math.hypot(re[5], im[5])).toBeCloseTo(32, 6);
    expect(Math.hypot(re[9], im[9])).toBeCloseTo(0, 6);
  });
});

describe("reduceNoise", () => {
  it("turns the background down by at least 10 dB and leaves the voice alone", () => {
    const noisy = recording(0.02);
    const bounds = findSpeech(noisy, RATE)!;
    const clean = reduceNoise(noisy, bounds.threshold);

    const backgroundChange = level(clean, 0.1, 0.4) / level(noisy, 0.1, 0.4);
    expect(20 * Math.log10(backgroundChange)).toBeLessThan(-10);

    const voiceChange = level(clean, 0.6, 0.9) / level(noisy, 0.6, 0.9);
    expect(voiceChange).toBeGreaterThan(0.95);
    expect(voiceChange).toBeLessThan(1.02);
  });

  it("leaves a recording alone when there is no background on its own to learn from", () => {
    const samples = new Float32Array(RATE / 2).fill(0.2);
    expect(reduceNoise(samples, 0.01)).toBe(samples);
  });
});

describe("cleanSamples", () => {
  it("trims to the word plus a little padding and normalises the volume", () => {
    const clean = cleanSamples(recording(), RATE)!;
    expect(clean.length / RATE).toBeGreaterThan(0.5);
    expect(clean.length / RATE).toBeLessThan(0.75);
    const peak = clean.reduce((max, s) => Math.max(max, Math.abs(s)), 0);
    expect(peak).toBeGreaterThan(0.8);
    expect(peak).toBeLessThanOrEqual(0.9);
    expect(clean[0]).toBe(0);
    expect(Math.abs(clean[clean.length - 1])).toBeLessThan(0.001);
  });

  it("returns nothing for silence", () => {
    expect(cleanSamples(new Float32Array(RATE), RATE)).toBeUndefined();
  });
});

describe("encodeWav", () => {
  it("writes a 16-bit mono WAV", async () => {
    const blob = encodeWav(new Float32Array([0, 0.5, -1, 1]), RATE);
    const view = new DataView(await blob.arrayBuffer());
    expect(blob.type).toBe("audio/wav");
    expect(view.byteLength).toBe(44 + 8);
    expect(view.getUint32(24, true)).toBe(RATE);
    expect(view.getInt16(44 + 2, true)).toBe(Math.round(0.5 * 0x7fff));
    expect(view.getInt16(44 + 4, true)).toBe(-0x7fff);
  });
});
