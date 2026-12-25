import { useMemo, useState } from "react";
import { useStore, type WordInput } from "../store";
import { Modal } from "./Modal";

/** One word per line: meaning, word and optional pronunciation separated by ";" or a tab. */
export function parseBulk(text: string): WordInput[] {
  return text
    .split("\n")
    .map((line) => line.split(/\t|;/).map((part) => part.trim()))
    .filter((parts) => parts.length >= 2 && parts[0] && parts[1])
    .map(([source, target, romanization = ""]) => ({ source, target, romanization, notes: "", tags: [] }));
}

export function BulkAdd({ onClose }: { onClose: () => void }) {
  const { actions, sourceLang, targetLang } = useStore();
  const [text, setText] = useState("");
  const parsed = useMemo(() => parseBulk(text), [text]);

  return (
    <Modal title="Add many words" onClose={onClose}>
      <div className="word-form">
        <p className="muted">
          One word per line: {sourceLang.name}, then {targetLang.name}, then an optional pronunciation, separated by
          semicolons. Pasting columns from a spreadsheet works too. Recordings can be added afterwards.
        </p>
        <textarea
          className="bulk-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={10}
          placeholder={`${sourceLang.name} ; ${targetLang.name} ; pronunciation`}
          spellCheck={false}
          autoFocus
        />
        <footer className="form-footer">
          <span className="form-status">
            {parsed.length} {parsed.length === 1 ? "word" : "words"} recognised
          </span>
          <button
            className="button button-primary"
            disabled={parsed.length === 0}
            onClick={() => {
              actions.addWords(parsed);
              onClose();
            }}
          >
            Add {parsed.length || ""} {parsed.length === 1 ? "word" : "words"}
          </button>
        </footer>
      </div>
    </Modal>
  );
}
