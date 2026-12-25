/**
 * Original vector art: a 1960s two-door coupe at sunset. Pure SVG using the theme colours
 * (works in light and dark), no photo and no licence needed.
 */
export function VintageCarArt({ className }: { className?: string }): JSX.Element {
  return (
    <svg
      viewBox="0 0 640 380"
      role="img"
      aria-label="Illustration of a classic two-door coupe at sunset"
      className={className}
    >
      <defs>
        <linearGradient id="vc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="hsl(var(--accent))" stopOpacity="0.35" />
          <stop offset="1" stopColor="hsl(var(--primary))" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id="vc-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="hsl(var(--primary))" />
          <stop offset="1" stopColor="hsl(var(--primaryHover))" />
        </linearGradient>
        <linearGradient id="vc-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#cfe3ee" />
          <stop offset="1" stopColor="#7fa1b4" />
        </linearGradient>
      </defs>

      <rect x="8" y="8" width="624" height="364" rx="28" fill="url(#vc-sky)" />
      <circle cx="470" cy="120" r="78" fill="hsl(var(--accent))" opacity="0.55" />
      <circle cx="470" cy="120" r="54" fill="hsl(var(--accent))" opacity="0.7" />
      {/* distant hills */}
      <path
        d="M8 270 Q110 205 220 250 T430 240 T632 262 V300 H8 Z"
        fill="hsl(var(--header-bg))"
        opacity="0.16"
      />
      {/* road */}
      <rect
        x="8"
        y="296"
        width="624"
        height="76"
        rx="0"
        fill="hsl(var(--header-bg))"
        opacity="0.88"
      />
      <path
        d="M30 334 H110 M170 334 H250 M310 334 H390 M450 334 H530 M590 334 H620"
        stroke="hsl(var(--accent))"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* shadow */}
      <ellipse cx="320" cy="304" rx="235" ry="12" fill="#000" opacity="0.28" />

      {/* body */}
      <path
        d="M70 270 V232 Q70 216 90 211 L168 196 Q196 150 252 138 L388 138 Q440 142 470 184 L548 198 Q584 206 588 234 V270 Z"
        fill="url(#vc-body)"
      />
      {/* cabin glass */}
      <path
        d="M210 190 Q230 160 266 154 L316 154 L316 190 Z M330 154 L392 154 Q426 158 448 190 L330 190 Z"
        fill="url(#vc-glass)"
      />
      {/* chrome strip and door line */}
      <path d="M96 226 H574" stroke="#f4efe6" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
      <path d="M322 156 V252" stroke="#000" strokeWidth="2" opacity="0.25" />
      {/* lights and bumpers */}
      <circle cx="560" cy="214" r="13" fill="#fff6d6" stroke="#f4efe6" strokeWidth="4" />
      <rect x="62" y="258" width="530" height="9" rx="4.5" fill="#f4efe6" />
      <rect x="72" y="214" width="14" height="18" rx="4" fill="#9b1c1c" />

      {/* wheels */}
      {[170, 486].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="274" r="46" fill="hsl(var(--header-bg))" />
          <circle cx={cx} cy="274" r="36" fill="#1a1a1a" />
          <circle cx={cx} cy="274" r="23" fill="#e9e4da" />
          <circle cx={cx} cy="274" r="9" fill="hsl(var(--header-bg))" />
          <path
            d={`M${cx} 251 V297 M${cx - 23} 274 H${cx + 23} M${cx - 16} 258 L${cx + 16} 290 M${cx + 16} 258 L${cx - 16} 290`}
            stroke="#b9b2a4"
            strokeWidth="2.5"
          />
        </g>
      ))}
    </svg>
  );
}
