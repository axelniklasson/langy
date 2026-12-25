import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { playAudioId, playBlob, stopPlayback, useRecorder } from "../audio";
import { cleanRecording } from "../cleanAudio";
import { capitalize } from "../i18n";
import { useStore, type AudioChange } from "../store";
import type { Word } from "../types";
import { Icon } from "./Icon";
import { Modal } from "./Modal";

interface WordFormProps {
  /** The word being edited, or undefined to add a new one. */
  word?: Word;
  onClose: () => void;
}

function formatElapsed(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Words start with a capital letter; the caret stays put when that rewrites what was typed. */
function capitalized(set: (value: string) => void) {
  return (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const value = capitalize(input.value);
    const caret = input.selectionStart;
    set(value);
    if (value !== input.value) requestAnimationFrame(() => input.setSelectionRange(caret, caret));
  };
}

export function WordForm({ word, onClose }: WordFormProps) {
  const { actions, sourceLang, targetLang, sourceName, targetName, t } = useStore();
  const [source, setSource] = useState(word?.source ?? "");
  const [target, setTarget] = useState(word?.target ?? "");
  const [romanization, setRomanization] = useState(word?.romanization ?? "");
  const [notes, setNotes] = useState(word?.notes ?? "");
  const [tags, setTags] = useState(word?.tags.join(", ") ?? "");
  const [audio, setAudio] = useState<AudioChange>({ kind: "keep" });
  const [saving, setSaving] = useState(false);
  const [addedCount, setAddedCount] = useState(0);
  const recorder = useRecorder();
  const firstField = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstField.current?.focus();
    return stopPlayback;
  }, []);

  const recording = recorder.status === "recording";
  const hasAudio = audio.kind === "set" || (audio.kind === "keep" && !!word?.audioId);
  const canSave = source.trim() !== "" && target.trim() !== "" && !saving && !recording;

  const toggleRecording = async () => {
    if (recording) {
      const blob = await recorder.stop();
      if (blob) setAudio({ kind: "set", blob });
    } else {
      await recorder.start();
    }
  };

  const playCurrent = () => {
    if (audio.kind === "set") void playBlob(audio.blob);
    else if (word?.audioId) void playAudioId(word.audioId);
  };

  const save = async (keepOpen: boolean) => {
    if (!canSave) return;
    setSaving(true);
    await actions.saveWord(
      word?.id,
      {
        source: source.trim(),
        target: target.trim(),
        romanization: romanization.trim(),
        notes: notes.trim(),
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      },
      audio,
    );
    setSaving(false);
    if (!keepOpen) {
      onClose();
      return;
    }
    setSource("");
    setTarget("");
    setRomanization("");
    setNotes("");
    setAudio({ kind: "keep" });
    setAddedCount((n) => n + 1);
    firstField.current?.focus();
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    // Enter keeps the form open while adding, so a list of words can be typed in quickly.
    void save(!word);
  };

  return (
    <Modal title={word ? t.wordForm.editTitle : t.wordForm.addTitle} onClose={onClose}>
      <form className="word-form" onSubmit={onSubmit}>
        <label className="field">
          <span className="field-label">
            {sourceLang.emoji} {capitalize(sourceName)}
          </span>
          <input
            ref={firstField}
            value={source}
            onChange={capitalized(setSource)}
            placeholder={t.wordForm.meaningIn(sourceName)}
            autoComplete="off"
            autoCapitalize="sentences"
            spellCheck={false}
          />
        </label>

        <label className="field">
          <span className="field-label">
            {targetLang.emoji} {capitalize(targetName)}
          </span>
          <input
            className="input-target"
            value={target}
            onChange={capitalized(setTarget)}
            placeholder={t.wordForm.wordIn(targetName)}
            autoComplete="off"
            autoCapitalize="sentences"
            spellCheck={false}
          />
        </label>

        <label className="field">
          <span className="field-label">
            {t.wordForm.pronunciation} <span className="optional">{t.common.optional}</span>
          </span>
          <input
            value={romanization}
            onChange={(e) => setRomanization(e.target.value)}
            placeholder={targetLang.romanization ?? t.wordForm.pronunciationPlaceholder}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          <span className="field-hint">{t.wordForm.pronunciationHint}</span>
        </label>

        <div className="field">
          <span className="field-label">
            {t.wordForm.audio} <span className="optional">{t.common.optional}</span>
          </span>
          <div className="recorder">
            <button
              type="button"
              className={`button ${recording ? "button-danger" : "button-secondary"}`}
              onClick={() => void toggleRecording()}
              disabled={recorder.status === "unsupported"}
            >
              <Icon name={recording ? "stop" : "mic"} size={18} />
              {recording
                ? t.wordForm.stop(formatElapsed(recorder.elapsedMs))
                : hasAudio
                  ? t.wordForm.recordAgain
                  : t.wordForm.record}
            </button>
            {hasAudio && !recording && (
              <>
                <button type="button" className="button button-secondary" onClick={playCurrent}>
                  <Icon name="play" size={18} /> {t.wordForm.play}
                </button>
                <button type="button" className="button button-ghost" onClick={() => setAudio({ kind: "remove" })}>
                  <Icon name="trash" size={18} /> {t.wordForm.removeAudio}
                </button>
              </>
            )}
            {!hasAudio && !recording && (
              <button type="button" className="button button-ghost" onClick={() => fileInput.current?.click()}>
                <Icon name="upload" size={18} /> {t.wordForm.upload}
              </button>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="audio/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void cleanRecording(file).then((blob) => setAudio({ kind: "set", blob }));
                e.target.value = "";
              }}
            />
          </div>
          {audio.kind === "set" && <span className="field-hint">{t.wordForm.cleaned}</span>}
          {recorder.status === "denied" && <span className="field-hint field-error">{t.wordForm.micDenied}</span>}
          {recorder.status === "unsupported" && <span className="field-hint">{t.wordForm.micUnsupported}</span>}
        </div>

        <details className="more-fields" open={!!(word?.notes || word?.tags.length)}>
          <summary>{t.wordForm.more}</summary>
          <label className="field">
            <span className="field-label">{t.wordForm.notes}</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder={t.wordForm.notesPlaceholder}
            />
          </label>
          <label className="field">
            <span className="field-label">{t.wordForm.tags}</span>
            <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder={t.wordForm.tagsPlaceholder} />
            <span className="field-hint">{t.wordForm.tagsHint}</span>
          </label>
        </details>

        <footer className="form-footer">
          {addedCount > 0 && (
            <span className="form-status">
              <Icon name="check" size={16} /> {t.wordForm.added(addedCount)}
            </span>
          )}
          {word ? (
            <button type="submit" className="button button-primary" disabled={!canSave}>
              {t.common.save}
            </button>
          ) : (
            <>
              <button type="button" className="button button-secondary" disabled={!canSave} onClick={() => void save(false)}>
                {t.wordForm.saveAndClose}
              </button>
              <button type="submit" className="button button-primary" disabled={!canSave}>
                {t.wordForm.saveAndAdd}
              </button>
            </>
          )}
        </footer>
      </form>
    </Modal>
  );
}
