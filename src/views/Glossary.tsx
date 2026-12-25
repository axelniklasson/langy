import { useMemo, useState } from "react";
import { AudioButton } from "../components/AudioButton";
import { BulkAdd } from "../components/BulkAdd";
import { Icon } from "../components/Icon";
import { WordForm } from "../components/WordForm";
import { loosen } from "../answers";
import { MASTERY_LABEL, mastery, type Mastery } from "../srs";
import { useStore } from "../store";
import type { Word } from "../types";

type Dialog = { kind: "add" } | { kind: "edit"; word: Word } | { kind: "bulk" } | null;
type SortKey = "newest" | "source" | "target" | "weakest";

const SORTS: Record<SortKey, { label: string; compare: (a: Word, b: Word) => number }> = {
  newest: { label: "Newest first", compare: (a, b) => b.createdAt - a.createdAt },
  source: { label: "A to Z (meaning)", compare: (a, b) => a.source.localeCompare(b.source) },
  target: { label: "A to Z (word)", compare: (a, b) => a.target.localeCompare(b.target) },
  weakest: { label: "Weakest first", compare: (a, b) => a.box - b.box || b.wrong - a.wrong },
};

export function Glossary() {
  const { words, sourceLang, targetLang, actions } = useStore();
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
        (w) => !needle || [w.source, w.target, w.romanization, w.notes].some((field) => loosen(field).includes(needle)),
      )
      .sort(SORTS[sort].compare);
  }, [words, query, level, tag, sort]);

  const remove = (word: Word) => {
    if (window.confirm(`Delete “${word.target}” (${word.source}) from the glossary?`)) void actions.deleteWord(word.id);
  };

  return (
    <div className="view">
      <header className="view-header">
        <div>
          <h1>Glossary</h1>
          <p className="muted">
            {words.length} {words.length === 1 ? "word" : "words"} · {sourceLang.name} → {targetLang.name}
          </p>
        </div>
        <div className="view-actions">
          <button className="button button-secondary" onClick={() => setDialog({ kind: "bulk" })}>
            Add many
          </button>
          <button className="button button-primary" onClick={() => setDialog({ kind: "add" })}>
            <Icon name="plus" /> Add word
          </button>
        </div>
      </header>

      {words.length === 0 ? (
        <div className="empty">
          <div className="empty-emoji">{targetLang.emoji}</div>
          <h2>Your {targetLang.name} glossary is empty</h2>
          <p className="muted">
            Add a word with its meaning in {sourceLang.name} and record how it sounds. Everything you add becomes
            material for lessons and quizzes.
          </p>
          <button className="button button-primary" onClick={() => setDialog({ kind: "add" })}>
            <Icon name="plus" /> Add your first word
          </button>
        </div>
      ) : (
        <>
          <div className="toolbar">
            <label className="search">
              <Icon name="search" size={18} />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search words, meanings, notes"
                aria-label="Search the glossary"
              />
            </label>
            <select value={level} onChange={(e) => setLevel(e.target.value as Mastery | "all")} aria-label="Filter by level">
              <option value="all">All levels</option>
              {(Object.keys(MASTERY_LABEL) as Mastery[]).map((m) => (
                <option key={m} value={m}>
                  {MASTERY_LABEL[m]}
                </option>
              ))}
            </select>
            {tags.length > 0 && (
              <select value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Filter by tag">
                <option value="all">All tags</option>
                {tags.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            )}
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort">
              {(Object.keys(SORTS) as SortKey[]).map((key) => (
                <option key={key} value={key}>
                  {SORTS[key].label}
                </option>
              ))}
            </select>
          </div>

          <div className="glossary" role="table" aria-label="Glossary">
            <div className="glossary-head" role="row">
              <span role="columnheader">
                {sourceLang.emoji} {sourceLang.name}
              </span>
              <span role="columnheader">
                {targetLang.emoji} {targetLang.name}
              </span>
              <span role="columnheader">Level</span>
              <span role="columnheader" aria-label="Actions" />
            </div>
            {visible.map((word) => {
              const m = mastery(word);
              return (
                <div className="glossary-row" role="row" key={word.id}>
                  <span role="cell" className="cell-source">
                    <span>{word.source}</span>
                    {word.notes && <span className="notes">{word.notes}</span>}
                    {word.tags.length > 0 && (
                      <span className="tags">
                        {word.tags.map((t) => (
                          <button key={t} className="tag" onClick={() => setTag(t)}>
                            {t}
                          </button>
                        ))}
                      </span>
                    )}
                  </span>
                  <span role="cell" className="cell-target">
                    <AudioButton word={word} />
                    <span className="cell-target-text">
                      <span className="target-text">{word.target}</span>
                      {word.romanization && <span className="romanization">{word.romanization}</span>}
                    </span>
                  </span>
                  <span role="cell">
                    <span className={`pill pill-${m}`}>{MASTERY_LABEL[m]}</span>
                  </span>
                  <span role="cell" className="row-actions">
                    <button className="icon-button" onClick={() => setDialog({ kind: "edit", word })} aria-label={`Edit ${word.target}`}>
                      <Icon name="edit" size={18} />
                    </button>
                    <button className="icon-button" onClick={() => remove(word)} aria-label={`Delete ${word.target}`}>
                      <Icon name="trash" size={18} />
                    </button>
                  </span>
                </div>
              );
            })}
            {visible.length === 0 && <p className="muted glossary-none">No words match these filters.</p>}
          </div>
        </>
      )}

      {dialog?.kind === "add" && <WordForm onClose={() => setDialog(null)} />}
      {dialog?.kind === "edit" && <WordForm word={dialog.word} onClose={() => setDialog(null)} />}
      {dialog?.kind === "bulk" && <BulkAdd onClose={() => setDialog(null)} />}
    </div>
  );
}
