import { useEffect, useRef, useState, type FormEvent } from "react";
import { playAudioId, playBlob, stopPlayback, useRecorder } from "../audio";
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

export function WordForm({ word, onClose }: WordFormProps) {
  const { actions, sourceLang, targetLang } = useStore();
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

  const hasAudio = audio.kind === "set" || (audio.kind === "keep" && !!word?.audioId);
  const canSave = source.trim() !== "" && target.trim() !== "" && !saving && recorder.status !== "recording";

  const toggleRecording = async () => {
    if (recorder.status === "recording") {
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
          .map((t) => t.trim())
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
    <Modal title={word ? "Edit word" : "Add word"} onClose={onClose}>
      <form className="word-form" onSubmit={onSubmit}>
        <label className="field">
          <span className="field-label">
            {sourceLang.emoji} {sourceLang.name}
          </span>
          <input
            ref={firstField}
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder={`Meaning in ${sourceLang.name}`}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
          />
        </label>

        <label className="field">
          <span className="field-label">
            {targetLang.emoji} {targetLang.name}
          </span>
          <input
            className="input-target"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder={`Word in ${targetLang.name}`}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
          />
        </label>

        <label className="field">
          <span className="field-label">
            Pronunciation <span className="optional">optional</span>
          </span>
          <input
            value={romanization}
            onChange={(e) => setRomanization(e.target.value)}
            placeholder={targetLang.romanization ?? "How it sounds, written out"}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          <span className="field-hint">Also accepted as an answer when you type in quizzes.</span>
        </label>

        <div className="field">
          <span className="field-label">
            Audio sample <span className="optional">optional</span>
          </span>
          <div className="recorder">
            <button
              type="button"
              className={`button ${recorder.status === "recording" ? "button-danger" : "button-secondary"}`}
              onClick={() => void toggleRecording()}
              disabled={recorder.status === "unsupported"}
            >
              <Icon name={recorder.status === "recording" ? "stop" : "mic"} />
              {recorder.status === "recording"
                ? `Stop ${formatElapsed(recorder.elapsedMs)}`
                : hasAudio
                  ? "Record again"
                  : "Record"}
            </button>
            {hasAudio && recorder.status !== "recording" && (
              <>
                <button type="button" className="button button-secondary" onClick={playCurrent}>
                  <Icon name="play" /> Play
                </button>
                <button type="button" className="button button-ghost" onClick={() => setAudio({ kind: "remove" })}>
                  <Icon name="trash" /> Remove
                </button>
              </>
            )}
            {!hasAudio && recorder.status !== "recording" && (
              <button type="button" className="button button-ghost" onClick={() => fileInput.current?.click()}>
                <Icon name="upload" /> Upload file
              </button>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="audio/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setAudio({ kind: "set", blob: file });
                e.target.value = "";
              }}
            />
          </div>
          {recorder.status === "denied" && (
            <span className="field-hint field-error">
              Microphone access was blocked. Allow it in the browser's site settings, or upload a file instead.
            </span>
          )}
          {recorder.status === "unsupported" && (
            <span className="field-hint">This browser cannot record audio. You can still upload a file.</span>
          )}
        </div>

        <details className="more-fields" open={!!(word?.notes || word?.tags.length)}>
          <summary>Notes and tags</summary>
          <label className="field">
            <span className="field-label">Notes</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Usage, memory hooks, example sentence"
            />
          </label>
          <label className="field">
            <span className="field-label">Tags</span>
            <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="food, family, verbs" />
            <span className="field-hint">Separate with commas. Tags stay filled in while you add more words.</span>
          </label>
        </details>

        <footer className="form-footer">
          {addedCount > 0 && (
            <span className="form-status">
              <Icon name="check" size={16} /> {addedCount} added
            </span>
          )}
          {word ? (
            <button type="submit" className="button button-primary" disabled={!canSave}>
              Save
            </button>
          ) : (
            <>
              <button type="button" className="button button-secondary" disabled={!canSave} onClick={() => void save(false)}>
                Save and close
              </button>
              <button type="submit" className="button button-primary" disabled={!canSave}>
                Save and add another
              </button>
            </>
          )}
        </footer>
      </form>
    </Modal>
  );
}
