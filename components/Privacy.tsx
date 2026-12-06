"use client";

import { useEffect, useState } from "react";

/** Blurs every amount, for using the dashboard in public. The choice is remembered on this device. */
export function Privacy() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => { try { setHidden(localStorage.getItem("ap-private") === "1"); } catch {} }, []);
  useEffect(() => { document.documentElement.classList.toggle("private", hidden); }, [hidden]);
  const toggle = () => setHidden((h) => { try { localStorage.setItem("ap-private", h ? "0" : "1"); } catch {} return !h; });
  return (
    <button type="button" className="privacy" onClick={toggle} aria-pressed={hidden}>
      <svg viewBox="0 0 24 24" aria-hidden><path d={hidden ? "M3 3l18 18M10 6a10 10 0 0 1 12 6 12 12 0 0 1-3 4M6 8a13 13 0 0 0-4 4c3 7 10 8 14 5" : "M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"} /></svg>
      <span>{hidden ? "Show amounts" : "Hide amounts"}</span>
    </button>
  );
}
