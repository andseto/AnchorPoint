"use client";

import { Button } from "./Button";
import { useState } from "react";
import { FIELD_MAX, FIELDS, rowsFor, tidy, type DayEdits, type GymDay } from "@/lib/gym";

/** `start` is what the boxes showed when editing began, and `base` the changes already saved then. */
export type Draft = { rows: string[][]; start: string[][]; base: DayEdits };

const HEADS = ["Exercise", "Sets", "Reps"];

/** Boxes left alone keep what was saved. An empty box puts the original back. */
function editsFrom({ rows, start, base }: Draft): DayEdits {
  const next: DayEdits = {};
  rows.forEach((row, i) => row.forEach((typed, f) => {
    const field = FIELDS[f];
    const text = tidy(typed, field) === start[i][f] ? base[i]?.[field] : tidy(typed, field);
    if (text) (next[i] ??= {})[field] = text;
  }));
  return next;
}

export function Exercises({ day, week, edits, draft, setDraft, save }: {
  day: GymDay; week: number; edits: DayEdits; draft?: Draft; setDraft: (d?: Draft) => void; save: (next: DayEdits) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const rows = draft?.rows ?? rowsFor(day, edits, week);

  const table = (
    <table className="work">
      <thead><tr>{HEADS.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            {row.map((text, f) => (
              <td key={f}>
                {!draft ? text : (
                  <div className="edit" data-text={text || day.exercises[i][f]}>
                    <textarea rows={1} value={text} disabled={busy} maxLength={FIELD_MAX[FIELDS[f]]} placeholder={String(day.exercises[i][f])}
                      aria-label={`${HEADS[f]} ${i + 1}`} inputMode={FIELDS[f] === "sets" ? "numeric" : undefined} autoComplete="off" enterKeyHint="done"
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
                      onChange={(e) => {
                        const typed = e.target.value.replace(/\n/g, " ");
                        setDraft({ ...draft, rows: rows.map((r, y) => (y === i ? r.map((t, x) => (x === f ? typed : t)) : r)) });
                      }} />
                  </div>
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
  if (!draft) return table;

  return (
    <form className="editing" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await save(editsFrom(draft)); setBusy(false); }}>
      {table}
      <div className="actions">
        <Button disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
        <Button type="button" variant="quiet" disabled={busy} onClick={() => setDraft()}>Cancel</Button>
        {Object.keys(draft.base).length > 0 && (
          <button type="button" className="link" disabled={busy} onClick={() => { const plain = rowsFor(day, {}, week); setDraft({ rows: plain, start: plain, base: {} }); }}>Use original plan</button>
        )}
      </div>
    </form>
  );
}
