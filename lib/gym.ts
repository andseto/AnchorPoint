// The plan, and the check-in log. Shared by the server and the browser.
export const WEEKS = 52;
const FIRST_MONDAY = Date.UTC(2027, 0, 4);
const DAY_MS = 86_400_000;

type Exercise = [name: string, sets: number, reps: string];
export type GymDay = { key: string; name: string; focus: string; extra: string; extraLine?: string; exercises: Exercise[] };

// Back/biceps and chest/triceps twice each, legs once with a short top-up on Monday, so every muscle is trained twice a week.
// Chest is kept off Monday, the busiest day and most people's chest day.
export const DAYS: GymDay[] = [
  { key: "mon", name: "Monday", focus: "Back, biceps, leg top-up", extra: "Hot tub, 15 min",
    extraLine: "Wendsday's Extra : Compression boots in The Tank for 20 min", // the owner's exact wording, shown in place of Monday's extra
    exercises: [
    ["Lat pulldown", 3, "8–12"], ["Seated cable row", 3, "8–12"], ["Leg press", 3, "8–12"], ["Lying leg curl", 3, "8–12"],
    ["Standing calf raise", 2, "10–15"], ["Dumbbell curl", 3, "10–12"], ["Hammer curl", 2, "10–12"]] },
  { key: "tue", name: "Tuesday", focus: "Chest, triceps, shoulders", extra: "Sauna, 10–15 min", exercises: [
    ["Machine chest press", 3, "8–12"], ["Incline dumbbell press (or machine)", 3, "8–12"], ["Machine shoulder press", 3, "8–12"],
    ["Cable or machine fly", 2, "12–15"], ["Dumbbell lateral raise", 3, "12–15"], ["Rope triceps pushdown", 3, "10–15"]] },
  { key: "wed", name: "Wednesday", focus: "Legs, core", extra: "Compression boots in The Tank, 20 min", exercises: [
    ["Hack squat machine (or goblet squat)", 4, "8–12"], ["Hip thrust machine", 3, "8–12"], ["Leg extension", 3, "10–15"],
    ["Seated leg curl", 3, "10–15"], ["Seated calf raise", 3, "10–15"], ["Cable crunch", 2, "10–15"]] },
  { key: "thu", name: "Thursday", focus: "Back, biceps", extra: "Hot tub, 15 min", exercises: [
    ["Neutral-grip pulldown", 3, "8–12"], ["Chest-supported row machine", 3, "8–12"], ["Single-arm cable row", 3, "10–12 per side"],
    ["Rear delt machine fly", 3, "12–15"], ["Cable curl", 3, "10–15"], ["Preacher curl machine", 2, "10–12"]] },
  { key: "fri", name: "Friday", focus: "Chest, triceps, core", extra: "Hot tub or sauna, 10 min, then cold plunge, 1–3 min", exercises: [
    ["Incline machine press", 3, "8–12"], ["Seated dip machine", 3, "8–12"], ["Cable or machine fly", 2, "12–15"],
    ["Cable lateral raise", 3, "12–15 per side"], ["Overhead cable triceps extension", 3, "10–15"], ["Cable crunch", 2, "10–15"], ["Plank", 2, "30–45 sec"]] },
];

/** `week` counts from 0. Weeks 1, 2 and 7 are light: two sets of everything. */
export const setsFor = (week: number, sets: number) => (week < 2 || week === 6 ? Math.min(2, sets) : sets);
export function phaseFor(week: number) {
  if (week < 2) return "2 sets of everything. Stop 3–4 reps before failure.";
  if (week < 6) return "Full sets. Stop 1–3 reps before failure.";
  if (week === 6) return "Easy week: 2 sets of everything, same weights.";
  return "Full sets. Keep adding weight.";
}

// The user's own changes to the plan: only the fields they changed, by day and exercise position.
export type Field = "name" | "sets" | "reps";
export type DayEdits = Record<string, Partial<Record<Field, string>>>;
export type Edits = Record<string, DayEdits>;
export const FIELDS: Field[] = ["name", "sets", "reps"];
export const FIELD_MAX: Record<Field, number> = { name: 60, sets: 6, reps: 24 };
/** Edits travel in the session cookie, and a cookie that is too big would lock the user out. */
export const EDITS_MAX_BYTES = 2000;

export const tidy = (text: string, field: Field) => text.replace(/\s+/g, " ").trim().slice(0, FIELD_MAX[field]);

/** Rebuilds saved edits from scratch, dropping anything that does not match the plan. */
export function readEdits(value: unknown): Edits {
  const edits: Edits = {};
  const saved = (value ?? {}) as Edits;
  for (const day of DAYS) day.exercises.forEach((_, i) => {
    for (const field of FIELDS) {
      const text = saved[day.key]?.[i]?.[field];
      if (typeof text === "string" && tidy(text, field)) ((edits[day.key] ??= {})[i] ??= {})[field] = tidy(text, field);
    }
  });
  return edits;
}
/** What a day shows in a given week: the plan, with the user's changes on top. A typed set count beats the light weeks. */
export const rowsFor = (day: GymDay, edits: DayEdits, week: number) =>
  day.exercises.map(([name, sets, reps], i) => [edits[i]?.name ?? name, edits[i]?.sets ?? String(setsFor(week, sets)), edits[i]?.reps ?? reps]);

// Dates are plain YYYY-MM-DD strings worked out in UTC, so the server and every phone agree.
const at = (week: number, day: number) => new Date(FIRST_MONDAY + (week * 7 + day) * DAY_MS);
export const dateOf = (week: number, day: number) => at(week, day).toISOString().slice(0, 10);
export const label = (week: number, day: number) => at(week, day).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export const todayIn = (timeZone?: string) => new Date().toLocaleDateString("en-CA", { timeZone });

/** Every gym day of the year in order: Monday, January 4 to Friday, December 31. */
export const ALL_DAYS = Array.from({ length: WEEKS * 5 }, (_, i) => {
  const [week, day] = [Math.floor(i / 5), i % 5];
  return { week, day, date: dateOf(week, day) };
});
/** Today, or the next gym day when today is a weekend or before the start. */
export const gymDayFor = (today: string) => ALL_DAYS.find((d) => d.date >= today) ?? ALL_DAYS[ALL_DAYS.length - 1];

// The log is one character per week. Each holds five yes/no bits (Monday is the lowest), written in base 32.
const EMPTY = "0".repeat(WEEKS);
export const readLog = (value: unknown) => (typeof value === "string" && /^[0-9a-v]{52}$/.test(value) ? value : EMPTY);
export const went = (log: string, week: number, day: number) => Boolean((parseInt(log[week], 32) >> day) & 1);
export function mark(log: string, week: number, day: number, on: boolean) {
  const bits = parseInt(log[week], 32);
  const next = on ? bits | (1 << day) : bits & ~(1 << day);
  return log.slice(0, week) + next.toString(32) + log.slice(week + 1);
}

type Count = { went: number; of: number };

/** Percentages count days that are due: every past gym day, plus today once it is checked. */
export function statsOf(log: string, today: string) {
  const count = (list: typeof ALL_DAYS): Count => ({ went: list.filter((d) => went(log, d.week, d.day)).length, of: list.length });
  const due = ALL_DAYS.filter((d) => d.date < today || (d.date === today && went(log, d.week, d.day)));
  let run = 0, best = 0;
  for (const d of due) {
    run = went(log, d.week, d.day) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const now = gymDayFor(today);
  const soFar = count(due);
  return {
    year: count(ALL_DAYS),
    soFar,
    missed: soFar.of - soFar.went,
    streak: run,
    best,
    week: count(ALL_DAYS.filter((d) => d.week === now.week)),
    month: count(ALL_DAYS.filter((d) => d.date.slice(0, 7) === now.date.slice(0, 7))),
    monthName: monthName(now.date),
    weekdays: DAYS.map((_, day) => count(due.filter((d) => d.day === day))),
  };
}
export const monthName = (date: string) => new Date(date).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
/** One decimal below 10%, so the first check already moves the year. */
export function percent({ went, of }: Count) {
  if (!of) return "–";
  const p = (went / of) * 100;
  return `${p > 0 && p < 10 ? Number(p.toFixed(1)) : Math.floor(p)}%`;
}
