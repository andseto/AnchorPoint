"use client";

import { useState } from "react";
import { removeRow, saveGoal } from "@/app/(dashboard)/actions";
import type { Goal } from "@/lib/data";
import { monthlyNeed, type Forecast } from "@/lib/insights";
import { money, shortDate } from "@/lib/format";
import { Button } from "./Button";
import { Input } from "./Input";

const dollars = (c?: number) => (c === undefined ? "" : (c / 100).toFixed(2));

async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.78);
}

function GoalForm({ goal, done }: { goal?: Goal; done: () => void }) {
  const [image, setImage] = useState(goal?.image ?? "");
  const [changed, setChanged] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pick = (v: string) => { setImage(v); setChanged(true); };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await saveGoal(new FormData(e.currentTarget));
      done();
    } catch {
      setError(changed && image ? "Could not save. Run supabase/goal-photos.sql to turn on photos." : "Could not save. Try again.");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="form">
      <input type="hidden" name="id" value={goal?.id ?? ""} />
      <input type="hidden" name="image" value={changed ? image : ""} />
      <input type="hidden" name="imageChanged" value={changed ? "1" : ""} />
      <label className="photo-pick">
        {image ? <img src={image} alt="Goal photo" /> : <span>+ Add a photo</span>}
        <input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (f) await shrink(f).then(pick).catch(() => setError("That file is not a readable image.")); }} />
      </label>
      {image && <button type="button" className="textbtn" onClick={() => pick("")}>Remove photo</button>}
      <div className="two">
        <Input label="Goal" name="title" defaultValue={goal?.title} placeholder="Emergency fund" required />
        <Input label="Target ($)" name="target" inputMode="decimal" defaultValue={dollars(goal?.target_cents)} required />
        <label className="field">
          <span className="label">Tracks</span>
          <select className="input" name="source" defaultValue={goal?.source}>
            <option value="networth">Net worth</option>
            <option value="cash">Cash</option>
            <option value="investments">Investments</option>
            <option value="manual">Amount I enter</option>
          </select>
        </label>
        <Input label="Saved so far, if entered ($)" name="current" inputMode="decimal" defaultValue={dollars(goal?.current_cents)} />
        <Input label="Target date (optional)" name="date" type="date" defaultValue={goal?.target_date ?? ""} />
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      <div className="row between">
        <Button type="button" variant="quiet" onClick={done}>Cancel</Button>
        <Button disabled={busy}>{busy ? "Saving…" : "Save goal"}</Button>
      </div>
    </form>
  );
}

function GoalCard({ goal, have, today, forecast }: { goal: Goal; have: number; today: string; forecast: Forecast | null }) {
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const pct = Math.max(0, Math.min(100, (have / goal.target_cents) * 100));
  const left = Math.max(0, goal.target_cents - have);
  const monthly = monthlyNeed(goal.target_cents, have, goal.target_date, today);

  if (editing) {
    return (
      <article className="card">
        <GoalForm goal={goal} done={() => setEditing(false)} />
        <form action={removeRow}>
          <input type="hidden" name="table" value="goals" />
          <input type="hidden" name="id" value={goal.id} />
          {confirm ? <button className="textbtn danger">Yes, delete this goal</button> : <button type="button" className="textbtn danger" onClick={() => setConfirm(true)}>Delete goal</button>}
        </form>
      </article>
    );
  }
  return (
    <article className="card goal">
      <div className="cover">
        {goal.image ? <img src={goal.image} alt="" /> : <span aria-hidden>{goal.title.slice(0, 1).toUpperCase()}</span>}
        <b className="chip">{Math.round(pct)}%</b>
        <button className="chip edit" onClick={() => { setConfirm(false); setEditing(true); }}>Edit</button>
      </div>
      <div className="goal-body">
        <h3>{goal.title}</h3>
        <div className="amount"><strong>{money(have)}</strong><span>of {money(goal.target_cents)}</span></div>
        <progress max={100} value={pct} aria-label={`${goal.title} progress`} />
        <dl>
          <div><dt>{left ? "To go" : "Status"}</dt><dd>{left ? money(left) : "Reached"}</dd></div>
          <div><dt>Target date</dt><dd>{goal.target_date ? shortDate(goal.target_date) : "None"}</dd></div>
          <div><dt>Per month</dt><dd>{monthly ? money(monthly) : "—"}</dd></div>
          {forecast && <div><dt>At this pace</dt><dd>{forecast.text}{forecast.status && <span className={`status ${forecast.status === "On track" ? "up" : "down"}`}>{forecast.status}</span>}</dd></div>}
        </dl>
      </div>
    </article>
  );
}

export function Goals({ goals, today }: { goals: (Goal & { have: number; forecast: Forecast | null })[]; today: string }) {
  const [adding, setAdding] = useState(false);
  return (
    <>
      <div className="titlebar">
        <h2 className="section">Goals</h2>
        {!adding && <Button variant="quiet" onClick={() => setAdding(true)}>+ New goal</Button>}
      </div>
      <div className="goals">
        {adding && <article className="card"><GoalForm done={() => setAdding(false)} /></article>}
        {goals.map((g) => <GoalCard key={g.id} goal={g} have={g.have} forecast={g.forecast} today={today} />)}
        {!adding && goals.length === 0 && <button className="card empty" onClick={() => setAdding(true)}>+ Set your first goal</button>}
      </div>
    </>
  );
}
