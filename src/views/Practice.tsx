import { canPlay, useVoicesVersion } from "../audio";
import { MODES, unavailableReason } from "../session";
import { useStore } from "../store";
import type { ExerciseMode, Word } from "../types";

export function Practice({ onStart }: { onStart: (mode: ExerciseMode) => void }) {
  const { words, targetLang, state } = useStore();
  useVoicesVersion();
  const playable = (word: Word) => canPlay(word, targetLang, state.settings.ttsFallback);
  const recorded = words.filter((w) => w.audioId).length;

  return (
    <div className="view">
      <header className="view-header">
        <div>
          <h1>Practice</h1>
          <p className="muted">
            Pick an exercise. Every one draws from your {targetLang.name} glossary and earns XP towards today's goal.
          </p>
        </div>
      </header>

      <div className="modes">
        {MODES.map((info) => {
          const reason = unavailableReason(info, words, playable);
          return (
            <button key={info.mode} className="mode" disabled={!!reason} onClick={() => onStart(info.mode)}>
              <span className="mode-emoji">{info.emoji}</span>
              <span className="mode-title">{info.title}</span>
              <span className="mode-blurb">{info.blurb}</span>
              {reason && <span className="mode-reason">{reason}</span>}
            </button>
          );
        })}
      </div>

      {words.length > 0 && (
        <p className="muted practice-note">
          {recorded} of {words.length} words have a recording. Listening exercises use recordings
          {targetLang.ttsLang ? ", and fall back to your browser's voice for the rest." : `; there is no computer voice for ${targetLang.name}.`}
        </p>
      )}
    </div>
  );
}
