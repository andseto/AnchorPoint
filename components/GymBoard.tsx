"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { setDay } from "@/app/actions";
import { ALL_DAYS, DAYS, dateOf, gymDayFor, label, mark, monthName, percent, phaseFor, setsFor, statsOf, todayIn, went } from "@/lib/gym";

const MONTHS = Array.from({ length: 12 }, (_, m) => ALL_DAYS.filter((d) => Number(d.date.slice(5, 7)) === m + 1));

export function GymBoard({ saved, serverToday, children }: { saved: string; serverToday: string; children: React.ReactNode }) {
  const router = useRouter();
  const [log, setLog] = useState(saved);
  const [today, setToday] = useState(serverToday);
  const [picked, setPicked] = useState(() => gymDayFor(serverToday));
  const [error, setError] = useState("");
  const saving = useRef(0);
  const shownFor = useRef(serverToday);

  useEffect(() => { if (!saving.current) setLog(saved); }, [saved]);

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

  const s = statsOf(log, today);
  const plan = DAYS[picked.day];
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
            <h2>{plan.name} workout</h2>
            <div className="tabs">
              {DAYS.map((d, i) => (
                <button key={d.key} type="button" aria-pressed={i === picked.day} aria-label={d.name} onClick={() => setPicked({ week: picked.week, day: i, date: dateOf(picked.week, i) })}>{d.name.slice(0, 3)}</button>
              ))}
            </div>
            <p><b>{plan.focus}.</b> Week {picked.week + 1}: {phaseFor(picked.week)}</p>
            <table className="work">
              <thead><tr><th>Exercise</th><th>Sets × reps</th></tr></thead>
              <tbody>{plan.exercises.map(([name, sets, reps]) => <tr key={name}><td>{name}</td><td>{setsFor(picked.week, sets)} × {reps}</td></tr>)}</tbody>
            </table>
            <p><b>Recovery:</b> massage chair, 15 min, and CryoLounge, 15 min, every day. {plan.name}&apos;s extra: {plan.extra[0].toLowerCase() + plan.extra.slice(1)}.</p>
            <p className="dim">Rest 2 minutes on the first two lifts and 60 to 90 seconds on the rest. If a machine is taken, use any machine that moves the same way.</p>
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
