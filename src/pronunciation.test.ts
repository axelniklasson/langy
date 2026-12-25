import { describe, expect, it } from "vitest";
import { SAMPLE_RATE } from "./cleanAudio";
import { align, compare, pitchContour } from "./pronunciation";

interface Shape {
  seconds: number;
  /** Pitch in Hz at the start and end; it glides between them. */
  pitch: [number, number];
  /** Centre of the spectral peak in Hz at the start and end, a stand-in for a vowel. */
  vowel: [number, number];
}

/** A voice-like sound: harmonics of a gliding pitch, shaped by a moving spectral peak. */
function voice({ seconds, pitch, vowel }: Shape): Float32Array {
  const out = new Float32Array(Math.round(seconds * SAMPLE_RATE));
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / out.length;
    const f0 = pitch[0] + (pitch[1] - pitch[0]) * t;
    const peak = vowel[0] + (vowel[1] - vowel[0]) * t;
    phase += (2 * Math.PI * f0) / SAMPLE_RATE;
    let sample = 0;
    for (let h = 1; h * f0 < 5000; h++) {
      sample += Math.exp(-(((h * f0 - peak) / 400) ** 2)) * Math.sin(h * phase);
    }
    const fade = Math.min(1, t * 20, (1 - t) * 20);
    out[i] = 0.3 * fade * sample;
  }
  return out;
}

const WORD: Shape = { seconds: 0.5, pitch: [180, 180], vowel: [700, 2200] };

describe("pitchContour", () => {
  it("follows a steady pitch as a flat line", () => {
    const voiced = pitchContour(voice(WORD)).filter((v): v is number => v !== null);
    expect(voiced.length).toBeGreaterThan(30);
    expect(Math.max(...voiced.map(Math.abs))).toBeLessThan(0.3);
  });

  it("follows a rising pitch across its range", () => {
    const voiced = pitchContour(voice({ ...WORD, pitch: [150, 300] })).filter((v): v is number => v !== null);
    const range = voiced[voiced.length - 1] - voiced[0];
    // 150 to 300 Hz is an octave; the first and last frames sit a little inside the glide.
    expect(range).toBeGreaterThan(9);
    expect(range).toBeLessThan(12.5);
  });

  it("finds no pitch in noise", () => {
    let seed = 1;
    const noise = Float32Array.from({ length: SAMPLE_RATE / 2 }, () => {
      seed = (seed * 16807) % 2147483647;
      return (seed / 2147483647 - 0.5) * 0.4;
    });
    const voiced = pitchContour(noise).filter((v) => v !== null);
    expect(voiced.length).toBeLessThan(5);
  });
});

describe("align", () => {
  it("matches a sequence to itself along the diagonal at no cost", () => {
    const frames = Array.from({ length: 20 }, (_, i) => Float64Array.of(i, i * 2));
    const { distance, path } = align(frames, frames);
    expect(distance).toBe(0);
    expect(path).toEqual(frames.map((_, i) => [i, i]));
  });

  it("absorbs a difference in speed", () => {
    const slow = Array.from({ length: 40 }, (_, i) => Float64Array.of(Math.floor(i / 2)));
    const fast = Array.from({ length: 20 }, (_, i) => Float64Array.of(i));
    expect(align(slow, fast).distance).toBe(0);
  });
});

describe("compare", () => {
  it("rates a clip against itself as a perfect match", () => {
    const result = compare(voice(WORD), voice(WORD));
    expect(result?.score).toBe(100);
    expect(result?.closeness).toBe("veryClose");
  });

  it("stays very close when the same word is said slower and in a deeper voice", () => {
    const result = compare(voice(WORD), voice({ ...WORD, seconds: 0.7, pitch: [120, 120] }));
    expect(result?.closeness).toBe("veryClose");
    expect(result?.tone).toBeGreaterThan(90);
  });

  it("marks down a different melody on the same sounds", () => {
    const rising = voice({ ...WORD, pitch: [150, 260] });
    const falling = voice({ ...WORD, pitch: [260, 150] });
    const result = compare(rising, falling);
    expect(result?.tone).toBeLessThan(20);
    expect(result!.score).toBeLessThan(compare(rising, rising)!.score - 30);
  });

  it("rates different sounds as far", () => {
    const other = voice({ seconds: 0.5, pitch: [180, 180], vowel: [2600, 500] });
    const result = compare(voice(WORD), other);
    expect(result?.sounds).toBeLessThan(30);
    expect(result?.closeness).not.toBe("veryClose");
  });

  it("draws both melodies on the reference's timeline", () => {
    const reference = voice(WORD);
    const result = compare(reference, voice({ ...WORD, seconds: 0.8 }));
    expect(result?.contour.attempt.length).toBe(result?.contour.reference.length);
  });

  it("declines to judge a clip that is too short", () => {
    expect(compare(voice(WORD), new Float32Array(200))).toBeUndefined();
  });
});
