"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { setDay } from "@/app/actions";
import { DAYS, dateOf, dayOf, label, mark, phaseFor, setsFor, streakOf, todayIn, WEEKS, weekLabel, weekOf, went } from "@/lib/gym";
import { Barbell } from "./Barbell";

export function GymBoard({ saved, serverToday }: { saved: string; serverToday: string }) {
  const router = useRouter();
  const [log, setLog] = useState(saved);
  const [today, setToday] = useState(serverToday);
  const [week, setWeek] = useState(weekOf(serverToday));
  const [day, setDayShown] = useState(dayOf(serverToday));
  const [error, setError] = useState("");
  const saving = useRef(0);
  const shownFor = useRef(serverToday);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => { if (!saving.current) setLog(saved); }, [saved]);

  const goTo = (date: string) => { setWeek(weekOf(date)); setDayShown(dayOf(date)); };

  // Follow this device's date, and pick up checks made on another device when the page is reopened.
  useEffect(() => {
    const tick = () => {
      const now = todayIn();
      if (now === shownFor.current) return;
      shownFor.current = now;
      setToday(now);
      goTo(now);
    };
    const wake = () => {
      if (document.visibilityState !== "visible") return;
      tick();
      if (!saving.current) router.refresh();
    };
    tick();
    const timer = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", wake);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", wake); };
  }, [router]);

  async function check(d: number, on: boolean) {
    setError("");
    setDayShown(d);
    setLog((l) => mark(l, week, d, on));
    saving.current++;
    try {
      if (!(await setDay(week, d, on)).ok) throw new Error("not saved");
    } catch {
      setLog((l) => mark(l, week, d, !on));
      setError(`${DAYS[d].name} wasn't saved. Check your signal and try again, or reload and log in.`);
    } finally {
      saving.current--;
    }
  }

  const done = DAYS.map((_, d) => went(log, week, d));
  const total = Array.from({ length: WEEKS * 5 }, (_, i) => went(log, Math.floor(i / 5), i % 5)).filter(Boolean).length;
  const shown = DAYS[day];

  return (
    <main>
      <header className="band hero">
        <div className="in">
          <div className="top">
            <h1>2027 gym plan</h1>
            <dl className="stats">
              <div><dt>this week</dt><dd>{done.filter(Boolean).length}/5</dd></div>
              <div><dt>day streak</dt><dd>{streakOf(log, today)}</dd></div>
              <div><dt>days this year</dt><dd>{total}</dd></div>
            </dl>
          </div>
          <Barbell done={done} />
        </div>
      </header>
      <div className="floor" />

      <section className="band">
        <div className="in cols">
          <div>
            <div className="weeknav">
              <h2 ref={heading}>Week {week + 1}: {weekLabel(week)}</h2>
              <button type="button" aria-label="Previous week" disabled={week === 0} onClick={() => setWeek(week - 1)}>←</button>
              <button type="button" onClick={() => goTo(today)}>Now</button>
              <button type="button" aria-label="Next week" disabled={week === WEEKS - 1} onClick={() => setWeek(week + 1)}>→</button>
            </div>
            <p className="dim">{phaseFor(week)}</p>
            {error && <div className="error" role="alert">{error}</div>}
            {DAYS.map((d, i) => {
              const date = dateOf(week, i);
              const missed = !done[i] && date < today;
              return (
                <div key={d.key} className={`day ${d.key}`}>
                  <label>
                    <input type="checkbox" checked={done[i]} onChange={(e) => check(i, e.target.checked)} aria-label={`I went to the gym on ${d.name}, ${label(week, i)}`} />
                  </label>
                  <button type="button" aria-pressed={i === day} onClick={() => setDayShown(i)}>
                    <b>{d.name}, {label(week, i)}</b>
                    <span>{d.focus}</span>
                    <i className={date === today ? "now" : missed ? "missed" : ""}>{date === today ? "Today" : done[i] ? "Done" : missed ? "Missed" : ""}</i>
                  </button>
                </div>
              );
            })}
          </div>
          <div>
            <h2>{shown.name} workout</h2>
            <table className="work">
              <thead><tr><th>Exercise</th><th>Sets × reps</th></tr></thead>
              <tbody>{shown.exercises.map(([name, sets, reps]) => <tr key={name}><td>{name}</td><td>{setsFor(week, sets)} × {reps}</td></tr>)}</tbody>
            </table>
            <p><b>Recovery:</b> {shown.recovery[0]}, then {shown.recovery[1][0].toLowerCase() + shown.recovery[1].slice(1)}.</p>
            <p className="dim">Rest 90 seconds on the first two lifts and 60 seconds on the rest. If a machine is taken, use any machine that moves the same way.</p>
          </div>
        </div>
      </section>

      <section className="band soft">
        <div className="in">
          <h2>The whole year</h2>
          <p className="dim">Filled squares are days you went. A red dash is a missed day. Tap a week to open it.</p>
          <div className="year">
            {[0, 1, 2, 3].map((quarter) => (
              <div key={quarter}>
                {Array.from({ length: 13 }, (_, n) => quarter * 13 + n).map((w) => (
                  <button key={w} type="button" aria-current={w === week} onClick={() => { setWeek(w); heading.current?.scrollIntoView({ block: "center" }); }}
                    aria-label={`Week of ${label(w, 0)}, ${DAYS.filter((_, i) => went(log, w, i)).length} of 5 days`}>
                    <span>{label(w, 0)}</span>
                    {DAYS.map((d, i) => <i key={d.key} className={`${d.key} ${went(log, w, i) ? "on" : dateOf(w, i) < today ? "no" : ""}`} />)}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
