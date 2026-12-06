"use client";

import { useEffect, useRef, useState } from "react";
import { money, signed } from "@/lib/format";

/** Rolls from the previous amount to the new one. The server renders the real value. */
export function CountUp({ cents, sign = false }: { cents: number; sign?: boolean }) {
  const [shown, setShown] = useState(cents);
  const from = useRef(0);
  useEffect(() => {
    const start = from.current;
    from.current = cents;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(cents);
    let frame = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - t0) / 900));
      setShown(Math.round(start + (cents - start) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); from.current = start; };
  }, [cents]);
  return <>{sign ? signed(shown) : money(shown)}</>;
}
