import { canPlay, useVoicesVersion } from "../audio";
import { Icon } from "../components/Icon";
import type { Dict } from "../i18n";
import { MODES, unavailableReason, type Unavailable } from "../session";
import { useStore } from "../store";
import type { ExerciseMode, Word } from "../types";

function reasonText(t: Dict, reason: Unavailable): string {
  if (reason.kind === "recording") return t.practice.needsRecording;
  return reason.count === 1 ? t.practice.needsWord : t.practice.needsWords(reason.count);
}

export function Practice({ onStart }: { onStart: (mode: ExerciseMode) => void }) {
  const { words, targetLang, targetName, state, t } = useStore();
  useVoicesVersion();
  const playable = (word: Word) => canPlay(word, targetLang, state.settings.ttsFallback);
  const recorded = words.filter((w) => w.audioId).length;

  return (
    <div className="view">
      <header className="view-header">
        <div>
          <h1>{t.practice.title}</h1>
          <p className="muted">{t.practice.intro(targetName)}</p>
        </div>
      </header>

      <div className="modes">
        {MODES.map((info) => {
          const reason = unavailableReason(info, words, playable);
          return (
            <button key={info.mode} className="mode" disabled={!!reason} onClick={() => onStart(info.mode)}>
              <span className={`mode-icon tone-${info.tone}`}>
                <Icon name={info.icon} size={20} />
              </span>
              <span className="mode-title">{t.modes[info.mode].title}</span>
              <span className="mode-blurb">{t.modes[info.mode].blurb}</span>
              {reason && <span className="mode-reason">{reasonText(t, reason)}</span>}
            </button>
          );
        })}
      </div>

      {words.length > 0 && (
        <p className="muted practice-note">
          {targetLang.ttsLang
            ? t.practice.noteWithVoice(recorded, words.length)
            : t.practice.noteWithoutVoice(recorded, words.length, targetName)}
        </p>
      )}
    </div>
  );
}
