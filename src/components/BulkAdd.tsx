import { useMemo, useState } from "react";
import { capitalize } from "../i18n";
import { cleanMeanings } from "../meanings";
import { useStore, type WordInput } from "../store";
import { Modal } from "./Modal";

/**
 * One word per line: meaning, word and optional pronunciation separated by ";" or a tab.
 * Several meanings are separated by "/".
 */
export function parseBulk(text: string): WordInput[] {
  return text
    .split("\n")
    .map((line) => line.split(/\t|;/).map((part) => part.trim()))
    .map(([source = "", target = "", romanization = ""]) => ({
      meanings: cleanMeanings(source.split("/")).map(capitalize),
      target: capitalize(target),
      romanization,
      notes: "",
      tags: [],
    }))
    .filter((input) => input.meanings.length > 0 && input.target);
}

export function BulkAdd({ onClose }: { onClose: () => void }) {
  const { actions, sourceName, targetName, t } = useStore();
  const [text, setText] = useState("");
  const parsed = useMemo(() => parseBulk(text), [text]);

  return (
    <Modal title={t.bulk.title} onClose={onClose}>
      <div className="word-form">
        <p className="muted">{t.bulk.intro(sourceName, targetName)}</p>
        <textarea
          className="bulk-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={10}
          placeholder={t.bulk.placeholder(capitalize(sourceName), capitalize(targetName))}
          spellCheck={false}
          autoFocus
        />
        <footer className="form-footer">
          <span className="form-status">{t.bulk.recognised(parsed.length)}</span>
          <button
            className="button button-primary"
            disabled={parsed.length === 0}
            onClick={() => {
              actions.addWords(parsed);
              onClose();
            }}
          >
            {t.bulk.add(parsed.length)}
          </button>
        </footer>
      </div>
    </Modal>
  );
}
