"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { saveDay, setDay } from "@/app/actions";
import { ALL_DAYS, DAYS, dateOf, gymDayFor, label, mark, monthName, percent, phaseFor, rowsFor, setsFor, statsOf, todayIn, went, type DayEdits, type Edits } from "@/lib/gym";
import { Exercises, type Draft } from "./Exercises";

const MONTHS = Array.from({ length: 12 }, (_, m) => ALL_DAYS.filter((d) => Number(d.date.slice(5, 7)) === m + 1));

export function GymBoard({ saved, savedEdits, serverToday, children }: { saved: string; savedEdits: Edits; serverToday: string; children: React.ReactNode }) {
  const router = useRouter();
  const [log, setLog] = useState(saved);
  const [edits, setEdits] = useState(savedEdits);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({}); // unsaved changes, kept while looking at other days
  const [today, setToday] = useState(serverToday);
  const [picked, setPicked] = useState(() => gymDayFor(serverToday));
  const [error, setError] = useState("");
  const saving = useRef(0);
  const shownFor = useRef(serverToday);

  useEffect(() => { if (!saving.current) setLog(saved); }, [saved]);
  useEffect(() => { if (!saving.current) setEdits(savedEdits); }, [savedEdits]);

  // Follow this device's date, and pick up checks made on another device when the page is reopened.
  useEffect(() => {
    const tick = () => {
      const now = todayIn();
      if (now === shownFor.current) return;
      shownFor.current = now;
      setToday(now);
      setPicked(gymDayFor(now));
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

  async function check(week: number, day: number, on: boolean) {
    setError("");
    setPicked({ week, day, date: dateOf(week, day) });
    setLog((l) => mark(l, week, day, on));
    saving.current++;
    try {
      if (!(await setDay(week, day, on)).ok) throw new Error("not saved");
    } catch {
      setLog((l) => mark(l, week, day, !on));
      setError(`${label(week, day)} wasn't saved. Check your signal and try again, or reload and log in.`);
    } finally {
      saving.current--;
    }
  }

  async function saveExercises(day: number, next: DayEdits) {
    setError("");
    saving.current++;
    let full = false;
    try {
      const result = await saveDay(day, next);
      full = Boolean(result.full);
      if (!result.ok) throw new Error("not saved");
      setEdits((e) => ({ ...e, [DAYS[day].key]: next }));
      setDrafts(({ [DAYS[day].key]: _, ...rest }) => rest);
    } catch {
      setError(full ? "That's more text than the plan can hold. Shorten some exercise names and save again." : "Your changes weren't saved. Check your signal and save again, or reload and log in.");
    } finally {
      saving.current--;
    }
  }

  const s = statsOf(log, today);
  const plan = DAYS[picked.day];
  const dayEdits = edits[plan.key] ?? {};
  const ownSets = Object.values(dayEdits).some((e) => e.sets);
  const pickedDone = went(log, picked.week, picked.day);

  return (
    <>
      <main>
        <header className="band">
          <div className="in wide">
            <div className="top">
              <h1>2027 gym plan</h1>
              <dl className="stats">
                <div><dt>{s.year.went} of {s.year.of} days</dt><dd>{percent(s.year)}</dd></div>
                <div><dt>attendance so far</dt><dd>{percent(s.soFar)}</dd></div>
                <div><dt>day streak</dt><dd>{s.streak}</dd></div>
              </dl>
            </div>
            <div className="meter" aria-hidden><i style={{ width: `${(s.year.went / s.year.of) * 100}%` }} /></div>
          </div>
        </header>
        <div className="floor" />

        <section className="band" aria-label="Gym days of 2027">
          <div className="in wide wall">
            {MONTHS.map((days) => {
              const count = { went: days.filter((d) => went(log, d.week, d.day)).length, of: days.length };
              return (
                <div key={days[0].date} className="month">
                  <h3>{monthName(days[0].date)} <span>{count.went}/{count.of} · {percent(count)}</span></h3>
                  <div className="boxes">
                    {days.map(({ week, day, date }, i) => {
                      const on = went(log, week, day);
                      const missed = !on && date < today;
                      const state = `${date === today ? " today" : ""}${missed ? " missed" : ""}${date === picked.date && date !== today ? " picked" : ""}`;
                      return (
                        <label key={date} className={`box ${DAYS[day].key}${state}`} style={i ? undefined : { gridColumnStart: day + 1 }}>
                          <input type="checkbox" checked={on} onChange={(e) => check(week, day, e.target.checked)}
                            aria-label={`${DAYS[day].name}, ${label(week, day)}${date === today ? ", today" : missed ? ", missed" : ""}`} />
                          <span aria-hidden>{Number(date.slice(8))}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="band soft">
          <div className="in wide cols">
            <div>
              <h2>Your numbers</h2>
              <dl className="facts">
                <div><dt>This week, {s.week.went} of {s.week.of}</dt><dd>{percent(s.week)}</dd></div>
                <div><dt>{s.monthName}, {s.month.went} of {s.month.of}</dt><dd>{percent(s.month)}</dd></div>
                <div><dt>Best streak</dt><dd>{s.best}</dd></div>
                <div><dt>Days missed</dt><dd>{s.missed}</dd></div>
                <div><dt>Boxes left to check</dt><dd>{s.year.of - s.year.went}</dd></div>
                <div><dt>Best possible finish</dt><dd>{percent({ went: s.year.of - s.missed, of: s.year.of })}</dd></div>
              </dl>
            </div>
            <div>
              <h2>Attendance by weekday</h2>
              <ul className="bars">
                {DAYS.map((d, i) => (
                  <li key={d.key} className={d.key}>
                    <span>{d.name}</span>
                    <div className="meter" aria-hidden><i style={{ width: `${s.weekdays[i].of ? (s.weekdays[i].went / s.weekdays[i].of) * 100 : 0}%` }} /></div>
                    <span>{percent(s.weekdays[i])} {s.weekdays[i].of > 0 && <small>{s.weekdays[i].went}/{s.weekdays[i].of}</small>}</span>
                  </li>
                ))}
              </ul>
              <p className="dim">{s.soFar.of ? "Counts gym days up to today." : "Fills in once your first day, January 4, is due."}</p>
            </div>
          </div>
        </section>

        <section className="band workout" id="workout">
          <div className="in">
            <div className="title">
              <h2>{plan.name} workout</h2>
              {!drafts[plan.key] && (
                <button type="button" className="pencil" aria-label={`Edit ${plan.name} workout`} title="Edit" onClick={() => {
                  const rows = rowsFor(plan, dayEdits, picked.week);
                  setDrafts({ ...drafts, [plan.key]: { rows, start: rows, base: dayEdits } });
                }}>
                  <svg viewBox="0 0 24 24" aria-hidden><path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5 4 20zM14 6.5l3 3" /></svg>
                </button>
              )}
            </div>
            <div className="tabs">
              {DAYS.map((d, i) => (
                <button key={d.key} type="button" aria-pressed={i === picked.day} aria-label={d.name} onClick={() => setPicked({ week: picked.week, day: i, date: dateOf(picked.week, i) })}>{d.name.slice(0, 3)}</button>
              ))}
            </div>
            <p><b>{plan.focus}.</b> Week {picked.week + 1}: {phaseFor(picked.week)}{ownSets && setsFor(picked.week, 3) === 2 ? " Sets you typed in stay as you set them." : ""}</p>
            <Exercises key={plan.key} day={plan} week={picked.week} edits={dayEdits} draft={drafts[plan.key]}
              setDraft={(d) => setDrafts(d ? { ...drafts, [plan.key]: d } : Object.fromEntries(Object.entries(drafts).filter(([k]) => k !== plan.key)))}
              save={(next) => saveExercises(picked.day, next)} />
            <p><b>Recovery:</b> massage chair, 15 min, and CryoLounge, 15 min, every day. {plan.extraLine ?? `${plan.name}'s extra: ${plan.extra[0].toLowerCase() + plan.extra.slice(1)}.`}</p>
          </div>
        </section>
        {children}
      </main>

      <div className="checkin">
        {error && <div className="error" role="alert">{error}</div>}
        <div>
          <b>{picked.date === today ? "Today, " : ""}{plan.name}, {label(picked.week, picked.day)}</b>
          <span><a href="#workout">{plan.focus}</a></span>
        </div>
        <button type="button" className={`btn ${pickedDone ? "btn-quiet" : "btn-primary"}`} onClick={() => check(picked.week, picked.day, !pickedDone)}>{pickedDone ? "Undo check" : "Check in"}</button>
      </div>
    </>
  );
}
