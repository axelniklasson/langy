import { useMemo, useRef, useState, type FormEvent } from "react";
import { useVoicesVersion } from "../audio";
import { Icon } from "../components/Icon";
import { DICTS, UI_LANGUAGES, capitalize, languageName } from "../i18n";
import { allLanguages, findLanguage } from "../languages";
import { GOAL_OPTIONS, useStore } from "../store";

const SESSION_LENGTHS = [5, 10, 15, 20];

function Courses() {
  const { state, actions, course, t } = useStore();
  const languages = allLanguages(state.customLanguages);
  const [source, setSource] = useState(course.sourceLang);
  const [target, setTarget] = useState(course.targetLang);
  const exists = state.courses.some((c) => c.sourceLang === source && c.targetLang === target);

  return (
    <section className="card">
      <div className="card-title">
        <h2>{t.settings.courses}</h2>
      </div>
      <ul className="list">
        {state.courses.map((c) => {
          const from = findLanguage(state.customLanguages, c.sourceLang);
          const to = findLanguage(state.customLanguages, c.targetLang);
          const fromName = languageName(t, from);
          const toName = languageName(t, to);
          const wordCount = state.words.filter((w) => w.courseId === c.id).length;
          const remove = () => {
            if (window.confirm(t.settings.confirmRemoveCourse(fromName, toName, wordCount))) {
              void actions.deleteCourse(c.id);
            }
          };
          return (
            <li key={c.id} className="list-row">
              <span className="list-emoji">
                {from.emoji} → {to.emoji}
              </span>
              <span className="list-main">
                <strong>{capitalize(toName)}</strong>
                <span className="muted">{t.settings.courseInfo(fromName, t.common.words(wordCount))}</span>
              </span>
              {c.id === course.id ? (
                <span className="pill pill-mastered">{t.settings.active}</span>
              ) : (
                <button className="button button-secondary button-small" onClick={() => actions.setActiveCourse(c.id)}>
                  {t.settings.switchCourse}
                </button>
              )}
              {state.courses.length > 1 && (
                <button className="icon-button" onClick={remove} aria-label={t.settings.removeCourse(fromName, toName)}>
                  <Icon name="trash" size={16} />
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
          <span className="field-label">{t.settings.iSpeak}</span>
          <select value={source} onChange={(e) => setSource(e.target.value)}>
            {languages.map((l) => (
              <option key={l.code} value={l.code}>
                {l.emoji} {capitalize(languageName(t, l))}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">{t.settings.iLearn}</span>
          <select value={target} onChange={(e) => setTarget(e.target.value)}>
            {languages.map((l) => (
              <option key={l.code} value={l.code}>
                {l.emoji} {capitalize(languageName(t, l))}
              </option>
            ))}
          </select>
        </label>
        <button className="button button-primary" disabled={source === target || exists}>
          {t.settings.startCourse}
        </button>
      </form>
      {source === target && <p className="field-hint">{t.settings.pickDifferent}</p>}
    </section>
  );
}

function Languages() {
  const { state, actions, t } = useStore();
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
        <h2>{t.settings.languages}</h2>
      </div>
      <div className="language-chips">
        {allLanguages(state.customLanguages).map((l) => {
          const label = capitalize(languageName(t, l));
          return (
            <span key={l.code} className="language-chip">
              {l.emoji} {label}
              {!l.builtin && !inUse(l.code) && (
                <button
                  className="chip-remove"
                  onClick={() => actions.deleteLanguage(l.code)}
                  aria-label={t.settings.removeLanguage(label)}
                >
                  <Icon name="close" size={14} />
                </button>
              )}
            </span>
          );
        })}
      </div>
      <form className="inline-form" onSubmit={submit}>
        <label className="field field-grow">
          <span className="field-label">{t.settings.addLanguage}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.settings.languageNamePlaceholder} />
        </label>
        <label className="field field-narrow">
          <span className="field-label">{t.settings.emoji}</span>
          <input value={emoji} onChange={(e) => setEmoji(e.target.value)} placeholder="🏳️" maxLength={8} />
        </label>
        <label className="field">
          <span className="field-label">{t.settings.voice}</span>
          <select value={ttsLang} onChange={(e) => setTtsLang(e.target.value)}>
            <option value="">{t.settings.noVoice}</option>
            {voiceLangs.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </label>
        <button className="button button-secondary" disabled={!name.trim()}>
          {t.common.add}
        </button>
      </form>
    </section>
  );
}

function Preferences() {
  const { state, actions, t } = useStore();
  const { settings } = state;
  return (
    <section className="card">
      <div className="card-title">
        <h2>{t.settings.learning}</h2>
      </div>

      <div className="setting">
        <div>
          <strong>{t.settings.appLanguage}</strong>
        </div>
        <div className="segmented" role="radiogroup" aria-label={t.settings.appLanguage}>
          {UI_LANGUAGES.map((code) => (
            <button
              key={code}
              role="radio"
              aria-checked={settings.uiLanguage === code}
              className={settings.uiLanguage === code ? "is-selected" : ""}
              onClick={() => actions.updateSettings({ uiLanguage: code })}
            >
              <b>{DICTS[code].selfName}</b>
            </button>
          ))}
        </div>
      </div>

      <div className="setting">
        <div>
          <strong>{t.settings.dailyGoal}</strong>
          <p className="muted">{t.settings.dailyGoalHelp}</p>
        </div>
        <div className="segmented" role="radiogroup" aria-label={t.settings.dailyGoal}>
          {GOAL_OPTIONS.map((xp) => (
            <button
              key={xp}
              role="radio"
              aria-checked={settings.dailyGoal === xp}
              className={settings.dailyGoal === xp ? "is-selected" : ""}
              onClick={() => actions.updateSettings({ dailyGoal: xp })}
            >
              <b>{xp} XP</b>
              <span>{t.settings.goals[xp]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="setting">
        <div>
          <strong>{t.settings.sessionLength}</strong>
        </div>
        <div className="segmented" role="radiogroup" aria-label={t.settings.sessionLength}>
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
          <strong>{t.settings.silentMode}</strong>
          <p className="muted">{t.settings.silentModeHelp}</p>
        </div>
        <input
          type="checkbox"
          className="switch"
          checked={settings.silentMode}
          onChange={(e) => actions.updateSettings({ silentMode: e.target.checked })}
        />
      </label>

      <label className="setting">
        <div>
          <strong>{t.settings.tts}</strong>
          <p className="muted">{t.settings.ttsHelp}</p>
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
          <strong>{t.settings.soundEffects}</strong>
        </div>
        <input
          type="checkbox"
          className="switch"
          checked={settings.soundEffects && !settings.silentMode}
          disabled={settings.silentMode}
          onChange={(e) => actions.updateSettings({ soundEffects: e.target.checked })}
        />
      </label>
    </section>
  );
}

function Data() {
  const { actions, t } = useStore();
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
      setMessage(t.settings.imported(result.words));
    } catch {
      setMessage(t.settings.badFile);
    }
  };

  const reset = () => {
    if (window.confirm(t.settings.confirmReset)) {
      void actions.resetAll();
      setMessage(t.settings.resetDone);
    }
  };

  return (
    <section className="card">
      <div className="card-title">
        <h2>{t.settings.data}</h2>
      </div>
      <p className="muted">{t.settings.dataHelp}</p>
      <div className="data-actions">
        <button className="button button-secondary" onClick={() => void exportBackup()}>
          {t.settings.exportBackup}
        </button>
        <button className="button button-secondary" onClick={() => fileInput.current?.click()}>
          <Icon name="upload" size={18} /> {t.settings.importBackup}
        </button>
        <button className="button button-ghost button-danger-text" onClick={reset}>
          {t.settings.reset}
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
  const { t } = useStore();
  return (
    <div className="view">
      <header className="view-header">
        <h1>{t.settings.title}</h1>
      </header>
      <Preferences />
      <Courses />
      <Languages />
      <Data />
    </div>
  );
}
