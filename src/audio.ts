import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SAMPLE_RATE, cleanRecording, encodeWav } from "./cleanAudio";
import { getAudio } from "./db";
import type { Language, Word } from "./types";

// ---------------------------------------------------------------------------
// Playback of recordings

const urlCache = new Map<string, string>();

/**
 * One shared element plays every clip. iOS only lets an audio element start
 * outside a tap once that same element has been started by a tap, so a fresh
 * element per clip would stay silent whenever playback follows a storage read
 * or starts by itself in an exercise.
 */
let player: HTMLAudioElement | undefined;
let finishCurrent: (() => void) | undefined;
/** Counts play and stop requests, so a clip that loads late does not override a newer one. */
let playbackRequest = 0;

/** The iOS audio session; absent in other browsers. */
interface AudioSession {
  type: "auto" | "playback" | "play-and-record";
}

function setAudioSession(type: AudioSession["type"]): void {
  const session = (navigator as Navigator & { audioSession?: AudioSession }).audioSession;
  if (!session) return;
  try {
    session.type = type;
  } catch {
    // Older iOS versions reject some session types; playback still works without it.
  }
}

const UNLOCK_EVENTS = ["touchend", "click", "keydown"] as const;
let unlocked = false;

function markUnlocked(): void {
  if (unlocked) return;
  unlocked = true;
  for (const type of UNLOCK_EVENTS) document.removeEventListener(type, unlockAudio, true);
}

/** Starts the shared player (and Web Audio) from a tap or key press, until one succeeds. */
function unlockAudio(): void {
  void audioContext?.resume();
  // A clip that is already playing proves the player works; do not cut it off.
  if (unlocked || finishCurrent) return;
  setAudioSession("playback");
  player ??= new Audio();
  const silence = URL.createObjectURL(encodeWav(new Float32Array(SAMPLE_RATE / 20), SAMPLE_RATE));
  player.src = silence;
  player
    .play()
    .then(markUnlocked, () => {})
    .finally(() => URL.revokeObjectURL(silence));
}

if (typeof document !== "undefined") {
  for (const type of UNLOCK_EVENTS) document.addEventListener(type, unlockAudio, true);
}

export function forgetAudioUrl(id: string): void {
  const url = urlCache.get(id);
  if (url) URL.revokeObjectURL(url);
  urlCache.delete(id);
}

export function stopPlayback(): void {
  playbackRequest++;
  player?.pause();
  finishCurrent?.();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

function playUrl(url: string): Promise<void> {
  stopPlayback();
  const audio = (player ??= new Audio());
  return new Promise((resolve) => {
    const finish = () => {
      if (finishCurrent !== finish) return;
      finishCurrent = undefined;
      resolve();
    };
    finishCurrent = finish;
    audio.onended = finish;
    audio.onerror = finish;
    // The pause event of the clip this one replaced arrives late; by then this clip is running.
    audio.onpause = () => {
      if (audio.paused) finish();
    };
    audio.src = url;
    audio.play().then(markUnlocked, finish);
  });
}

export function playBlob(blob: Blob): Promise<void> {
  const url = URL.createObjectURL(blob);
  return playUrl(url).finally(() => URL.revokeObjectURL(url));
}

export async function playAudioId(id: string): Promise<boolean> {
  let url = urlCache.get(id);
  if (!url) {
    stopPlayback();
    const request = playbackRequest;
    const blob = await getAudio(id);
    if (!blob) return false;
    url = urlCache.get(id) ?? URL.createObjectURL(blob);
    urlCache.set(id, url);
    if (request !== playbackRequest) return true;
  }
  await playUrl(url);
  return true;
}

// ---------------------------------------------------------------------------
// Text-to-speech fallback

let voices: SpeechSynthesisVoice[] = [];
const voiceListeners = new Set<() => void>();

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  const refresh = () => {
    voices = window.speechSynthesis.getVoices();
    voiceListeners.forEach((l) => l());
  };
  refresh();
  window.speechSynthesis.addEventListener("voiceschanged", refresh);
}

function findVoice(ttsLang: string): SpeechSynthesisVoice | undefined {
  const wanted = ttsLang.toLowerCase().replace("_", "-");
  const tag = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");
  return (
    voices.find((v) => tag(v) === wanted) ??
    // Chinese varieties are not interchangeable: only match on the full tag for "zh".
    (wanted.startsWith("zh") ? undefined : voices.find((v) => tag(v).split("-")[0] === wanted.split("-")[0]))
  );
}

export function ttsAvailable(lang: Language): boolean {
  return !!lang.ttsLang && !!findVoice(lang.ttsLang);
}

/** Re-renders when the browser finishes loading its voice list. */
export function useVoicesVersion(): number {
  return useSyncExternalStore(
    (listener) => {
      voiceListeners.add(listener);
      return () => voiceListeners.delete(listener);
    },
    () => voices.length,
  );
}

function speak(text: string, ttsLang: string): Promise<void> {
  stopPlayback();
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = findVoice(ttsLang);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? ttsLang;
    utterance.rate = 0.9;
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

// ---------------------------------------------------------------------------
// Words

/** Whether a word can be played: it has a recording, or TTS can stand in for one. */
export function canPlay(word: Word, targetLang: Language, ttsFallback: boolean): boolean {
  return !!word.audioId || (ttsFallback && ttsAvailable(targetLang));
}

export async function playWord(word: Word, targetLang: Language, ttsFallback: boolean): Promise<boolean> {
  if (word.audioId && (await playAudioId(word.audioId))) return true;
  if (ttsFallback && targetLang.ttsLang && ttsAvailable(targetLang)) {
    await speak(word.target, targetLang.ttsLang);
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Recording

export type RecorderStatus = "idle" | "recording" | "denied" | "unsupported";

export function useRecorder() {
  const supported = typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
  const [status, setStatus] = useState<RecorderStatus>(supported ? "idle" : "unsupported");
  const [elapsedMs, setElapsedMs] = useState(0);
  const recorderRef = useRef<MediaRecorder | undefined>(undefined);
  const timerRef = useRef<number | undefined>(undefined);

  const cleanup = useCallback(() => {
    window.clearInterval(timerRef.current);
    if (!recorderRef.current) return;
    recorderRef.current.stream.getTracks().forEach((t) => t.stop());
    recorderRef.current = undefined;
    // Without this, iOS keeps routing sound to the quiet earpiece after a recording.
    setAudioSession("playback");
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const start = useCallback(async () => {
    if (!supported || recorderRef.current) return;
    let stream: MediaStream;
    stopPlayback();
    setAudioSession("play-and-record");
    try {
      // Ask the browser for its own voice processing; cleanRecording does the rest.
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, noiseSuppression: true, autoGainControl: true },
      });
    } catch {
      setAudioSession("playback");
      setStatus("denied");
      return;
    }
    const recorder = new MediaRecorder(stream);
    recorderRef.current = recorder;
    const startedAt = Date.now();
    setElapsedMs(0);
    timerRef.current = window.setInterval(() => setElapsedMs(Date.now() - startedAt), 100);
    recorder.start();
    setStatus("recording");
  }, [supported]);

  /** Ends the recording and returns it with silence trimmed and noise reduced. */
  const stop = useCallback(async (): Promise<Blob | undefined> => {
    const recorder = recorderRef.current;
    if (!recorder) return undefined;
    const raw = await new Promise<Blob | undefined>((resolve) => {
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        const type = recorder.mimeType || chunks[0]?.type || "audio/webm";
        cleanup();
        setStatus("idle");
        resolve(chunks.length ? new Blob(chunks, { type }) : undefined);
      };
      recorder.stop();
    });
    return raw && cleanRecording(raw);
  }, [cleanup]);

  return { status, elapsedMs, start, stop };
}

// ---------------------------------------------------------------------------
// Sound effects

let audioContext: AudioContext | undefined;

function tone(frequency: number, startAt: number, duration: number, type: OscillatorType = "sine"): void {
  audioContext ??= new AudioContext();
  const ctx = audioContext;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  const t0 = ctx.currentTime + startAt;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export function playEffect(effect: "correct" | "wrong" | "complete"): void {
  try {
    if (effect === "correct") {
      tone(660, 0, 0.12);
      tone(880, 0.1, 0.18);
    } else if (effect === "wrong") {
      tone(220, 0, 0.25, "triangle");
    } else {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.22));
    }
  } catch {
    // Sound effects are decorative; ignore browsers that block or lack Web Audio.
  }
}
