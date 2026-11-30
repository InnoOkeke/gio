import type { StoryBookId } from '../../logo/stories.js';

/** Hand-crafted SVG scene illustration for each storybook chapter and page. */
export function StoryScene({ bookId, pageIndex }: { bookId: StoryBookId; pageIndex: number }) {
  switch (bookId) {
    case 'lagos-market':
      return (
        <svg viewBox="0 0 360 150" width="100%" className="rounded-[18px] bg-[#e0f4ff] block" aria-hidden="true">
          <rect width="360" height="150" fill="#dff3ff" />
          <circle cx="52" cy="34" r="18" fill="#fbbf24" />
          <path d="M 0 112 Q 90 104 180 112 T 360 112 L 360 150 L 0 150 Z" fill="#38bdf8" />
          <rect x="0" y="96" width="128" height="22" fill="#f5e6c8" />
          <rect x="220" y="96" width="140" height="22" fill="#f5e6c8" />
          {/* Canal bridge (highlighted from page 0 onward) */}
          <rect
            x="122"
            y="102"
            width="104"
            height="12"
            rx="4"
            fill="#b45309"
            stroke="#78350f"
            strokeWidth="2.5"
            opacity={pageIndex === 0 ? 1 : 0.85}
          />
          {/* Auntie Titi's red market stall (page 1+) */}
          <g opacity={pageIndex >= 1 ? 1 : 0.45}>
            <rect x="242" y="58" width="76" height="44" fill="#fff7ed" stroke="#dc2626" strokeWidth="3" />
            <path d="M 234 58 L 280 34 L 326 58 Z" fill="#dc2626" stroke="#991b1b" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="262" cy="86" r="6" fill="#f97316" />
            <circle cx="276" cy="86" r="6" fill="#fbbf24" />
            <circle cx="290" cy="86" r="6" fill="#16a34a" />
          </g>
          {/* Yellow bus & orange ankara motif on page 2 */}
          <g opacity={pageIndex >= 2 ? 1 : 0.4}>
            <rect x="18" y="64" width="66" height="34" rx="7" fill="#fbbf24" stroke="#92400e" strokeWidth="2.5" />
            <rect x="26" y="71" width="18" height="12" rx="2" fill="#e0f2fe" />
            <rect x="50" y="71" width="18" height="12" rx="2" fill="#e0f2fe" />
            <circle cx="32" cy="99" r="6.5" fill="#1e293b" />
            <circle cx="70" cy="99" r="6.5" fill="#1e293b" />
          </g>
        </svg>
      );
    case 'football-match':
      return (
        <svg viewBox="0 0 360 150" width="100%" className="rounded-[18px] bg-[#dcfce7] block" aria-hidden="true">
          <rect width="360" height="150" fill="#e0f7ec" />
          <rect x="22" y="28" width="316" height="104" rx="10" fill="#16a34a" stroke="#ffffff" strokeWidth="3.5" />
          <line x1="180" y1="28" x2="180" y2="132" stroke="#ffffff" strokeWidth="2.5" opacity={pageIndex >= 0 ? 1 : 0.5} />
          <circle cx="180" cy="80" r="24" fill="none" stroke="#60a5fa" strokeWidth="3.5" opacity={pageIndex >= 1 ? 1 : 0.45} />
          <circle cx="180" cy="80" r="6" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
          {/* Goal frames */}
          <rect x="22" y="56" width="16" height="48" fill="none" stroke="#ffffff" strokeWidth="2.5" />
          <rect x="322" y="56" width="16" height="48" fill="none" stroke="#ffffff" strokeWidth="2.5" />
          {/* Winner star (page 2) */}
          {pageIndex >= 2 && (
            <path
              d="M 294 20 L 299 31 L 311 33 L 302 41 L 304 53 L 294 47 L 284 53 L 286 41 L 277 33 L 289 31 Z"
              fill="#fbbf24"
              stroke="#b45309"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          )}
        </svg>
      );
    case 'birthday-party':
      return (
        <svg viewBox="0 0 360 150" width="100%" className="rounded-[18px] bg-[#fdf2f8] block" aria-hidden="true">
          <rect width="360" height="150" fill="#fdf2f8" />
          {/* Bunting flags */}
          <path d="M 10 22 Q 180 42 350 22" fill="none" stroke="#9d174d" strokeWidth="2" />
          <polygon points="48,25 68,26 58,46" fill="#ec4899" />
          <polygon points="108,30 128,31 118,50" fill="#fbbf24" />
          <polygon points="228,31 248,30 238,50" fill="#8b5cf6" />
          <polygon points="288,26 308,25 298,46" fill="#ec4899" />
          {/* Birthday cake */}
          <g opacity={pageIndex >= 1 ? 1 : 0.45}>
            <ellipse cx="180" cy="116" rx="48" ry="14" fill="#fde047" stroke="#ca8a04" strokeWidth="2.5" />
            <rect x="140" y="84" width="80" height="30" rx="8" fill="#fef08a" stroke="#ca8a04" strokeWidth="2.5" />
            <rect x="176" y="64" width="8" height="20" rx="2" fill="#fb7185" />
            <ellipse cx="180" cy="59" rx="4" ry="6" fill="#f97316" />
          </g>
          {/* Purple flower petals on page 2 */}
          <g opacity={pageIndex >= 2 ? 1 : 0.4}>
            <circle cx="66" cy="108" r="14" fill="#c084fc" stroke="#7e22ce" strokeWidth="2" />
            <circle cx="66" cy="108" r="5" fill="#fde047" />
            <circle cx="294" cy="108" r="14" fill="#c084fc" stroke="#7e22ce" strokeWidth="2" />
            <circle cx="294" cy="108" r="5" fill="#fde047" />
          </g>
        </svg>
      );
    case 'coast-lighthouse':
      return (
        <svg viewBox="0 0 360 150" width="100%" className="rounded-[18px] bg-[#0f172a] block" aria-hidden="true">
          <rect width="360" height="150" fill="#0f172a" />
          <circle cx="48" cy="30" r="2.2" fill="#fef08a" />
          <circle cx="110" cy="22" r="2" fill="#fef08a" />
          <circle cx="296" cy="28" r="2.5" fill="#fef08a" />
          <path d="M 0 116 Q 60 106 120 116 T 240 116 T 360 116 L 360 150 L 0 150 Z" fill="#0284c7" />
          {/* Harbour tower */}
          <rect x="158" y="48" width="44" height="76" rx="4" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="2.5" />
          <rect x="164" y="34" width="32" height="16" rx="3" fill="#fef08a" stroke="#f59e0b" strokeWidth="2" opacity={pageIndex >= 1 ? 1 : 0.45} />
          {/* Golden light beam rays on page 2 */}
          {pageIndex >= 2 && (
            <g stroke="#fde047" strokeWidth="3" strokeLinecap="round">
              <line x1="158" y1="42" x2="96" y2="28" />
              <line x1="202" y1="42" x2="264" y2="28" />
              <line x1="158" y1="46" x2="104" y2="62" />
              <line x1="202" y1="46" x2="256" y2="62" />
            </g>
          )}
          {/* Fishing boat */}
          <path d="M 46 112 L 96 112 L 86 126 L 56 126 Z" fill="#f97316" />
        </svg>
      );
  }
}
