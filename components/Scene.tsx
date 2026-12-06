/** Backdrop: glossy rings for the glass in front to blur and bend. */
export function Scene() {
  return (
    <div className="scene" aria-hidden>
      <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="chrome" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".95" />
            <stop offset=".22" stopColor="#9fc4ff" stopOpacity=".35" />
            <stop offset=".48" stopColor="#1d2540" stopOpacity=".55" />
            <stop offset=".7" stopColor="#ffd2b0" stopOpacity=".75" />
            <stop offset="1" stopColor="#fff" stopOpacity=".25" />
          </linearGradient>
        </defs>
        <g fill="none" stroke="url(#chrome)">
          <ellipse className="ribbon r1" cx="1220" cy="260" rx="520" ry="190" strokeWidth="58" transform="rotate(-28 1220 260)" />
          <ellipse className="ribbon r2" cx="330" cy="790" rx="430" ry="170" strokeWidth="40" transform="rotate(24 330 790)" />
          <ellipse className="ribbon r3" cx="860" cy="560" rx="640" ry="110" strokeWidth="9" transform="rotate(-12 860 560)" />
        </g>
      </svg>
    </div>
  );
}
