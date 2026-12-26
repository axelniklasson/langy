import { useMemo, useState } from "react";
import { loosen } from "../answers";
import { canPlay, useVoicesVersion } from "../audio";
import { AudioButton } from "../components/AudioButton";
import { BulkAdd } from "../components/BulkAdd";
import { Icon } from "../components/Icon";
import { WordForm } from "../components/WordForm";
import { capitalize, type Dict } from "../i18n";
import { MASTERY_LEVELS, mastery, type Mastery } from "../srs";
import { useStore } from "../store";
import type { Word } from "../types";
import { meaningText, meaningsOf } from "../meanings";

type Dialog = { kind: "add" } | { kind: "edit"; word: Word } | { kind: "bulk" } | null;
type SortKey = "newest" | "source" | "target" | "weakest";

const SORTS: Record<SortKey, { label: (t: Dict) => string; compare: (a: Word, b: Word) => number }> = {
  newest: { label: (t) => t.glossary.sortNewest, compare: (a, b) => b.createdAt - a.createdAt },
  source: { label: (t) => t.glossary.sortSource, compare: (a, b) => a.source.localeCompare(b.source) },
  target: { label: (t) => t.glossary.sortTarget, compare: (a, b) => a.target.localeCompare(b.target) },
  weakest: { label: (t) => t.glossary.sortWeakest, compare: (a, b) => a.box - b.box || b.wrong - a.wrong },
};

export function Glossary({ onSeed }: { onSeed: () => void }) {
  const { words, sourceLang, targetLang, sourceName, targetName, state, actions, t } = useStore();
  useVoicesVersion();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<Mastery | "all">("all");
  const [tag, setTag] = useState("all");
  const [sort, setSort] = useState<SortKey>("newest");

  const tags = useMemo(() => [...new Set(words.flatMap((w) => w.tags))].sort(), [words]);

  const visible = useMemo(() => {
    const needle = loosen(query);
    return words
      .filter((w) => level === "all" || mastery(w) === level)
      .filter((w) => tag === "all" || w.tags.includes(tag))
      .filter(
        (w) => !needle || [...meaningsOf(w), w.target, w.romanization, w.notes].some((field) => loosen(field).includes(needle)),
      )
      .sort(SORTS[sort].compare);
  }, [words, query, level, tag, sort]);

  const remove = (word: Word) => {
    if (window.confirm(t.glossary.confirmRemove(word.target, meaningText(word)))) void actions.deleteWord(word.id);
  };

  return (
    <div className="view">
      <header className="view-header">
        <div>
          <h1>{t.glossary.title}</h1>
          <p className="muted">
            {t.common.words(words.length)} · {capitalize(sourceName)} → {capitalize(targetName)}
          </p>
        </div>
        <div className="view-actions">
          <button className="button button-secondary" onClick={onSeed}>
            <Icon name="cards" size={18} /> {t.seed.title}
          </button>
          <button className="button button-secondary" onClick={() => setDialog({ kind: "bulk" })}>
            {t.glossary.addMany}
          </button>
          <button className="button button-primary" onClick={() => setDialog({ kind: "add" })}>
            <Icon name="plus" size={18} /> {t.glossary.addWord}
          </button>
        </div>
      </header>

      {words.length === 0 ? (
        <div className="empty">
          <div className="empty-emoji">{targetLang.emoji}</div>
          <h2>{t.glossary.emptyTitle(targetName)}</h2>
          <p className="muted">{t.glossary.emptyBody(sourceName)}</p>
          <div className="empty-actions">
            <button className="button button-primary" onClick={onSeed}>
              <Icon name="cards" size={18} /> {t.seed.emptyAction}
            </button>
            <button className="button button-secondary" onClick={() => setDialog({ kind: "add" })}>
              <Icon name="plus" size={18} /> {t.glossary.addFirst}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="toolbar">
            <label className="search">
              <Icon name="search" size={16} />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.glossary.search}
                aria-label={t.glossary.searchLabel}
              />
            </label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as Mastery | "all")}
              aria-label={t.glossary.filterLevel}
            >
              <option value="all">{t.glossary.allLevels}</option>
              {MASTERY_LEVELS.map((m) => (
                <option key={m} value={m}>
                  {t.mastery[m]}
                </option>
              ))}
            </select>
            {tags.length > 0 && (
              <select value={tag} onChange={(e) => setTag(e.target.value)} aria-label={t.glossary.filterTag}>
                <option value="all">{t.glossary.allTags}</option>
                {tags.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            )}
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label={t.glossary.sort}>
              {(Object.keys(SORTS) as SortKey[]).map((key) => (
                <option key={key} value={key}>
                  {SORTS[key].label(t)}
                </option>
              ))}
            </select>
          </div>

          <div className="glossary" role="table" aria-label={t.glossary.title}>
            <div className="glossary-head" role="row">
              <span role="columnheader">
                {sourceLang.emoji} {capitalize(sourceName)}
              </span>
              <span role="columnheader">
                {targetLang.emoji} {capitalize(targetName)}
              </span>
              <span role="columnheader">{t.glossary.level}</span>
              <span role="columnheader" />
            </div>
            {visible.map((word) => {
              const m = mastery(word);
              return (
                <div className="glossary-row" role="row" key={word.id}>
                  <span role="cell" className="cell-source">
                    <span>{meaningText(word)}</span>
                    {word.notes && <span className="notes">{word.notes}</span>}
                    {word.tags.length > 0 && (
                      <span className="tags">
                        {word.tags.map((name) => (
                          <button key={name} className="tag" onClick={() => setTag(name)}>
                            {name}
                          </button>
                        ))}
                      </span>
                    )}
                  </span>
                  <span role="cell" className="cell-target">
                    {canPlay(word, targetLang, state.settings.ttsFallback) ? (
                      <AudioButton word={word} />
                    ) : (
                      // Nothing to play yet: the same spot invites a recording instead.
                      <button
                        className="add-recording"
                        onClick={() => setDialog({ kind: "edit", word })}
                        aria-label={t.glossary.addRecording}
                        title={t.glossary.addRecording}
                      >
                        <Icon name="mic" size={16} />
                      </button>
                    )}
                    <span className="cell-target-text">
                      <span className="target-text">{word.target}</span>
                      {word.romanization && <span className="romanization">{word.romanization}</span>}
                    </span>
                  </span>
                  <span role="cell">
                    <span className={`pill pill-${m}`}>{t.mastery[m]}</span>
                  </span>
                  <span role="cell" className="row-actions">
                    <button
                      className="icon-button"
                      onClick={() => setDialog({ kind: "edit", word })}
                      aria-label={t.glossary.edit(word.target)}
                    >
                      <Icon name="edit" size={16} />
                    </button>
                    <button className="icon-button" onClick={() => remove(word)} aria-label={t.glossary.remove(word.target)}>
                      <Icon name="trash" size={16} />
                    </button>
                  </span>
                </div>
              );
            })}
            {visible.length === 0 && <p className="muted glossary-none">{t.glossary.noMatches}</p>}
          </div>
        </>
      )}

      {dialog?.kind === "add" && <WordForm onClose={() => setDialog(null)} />}
      {dialog?.kind === "edit" && <WordForm word={dialog.word} onClose={() => setDialog(null)} />}
      {dialog?.kind === "bulk" && <BulkAdd onClose={() => setDialog(null)} />}
    </div>
  );
}
