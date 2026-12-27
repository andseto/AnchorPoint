"use client";

import { useEffect, useRef, useState } from "react";
import { FIELD_MAX, tidy, type Field } from "@/lib/gym";

type Props = {
  field: Field;
  label: string;
  /** The plan's own text. */
  original: string;
  /** What shows when there is no edit; light weeks show fewer sets than the original. */
  fallback: string;
  edited?: string;
  save: (text: string) => Promise<boolean>;
};

/** A text box that saves shortly after typing stops, or when it is left. */
export function EditableText({ field, label, original, fallback, edited, save }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const sent = useRef<string | undefined>(undefined);
  const box = useRef<HTMLTextAreaElement>(null);
  const text = draft ?? edited ?? fallback;

  useEffect(() => () => clearTimeout(timer.current), []);

  async function commit(typed: string, leaving: boolean) {
    clearTimeout(timer.current);
    const clean = tidy(typed, field);
    // Typing the original back removes the edit, except in a light week, where the original is itself a change.
    const next = clean === original && fallback === original ? "" : clean;
    const unchanged = next === (edited ?? "") || (edited === undefined && clean === fallback);
    if (sent.current === next) return; // already on its way
    if (unchanged) {
      if (leaving) setDraft(null);
      return;
    }
    sent.current = next;
    const ok = await save(next);
    sent.current = undefined;
    setFailed(!ok);
    // Keep what was typed if it could not be saved. Otherwise show the saved text, unless more was typed meanwhile.
    if (ok) setDraft((d) => (d !== null && tidy(d, field) === clean && (leaving || document.activeElement !== box.current) ? null : d));
  }

  return (
    <div className="edit" data-text={text || original}>
      <textarea ref={box} rows={1} aria-label={label} aria-invalid={failed || undefined} value={text} placeholder={original} maxLength={FIELD_MAX[field]}
        inputMode={field === "sets" ? "numeric" : undefined} autoComplete="off" spellCheck={field === "name"} enterKeyHint="done"
        onFocus={(e) => { if (field !== "name") e.target.select(); }}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
        onChange={(e) => {
          const typed = e.target.value.replace(/\n/g, " ");
          setDraft(typed);
          setFailed(false);
          clearTimeout(timer.current);
          if (typed.trim()) timer.current = setTimeout(() => commit(typed, false), 900);
        }}
        onBlur={(e) => { if (draft !== null) commit(e.target.value, true); }} />
    </div>
  );
}
