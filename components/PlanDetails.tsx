import { DAYS } from "@/lib/gym";

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <table>
      <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
    </table>
  );
}

export function PlanDetails() {
  return (
    <section className="band">
      <div className="in plan">
        <details>
          <summary>Drinks</summary>
          <Table head={["Day", "C4 Sport", "Creatine"]} rows={[["Mon–Fri", "1 scoop", "1 scoop (5 g)"], ["Sat–Sun", "None", "1 scoop (5 g)"]]} />
          <ul>
            <li>On gym days, mix both in 10–12 oz of water, 20–30 minutes before lifting. On weekends, take creatine any time.</li>
            <li>No creatine loading phase. If you miss a day, take the normal scoop the next day, not two.</li>
            <li>Use half a scoop of C4 for the first two or three sessions. Never double up: one scoop has 135 mg of caffeine, and the usual adult limit is 400 mg a day from all sources.</li>
            <li>Training within about 8 hours of bedtime? Skip the C4 and take creatine in water.</li>
            <li>Tingling skin is a normal effect of beta-alanine.</li>
            <li><b>Check with a doctor or pharmacist first</b> if you take any medication or have a heart, blood pressure, kidney, liver, thyroid, diabetes, anxiety or seizure condition. Don&apos;t use C4 with nitrates or PDE-5 inhibitors.</li>
          </ul>
        </details>
        <details>
          <summary>Your 2 to 3 hours</summary>
          <Table head={["In this order (min)", "2 hr", "2.5 hr", "3 hr"]} rows={[
            ["Warm-up", "10", "10", "10"],
            ["Lifting", "55", "60", "70"],
            ["Easy cardio", "10", "15", "25"],
            ["Massage chair", "15", "15", "15"],
            ["CryoLounge", "15", "15", "15"],
            ["The day's extra", "–", "20", "30"],
            ["Shower and leave", "15", "15", "15"]]} />
          <ul>
            <li>Finish your pre-workout drink 20–30 minutes before you start.</li>
            <li><b>Chairs before water:</b> you sit in both chairs dressed, so do them before the hot tub, sauna or plunge.</li>
            <li><b>Chair taken?</b> Swap the order. Do the day&apos;s extra or your cardio first.</li>
            <li><b>Only have 90 minutes?</b> Skip the cardio and pick one chair.</li>
            <li>Stop lifting at 75 minutes, even with sets left. Put extra time into cardio, stretching or recovery.</li>
          </ul>
        </details>
        <details>
          <summary>Recovery</summary>
          <p><b>Every day:</b> massage chair, 15 min, and CryoLounge, 15 min. Then the day&apos;s extra if you have time:</p>
          <Table head={["Day", "The day's extra"]} rows={DAYS.map((d) => [d.name, d.extra])} />
          <ul>
            <li><b>CryoLounge:</b> use heat on the muscles you just trained, and cold on sore spots if it feels good.</li>
            <li><b>Cold plunge once a week:</b> plunging within about 15 minutes of lifting may slightly reduce muscle growth. If size is your main goal, move Friday&apos;s plunge to Saturday.</li>
            <li>Drink a bottle of water before any heat, and get out right away if you feel dizzy, sick or your heart is pounding.</li>
            <li>Ease into the cold plunge, don&apos;t dunk your head, and don&apos;t do it alone.</li>
            <li><b>Ask a doctor first</b> about hot or cold plunges, the sauna or compression boots if you have a heart, blood pressure or circulation condition, or have had a blood clot.</li>
            <li>Recovery perks vary by EōS gym, so ask the front desk what yours has.</li>
          </ul>
        </details>
        <details>
          <summary>First 12 weeks</summary>
          <Table head={["Weeks", "Dates", "What to do"]} rows={[
            ["1–2", "Jan 4–15", "2 sets of everything, stopping 3–4 reps before failure"],
            ["3–6", "Jan 18–Feb 12", "Full sets, stopping 1–3 reps before failure"],
            ["7", "Feb 15–19", "Easy week: 2 sets of everything, same weights"],
            ["8–12", "Feb 22–Mar 26", "Full sets, keep adding weight"]]} />
          <ul>
            <li><b>When to add weight:</b> once you hit the top of the rep range on every set, go up by the smallest step next time.</li>
            <li><b>Missed a day:</b> pick up with the next workout. Don&apos;t cram two into one visit.</li>
            <li><b>Sharp or joint pain:</b> stop that exercise and swap it. Normal muscle soreness is fine.</li>
            <li><b>Week 1:</b> book the complimentary personal training session to set up your machines, and do your first Evolt body scan.</li>
            <li><b>Reorder:</b> C4 Sport by February 8, creatine by the end of March.</li>
          </ul>
        </details>
        <p className="dim">General training guidelines, not medical advice. Go by the label on your tub.</p>
      </div>
    </section>
  );
}
