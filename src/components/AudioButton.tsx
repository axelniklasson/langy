import { useCallback, useEffect, useRef, useState } from "react";
import { canPlay, playWord, useVoicesVersion } from "../audio";
import { useStore } from "../store";
import type { Word } from "../types";
import { Icon } from "./Icon";

interface AudioButtonProps {
  word: Word;
  size?: "small" | "medium" | "large";
  /** Play once as soon as the button appears. */
  autoPlay?: boolean;
  label?: string;
  /** Render nothing when the word cannot be played, instead of a disabled button. */
  hideIfSilent?: boolean;
}

/** Plays a word's recording, or text-to-speech when the language has a voice. */
export function AudioButton({ word, size = "medium", autoPlay = false, label, hideIfSilent }: AudioButtonProps) {
  const { targetLang, state, t } = useStore();
  useVoicesVersion();
  const [playing, setPlaying] = useState(false);
  const mounted = useRef(true);
  const playable = canPlay(word, targetLang, state.settings.ttsFallback);

  const play = useCallback(async () => {
    setPlaying(true);
    await playWord(word, targetLang, state.settings.ttsFallback);
    if (mounted.current) setPlaying(false);
  }, [word, targetLang, state.settings.ttsFallback]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    // Keyed on the word alone: replaying whenever `play` changes identity would stutter.
    if (autoPlay && playable && !state.settings.silentMode) void play();
  }, [word.id, autoPlay]);

  if (hideIfSilent && !playable) return null;

  const iconSize = size === "large" ? 40 : size === "small" ? 15 : 18;
  return (
    <button
      type="button"
      className={`audio-button audio-${size}${playing ? " is-playing" : ""}`}
      onClick={(e) => {
        e.stopPropagation();
        void play();
      }}
      disabled={!playable}
      aria-label={label ?? (playable ? t.audio.play(word.target) : t.audio.none)}
      title={playable ? (word.audioId ? t.audio.recording : t.audio.tts) : t.audio.none}
    >
      <Icon name={playable ? "speaker" : "speakerOff"} size={iconSize} />
    </button>
  );
}
