import { useMemo, useRef, useState, type FormEvent } from "react";
import { useVoicesVersion } from "../audio";
import { Icon } from "../components/Icon";
import { allLanguages, findLanguage } from "../languages";
import { GOAL_OPTIONS, useStore } from "../store";

const SESSION_LENGTHS = [5, 10, 15, 20];

function Courses() {
  const { state, actions, course } = useStore();
  const languages = allLanguages(state.customLanguages);
  const [source, setSource] = useState(course.sourceLang);
  const [target, setTarget] = useState(course.targetLang);
  const exists = state.courses.some((c) => c.sourceLang === source && c.targetLang === target);

  const remove = (id: string, label: string, wordCount: number) => {
    const warning = wordCount ? ` Its ${wordCount} words and recordings will be deleted.` : "";
    if (window.confirm(`Delete the course ${label}?${warning}`)) void actions.deleteCourse(id);
  };

  return (
    <section className="card">
      <div className="card-title">
        <h2>Courses</h2>
      </div>
      <ul className="list">
        {state.courses.map((c) => {
          const from = findLanguage(state.customLanguages, c.sourceLang);
          const to = findLanguage(state.customLanguages, c.targetLang);
          const wordCount = state.words.filter((w) => w.courseId === c.id).length;
          const active = c.id === course.id;
          return (
            <li key={c.id} className="list-row">
              <span className="list-emoji">
                {from.emoji} → {to.emoji}
              </span>
              <span className="list-main">
                <strong>{to.name}</strong>
                <span className="muted">
                  from {from.name} · {wordCount} {wordCount === 1 ? "word" : "words"}
                </span>
              </span>
              {active ? (
                <span className="pill pill-mastered">Active</span>
              ) : (
                <button className="button button-secondary button-small" onClick={() => actions.setActiveCourse(c.id)}>
                  Switch
                </button>
              )}
              {state.courses.length > 1 && (
                <button
                  className="icon-button"
                  onClick={() => remove(c.id, `${from.name} → ${to.name}`, wordCount)}
                  aria-label={`Delete course ${from.name} to ${to.name}`}
                >
                  <Icon name="trash" size={18} />
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          actions.addCourse(source, target);
        }}
      >
        <label className="field">
          <span className="field-label">I speak</span>
          <select value={source} onChange={(e) => setSource(e.target.value)}>
            {languages.map((l) => (
              <option key={l.code} value={l.code}>
                {l.emoji} {l.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">I want to learn</span>
          <select value={target} onChange={(e) => setTarget(e.target.value)}>
            {languages.map((l) => (
              <option key={l.code} value={l.code}>
                {l.emoji} {l.name}
              </option>
            ))}
          </select>
        </label>
        <button className="button button-primary" disabled={source === target || exists}>
          Start course
        </button>
      </form>
      {source === target && <p className="field-hint">Pick two different languages.</p>}
    </section>
  );
}

function Languages() {
  const { state, actions } = useStore();
  const voicesVersion = useVoicesVersion();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");
  const [ttsLang, setTtsLang] = useState("");

  // The browser loads its voice list late, so recompute when it arrives.
  const voiceLangs = useMemo(() => {
    if (!("speechSynthesis" in window)) return [];
    return [...new Set(window.speechSynthesis.getVoices().map((v) => v.lang))].sort();
  }, [voicesVersion]);

  const inUse = (code: string) => state.courses.some((c) => c.sourceLang === code || c.targetLang === code);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    actions.addLanguage({ name: name.trim(), emoji: emoji.trim(), ttsLang });
    setName("");
    setEmoji("");
    setTtsLang("");
  };

  return (
    <section className="card">
      <div className="card-title">
        <h2>Languages</h2>
      </div>
      <div className="language-chips">
        {allLanguages(state.customLanguages).map((l) => (
          <span key={l.code} className="language-chip">
            {l.emoji} {l.name}
            {!l.builtin && !inUse(l.code) && (
              <button className="chip-remove" onClick={() => actions.deleteLanguage(l.code)} aria-label={`Remove ${l.name}`}>
                <Icon name="close" size={14} />
              </button>
            )}
          </span>
        ))}
      </div>
      <form className="inline-form" onSubmit={submit}>
        <label className="field field-grow">
          <span className="field-label">Add a language</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name, e.g. Teochew" />
        </label>
        <label className="field field-narrow">
          <span className="field-label">Emoji</span>
          <input value={emoji} onChange={(e) => setEmoji(e.target.value)} placeholder="🏳️" maxLength={8} />
        </label>
        <label className="field">
          <span className="field-label">Computer voice</span>
          <select value={ttsLang} onChange={(e) => setTtsLang(e.target.value)}>
            <option value="">None (recordings only)</option>
            {voiceLangs.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </label>
        <button className="button button-secondary" disabled={!name.trim()}>
          Add
        </button>
      </form>
    </section>
  );
}

function Preferences() {
  const { state, actions } = useStore();
  const { settings } = state;
  return (
    <section className="card">
      <div className="card-title">
        <h2>Learning</h2>
      </div>

      <div className="setting">
        <div>
          <strong>Daily goal</strong>
          <p className="muted">Reach it to extend your streak. A typical lesson earns about 15 XP.</p>
        </div>
        <div className="segmented" role="radiogroup" aria-label="Daily goal">
          {GOAL_OPTIONS.map((option) => (
            <button
              key={option.xp}
              role="radio"
              aria-checked={settings.dailyGoal === option.xp}
              className={settings.dailyGoal === option.xp ? "is-selected" : ""}
              onClick={() => actions.updateSettings({ dailyGoal: option.xp })}
            >
              <b>{option.xp} XP</b>
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="setting">
        <div>
          <strong>Questions per session</strong>
        </div>
        <div className="segmented" role="radiogroup" aria-label="Questions per session">
          {SESSION_LENGTHS.map((n) => (
            <button
              key={n}
              role="radio"
              aria-checked={settings.sessionLength === n}
              className={settings.sessionLength === n ? "is-selected" : ""}
              onClick={() => actions.updateSettings({ sessionLength: n })}
            >
              <b>{n}</b>
            </button>
          ))}
        </div>
      </div>

      <label className="setting">
        <div>
          <strong>Computer voice when there is no recording</strong>
          <p className="muted">Uses your browser's text-to-speech for languages it supports. Hainanese has none.</p>
        </div>
        <input
          type="checkbox"
          className="switch"
          checked={settings.ttsFallback}
          onChange={(e) => actions.updateSettings({ ttsFallback: e.target.checked })}
        />
      </label>

      <label className="setting">
        <div>
          <strong>Sound effects</strong>
        </div>
        <input
          type="checkbox"
          className="switch"
          checked={settings.soundEffects}
          onChange={(e) => actions.updateSettings({ soundEffects: e.target.checked })}
        />
      </label>
    </section>
  );
}

function Data() {
  const { actions } = useStore();
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);

  const exportBackup = async () => {
    const blob = await actions.exportData();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `langy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const importBackup = async (file: File) => {
    try {
      const result = await actions.importData(await file.text());
      setMessage(`Imported ${result.words} new ${result.words === 1 ? "word" : "words"}.`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "That file could not be read.");
    }
  };

  const reset = () => {
    if (window.confirm("Delete every course, word, recording and your streak? This cannot be undone.")) {
      void actions.resetAll();
      setMessage("Everything was reset.");
    }
  };

  return (
    <section className="card">
      <div className="card-title">
        <h2>Your data</h2>
      </div>
      <p className="muted">
        Everything is stored in this browser only. Export a backup to move your glossary, recordings and progress to
        another browser or to share a word list.
      </p>
      <div className="data-actions">
        <button className="button button-secondary" onClick={() => void exportBackup()}>
          Export backup
        </button>
        <button className="button button-secondary" onClick={() => fileInput.current?.click()}>
          <Icon name="upload" /> Import backup
        </button>
        <button className="button button-ghost button-danger-text" onClick={reset}>
          Reset everything
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importBackup(file);
            e.target.value = "";
          }}
        />
      </div>
      {message && (
        <p className="field-hint" role="status">
          {message}
        </p>
      )}
    </section>
  );
}

export function Settings() {
  return (
    <div className="view">
      <header className="view-header">
        <h1>Settings</h1>
      </header>
      <Courses />
      <Languages />
      <Preferences />
      <Data />
    </div>
  );
}
