import { useEffect, useRef, type ReactNode, type Ref } from "react";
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

/** The meaning of a word, with room for more when one word covers several. */
export function MeaningsField({ label, values, onChange, placeholder, hint, inputRef }: MeaningsFieldProps) {
  const { t } = useStore();
  const extras = useRef<HTMLDivElement>(null);
  const focusNew = useRef(false);

  useEffect(() => {
    if (!focusNew.current) return;
    focusNew.current = false;
    extras.current?.querySelector<HTMLInputElement>(".meaning-row:last-child input")?.focus();
  }, [values.length]);

  const setAt = (index: number) => capitalized((text) => onChange(values.map((v, i) => (i === index ? text : v))));

  return (
    <div className="field">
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
      <div className="meaning-extras" ref={extras}>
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
          focusNew.current = true;
          onChange([...values, ""]);
        }}
      >
        <Icon name="plus" size={16} /> {t.wordForm.addMeaning}
      </button>
    </div>
  );
}
