import { DAYS } from "@/lib/gym";

const HEIGHTS = [112, 112, 102, 92, 80];

/** Each checked day slides a pair of plates onto the bar. */
export function Barbell({ done }: { done: boolean[] }) {
  return (
    <svg className="barbell" viewBox="0 0 400 128" role="img" aria-label={`Barbell loaded with ${done.filter(Boolean).length} of 5 pairs of plates`}>
      <rect x="6" y="61" width="388" height="10" rx="5" className="steel" />
      <rect x="124" y="54" width="8" height="24" rx="2" className="steel" />
      <rect x="268" y="54" width="8" height="24" rx="2" className="steel" />
      {DAYS.flatMap((d, i) => [-1, 1].map((side) => {
        const x = side < 0 ? 122 - (i + 1) * 21 : 278 + i * 21;
        const box = { x: x + 1, y: 66 - HEIGHTS[i] / 2, width: 19, height: HEIGHTS[i], rx: 5 };
        return (
          <g key={d.key + side} className={d.key}>
            <rect {...box} className="slot" />
            <g className="plate" style={done[i] ? undefined : { opacity: 0, transform: `translateX(${side * 50}px)` }}>
              <rect {...box} className="disc" />
              <rect x={side < 0 ? x + 1 : x + 14} y={box.y + 5} width="6" height={box.height - 10} rx="3" className="shade" />
            </g>
          </g>
        );
      }))}
    </svg>
  );
}
