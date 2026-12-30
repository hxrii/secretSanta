/** The gift illustration. It wears the theme: the primary colour on the box, the secondary on the ribbon. */
export function Present({ state }: { state: "waiting" | "ready" | "open" }) {
  return (
    <div className="present" data-state={state} aria-hidden="true">
      <svg viewBox="0 0 220 220">
        <defs>
          <linearGradient id="gift-front" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".26" />
            <stop offset=".42" stopColor="#fff" stopOpacity=".02" />
            <stop offset="1" stopColor="#000" stopOpacity=".42" />
          </linearGradient>
          <linearGradient id="gift-satin" x1="0" x2="1">
            <stop offset="0" stopColor="#000" stopOpacity=".28" />
            <stop offset=".35" stopColor="#fff" stopOpacity=".4" />
            <stop offset="1" stopColor="#000" stopOpacity=".25" />
          </linearGradient>
          <radialGradient id="gift-inside" cx=".5" cy="1" r=".9">
            <stop offset="0" stopColor="#fff" stopOpacity=".9" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <pattern id="gift-paper" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
            <path d="M6 2v8M2 6h8M3.2 3.2l5.6 5.6M8.800 3.200 3.200 8.800" stroke="#fff" strokeOpacity=".2" strokeWidth="1" strokeLinecap="round" />
            <circle cx="19" cy="19" r="1.300" fill="#fff" fillOpacity=".2" />
          </pattern>
          <clipPath id="gift-body"><rect x="38" y="104" width="144" height="92" rx="9" /></clipPath>
        </defs>
        <ellipse className="ground" cx="110" cy="200" rx="84" ry="9" />
        <g className="floats">
          <path className="beam" d="M52 104 22 18h176l-30 86Z" fill="url(#gift-inside)" />
          <g clipPath="url(#gift-body)">
            <rect className="paper" x="38" y="104" width="144" height="92" />
            <rect x="38" y="104" width="144" height="92" fill="url(#gift-paper)" />
            <rect className="ribbon" x="100" y="104" width="20" height="92" />
            <rect x="100" y="104" width="20" height="92" fill="url(#gift-satin)" />
            <rect x="38" y="104" width="144" height="92" fill="url(#gift-front)" />
            <path d="M38 104h144v9H38Z" fill="#000" opacity=".28" />
          </g>
          <g className="lid">
            <rect className="paper light" x="29" y="78" width="162" height="32" rx="8" />
            <rect x="29" y="78" width="162" height="32" rx="8" fill="url(#gift-paper)" />
            <rect className="ribbon" x="99" y="78" width="22" height="32" />
            <rect x="99" y="78" width="22" height="32" fill="url(#gift-satin)" />
            <rect x="29" y="78" width="162" height="32" rx="8" fill="url(#gift-front)" />
            <g className="ribbon">
              <path d="M108 78C92 84 70 92 58 88c6-2 8-7 6-11 14 4 30 2 44 1Z" opacity=".8" />
              <path d="M112 78c16 6 38 14 50 10-6-2-8-7-6-11-14 4-30 2-44 1Z" opacity=".8" />
              <path d="M110 76C84 80 52 70 50 48c-1-15 13-22 28-15 16 8 27 26 32 43Z" />
              <path d="M110 76c26 4 58-6 60-28 1-15-13-22-28-15-16 8-27 26-32 43Z" />
            </g>
            <path d="M106 72C90 70 68 64 65 50c-1-8 6-11 14-7 12 6 21 17 27 29ZM114 72c16-2 38-8 41-22 1-8-6-11-14-7-12 6-21 17-27 29Z" fill="#000" opacity=".3" />
            <path d="M56 46c4-9 12-11 20-7M164 46c-4-9-12-11-20-7" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" />
            <rect className="ribbon" x="99" y="64" width="22" height="18" rx="7" />
            <rect x="99" y="64" width="22" height="18" rx="7" fill="url(#gift-satin)" />
          </g>
        </g>
        <g className="glints">
          <path d="M30 70l2.500 7 7 2.500-7 2.500-2.500 7-2.500-7-7-2.500 7-2.500Z" />
          <path d="M194 48l2 5.500 5.500 2-5.500 2-2 5.500-2-5.500-5.500-2 5.500-2Z" />
          <path d="M178 22l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500Z" />
        </g>
      </svg>
    </div>
  );
}
