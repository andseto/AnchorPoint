// The plan, and the check-in log. Shared by the server and the browser.
export const WEEKS = 52;
const FIRST_MONDAY = Date.UTC(2027, 0, 4);
const DAY_MS = 86_400_000;

type Exercise = [name: string, sets: number, reps: string];
export type GymDay = { key: string; name: string; focus: string; recovery: [string, string]; exercises: Exercise[] };

export const DAYS: GymDay[] = [
  { key: "mon", name: "Monday", focus: "Push: chest, shoulders, triceps", recovery: ["Hot tub, 10–15 min", "Massage chair, 15 min"], exercises: [
    ["Machine chest press", 3, "8–12"], ["Incline dumbbell press (or machine)", 3, "8–12"], ["Machine shoulder press", 3, "8–12"],
    ["Cable or machine fly", 2, "12–15"], ["Dumbbell lateral raise", 2, "12–15"], ["Rope triceps pushdown", 3, "10–15"]] },
  { key: "tue", name: "Tuesday", focus: "Pull: back, biceps", recovery: ["CryoLounge chair on heat, 15 min", "Massage gun and stretching in The Tank, 10–15 min"], exercises: [
    ["Lat pulldown", 3, "8–12"], ["Seated cable row", 3, "8–12"], ["Single-arm cable row", 2, "10–12 per side"],
    ["Rear delt machine fly", 3, "12–15"], ["Dumbbell curl", 3, "10–12"], ["Hammer curl", 2, "10–12"]] },
  { key: "wed", name: "Wednesday", focus: "Legs, front focus", recovery: ["Compression boots in The Tank, 20 min", "Hot tub, 10–15 min"], exercises: [
    ["Leg press", 4, "8–12"], ["Hack squat machine (or goblet squat)", 3, "8–12"], ["Leg extension", 3, "10–15"],
    ["Seated leg curl", 3, "10–15"], ["Standing calf raise", 3, "10–15"]] },
  { key: "thu", name: "Thursday", focus: "Full upper body", recovery: ["Sauna, 10–15 min", "Massage chair, 15 min"], exercises: [
    ["Incline machine press", 3, "8–12"], ["Neutral-grip pulldown", 3, "8–12"], ["Chest-supported row machine", 3, "8–12"],
    ["Cable lateral raise", 3, "12–15 per side"], ["Overhead cable triceps extension", 2, "10–15"], ["Cable curl", 2, "10–15"]] },
  { key: "fri", name: "Friday", focus: "Glutes, hamstrings, core", recovery: ["Hot tub or sauna, 10 min", "Cold plunge, 1–3 min, then massage chair, 15 min"], exercises: [
    ["Hip thrust machine", 4, "8–12"], ["Dumbbell split squat", 3, "8–10 per side"], ["Lying leg curl", 3, "8–12"],
    ["Hip abduction machine", 2, "12–15"], ["Cable crunch", 2, "10–15"], ["Plank", 2, "30–45 sec"]] },
];

/** `week` counts from 0. Weeks 1, 2 and 7 are light: two sets of everything. */
export const setsFor = (week: number, sets: number) => (week < 2 || week === 6 ? Math.min(2, sets) : sets);
export function phaseFor(week: number) {
  if (week < 2) return "2 sets of everything. Stop 3–4 reps before failure.";
  if (week < 6) return "Full sets. Stop 1–3 reps before failure.";
  if (week === 6) return "Easy week: 2 sets of everything, same weights.";
  return "Full sets. Keep adding weight.";
}

// Dates are plain YYYY-MM-DD strings worked out in UTC, so the server and every phone agree.
const at = (week: number, day: number) => new Date(FIRST_MONDAY + (week * 7 + day) * DAY_MS);
export const dateOf = (week: number, day: number) => at(week, day).toISOString().slice(0, 10);
export const label = (week: number, day: number) => at(week, day).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export function weekLabel(week: number) {
  const [a, b] = [at(week, 0), at(week, 4)];
  return `${label(week, 0)}–${a.getUTCMonth() === b.getUTCMonth() ? b.getUTCDate() : label(week, 4)}`;
}
export const todayIn = (timeZone?: string) => new Date().toLocaleDateString("en-CA", { timeZone });
export const weekOf = (date: string) => Math.min(WEEKS - 1, Math.max(0, Math.floor((Date.parse(date) - FIRST_MONDAY) / (7 * DAY_MS))));
/** 0 to 4 for Monday to Friday; weekends show Monday. */
export function dayOf(date: string) {
  const d = new Date(date).getUTCDay();
  return d >= 1 && d <= 5 ? d - 1 : 0;
}

// The log is one character per week. Each holds five yes/no bits (Monday is the lowest), written in base 32.
const EMPTY = "0".repeat(WEEKS);
export const readLog = (value: unknown) => (typeof value === "string" && /^[0-9a-v]{52}$/.test(value) ? value : EMPTY);
export const went = (log: string, week: number, day: number) => Boolean((parseInt(log[week], 32) >> day) & 1);
export function mark(log: string, week: number, day: number, on: boolean) {
  const bits = parseInt(log[week], 32);
  const next = on ? bits | (1 << day) : bits & ~(1 << day);
  return log.slice(0, week) + next.toString(32) + log.slice(week + 1);
}

/** Gym days in a row up to today. Today only counts once it is checked, and does not break the streak before that. */
export function streakOf(log: string, today: string) {
  let streak = 0;
  for (let i = WEEKS * 5 - 1; i >= 0; i--) {
    const [week, day] = [Math.floor(i / 5), i % 5];
    const date = dateOf(week, day);
    if (date > today) continue;
    if (went(log, week, day)) streak++;
    else if (date !== today) break;
  }
  return streak;
}
