import { useEffect, useRef, type ReactNode, type Ref } from "react";
import { capitalize } from "../i18n";
import { splitMeanings } from "../meanings";
import { useStore } from "../store";
import { capitalized } from "./capitalized";
import { Icon } from "./Icon";

interface MeaningsFieldProps {
  label: ReactNode;
  /** The typed meanings, main one first. Always has at least one entry. */
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  /** Shown under the main meaning. */
  hint?: ReactNode;
  inputRef?: Ref<HTMLInputElement>;
}

/**
 * The meaning of a word, with room for more when one word covers several.
 * Typing a semicolon starts the next meaning.
 */
export function MeaningsField({ label, values, onChange, placeholder, hint, inputRef }: MeaningsFieldProps) {
  const { t } = useStore();
  const field = useRef<HTMLDivElement>(null);
  /** Position of the input to move to once it has been added. */
  const focusAt = useRef<number | null>(null);

  useEffect(() => {
    if (focusAt.current === null) return;
    field.current?.querySelectorAll<HTMLInputElement>(".meaning-input")[focusAt.current]?.focus();
    focusAt.current = null;
  }, [values.length]);

  const setAt = (index: number) =>
    capitalized((text) => {
      const parts = splitMeanings(text).map((part) => capitalize(part.trim()));
      if (parts.length > 1) focusAt.current = index + parts.length - 1;
      onChange([...values.slice(0, index), ...(parts.length > 1 ? parts : [text]), ...values.slice(index + 1)]);
    });

  return (
    <div className="field" ref={field}>
      <label className="field">
        <span className="field-label">{label}</span>
        <input
          ref={inputRef}
          className="meaning-input"
          value={values[0] ?? ""}
          onChange={setAt(0)}
          placeholder={placeholder}
          autoComplete="off"
          autoCapitalize="sentences"
          spellCheck={false}
        />
      </label>
      {hint}
      <div className="meaning-extras">
        {values.slice(1).map((value, i) => (
          <div className="meaning-row" key={i}>
            <input
              className="meaning-input"
              value={value}
              onChange={setAt(i + 1)}
              placeholder={t.wordForm.anotherMeaning}
              aria-label={t.wordForm.anotherMeaning}
              autoComplete="off"
              autoCapitalize="sentences"
              spellCheck={false}
            />
            <button
              type="button"
              className="icon-button"
              aria-label={t.wordForm.removeMeaning}
              onClick={() => onChange(values.filter((_, at) => at !== i + 1))}
            >
              <Icon name="close" size={18} />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="meaning-add"
        onClick={() => {
          focusAt.current = values.length;
          onChange([...values, ""]);
        }}
      >
        <Icon name="plus" size={16} /> {t.wordForm.addMeaning}
        <span className="meaning-add-hint">{t.wordForm.addMeaningShorthand}</span>
      </button>
    </div>
  );
}
