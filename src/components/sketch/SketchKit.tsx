import React from 'react';

export function SketchCard({
  children,
  className = '',
  rotate = 'none',
  wash = 'sheet',
  variant = 'a',
  strong = false,
}: {
  children: React.ReactNode;
  className?: string;
  rotate?: 'none' | 'left' | 'right';
  wash?: 'sheet' | 'yellow' | 'green' | 'blue' | 'beige' | 'terracotta';
  variant?: 'a' | 'b';
  strong?: boolean;
}) {
  const rotateClass =
    rotate === 'left'
      ? 'lg:-rotate-[0.45deg]'
      : rotate === 'right'
      ? 'lg:rotate-[0.45deg]'
      : '';

  const washClass = {
    sheet: 'bg-[#FFF9F0] dark:bg-[#24211E]',
    yellow: 'bg-[#FEF9C3]/55 dark:bg-yellow-950/25',
    green: 'bg-[#DCFCE7]/50 dark:bg-emerald-950/25',
    blue: 'bg-[#DBEAFE]/45 dark:bg-blue-950/25',
    beige: 'bg-[#F0ECE2]/80 dark:bg-stone-800/60',
    terracotta: 'bg-[#FFEDD5]/50 dark:bg-orange-950/25',
  }[wash];

  const boxClass = strong
    ? 'sketch-box-strong'
    : variant === 'b'
    ? 'sketch-box-alt'
    : 'sketch-box';

  return (
    <div className={`${boxClass} ${washClass} ${rotateClass} ${className}`}>
      {children}
    </div>
  );
}

export function PaperPanel({
  children,
  className = '',
  ruled = false,
  grid = false,
}: {
  children: React.ReactNode;
  className?: string;
  ruled?: boolean;
  grid?: boolean;
}) {
  return (
    <div
      className={`sketch-box bg-[#FFFDF9] dark:bg-[#24211E] ${
        ruled ? 'notebook-ruled' : grid ? 'notebook-grid' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function PencilDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`w-full overflow-hidden py-1 ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 800 10"
        preserveAspectRatio="none"
        className="w-full h-2.5 text-stone-400/70 dark:text-stone-600"
        fill="none"
      >
        <path
          d="M2 5.5 C 120 2, 240 8, 390 4.5 S 640 8, 798 4"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function HandwrittenAnnotation({
  children,
  className = '',
  arrow = 'none',
}: {
  children: React.ReactNode;
  className?: string;
  arrow?: 'none' | 'left' | 'right' | 'down';
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-hand text-xl leading-none text-[#C2410C] dark:text-orange-400 select-none ${className}`}
    >
      {arrow === 'left' && (
        <svg viewBox="0 0 36 16" className="w-7 h-3.5 shrink-0" fill="none" aria-hidden="true">
          <path
            d="M34 8 C 22 6, 14 9, 3 8 M10 3 L 2.5 8 L 9.5 13"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      <span>{children}</span>
      {arrow === 'right' && (
        <svg viewBox="0 0 36 16" className="w-7 h-3.5 shrink-0" fill="none" aria-hidden="true">
          <path
            d="M2 8 C 14 6, 22 9, 33 8 M26 3 L 33.5 8 L 26.5 13"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {arrow === 'down' && (
        <svg viewBox="0 0 18 28" className="w-3.5 h-5 shrink-0" fill="none" aria-hidden="true">
          <path
            d="M9 2 C 7 11, 11 18, 9 26 M4 20 L 9 26.5 L 14 20"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
  );
}

export function NotebookSectionTitle({
  kicker,
  title,
  subtitle,
  highlight,
}: {
  kicker?: string;
  title: string;
  subtitle?: string;
  highlight?: string;
}) {
  return (
    <div className="space-y-1.5">
      {kicker && (
        <p className="font-typewriter text-xs text-[#C2410C] dark:text-orange-400 tracking-wide">
          {kicker}
        </p>
      )}
      <h2 className="font-hand text-3xl sm:text-4xl font-bold leading-tight text-[#1C1917] dark:text-[#F5F0E8]">
        {title}{' '}
        {highlight && <span className="marker-yellow">{highlight}</span>}
      </h2>
      {subtitle && (
        <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-[#57534E] dark:text-stone-400">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function SketchProgressBar({
  percent,
  className = '',
  tone = 'terracotta',
}: {
  percent: number;
  className?: string;
  tone?: 'terracotta' | 'green' | 'blue';
}) {
  const safe = Math.max(0, Math.min(100, percent));
  const fillClass = {
    terracotta: 'bg-[#C2410C] dark:bg-orange-500',
    green: 'bg-emerald-700/80 dark:bg-emerald-500',
    blue: 'bg-sky-700/80 dark:bg-sky-500',
  }[tone];

  return (
    <div
      className={`h-2.5 w-full border-[1.5px] border-[#292524] dark:border-stone-500 bg-[#FAFAF5] dark:bg-stone-900 overflow-hidden ${className}`}
      style={{ borderRadius: '6px 3px 5px 4px / 4px 5px 3px 6px' }}
      role="progressbar"
      aria-valuenow={safe}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full transition-all duration-300 ${fillClass}`}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}

export function PaperBadge({
  children,
  tone = 'beige',
  className = '',
}: {
  children: React.ReactNode;
  tone?: 'beige' | 'yellow' | 'green' | 'blue' | 'terracotta';
  className?: string;
}) {
  const styles = {
    beige: 'bg-[#E7E5E4]/65 text-[#292524] dark:bg-stone-800 dark:text-stone-200',
    yellow: 'bg-[#FDE047]/40 text-[#422006] dark:bg-yellow-900/40 dark:text-yellow-200',
    green: 'bg-[#BBF7D0]/50 text-[#14532D] dark:bg-emerald-900/40 dark:text-emerald-200',
    blue: 'bg-[#BFDBFE]/50 text-[#1E3A8A] dark:bg-sky-900/40 dark:text-sky-200',
    terracotta: 'bg-[#FED7AA]/55 text-[#9A3412] dark:bg-orange-900/40 dark:text-orange-200',
  }[tone];

  return (
    <span
      className={`inline-block px-2 py-0.5 font-typewriter text-[11px] font-medium ${styles} ${className}`}
      style={{ borderRadius: '5px 2px 4px 3px / 3px 4px 2px 5px' }}
    >
      {children}
    </span>
  );
}

export function SketchStar({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M12 2.5 L14.6 9.1 L21.4 9.5 L16 14 L17.8 20.8 L12 17 L6.2 20.8 L8 14 L2.6 9.5 L9.4 9.1 Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.16"
      />
    </svg>
  );
}

export function SketchUnderline({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 14"
      preserveAspectRatio="none"
      className={`w-full h-3 text-[#C2410C] dark:text-orange-400 ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 10 C 60 3, 140 12, 258 5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        className="sketch-stroke-draw"
      />
    </svg>
  );
}

/** Custom hand-drawn editorial illustration showing the 4-step interview journal flow */
export function SketchWorkflowIllustration() {
  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox="0 0 760 155"
        className="w-full min-w-[600px] h-auto text-[#292524] dark:text-stone-200"
        fill="none"
        role="img"
        aria-label="Hand-drawn interview preparation workflow: Pick Role, Answer One Question, Rubric Check, and Study Plan"
      >
        {/* Box 1: Setup */}
        <g transform="translate(8, 22) rotate(-1)">
          <rect
            x="0"
            y="0"
            width="155"
            height="104"
            rx="8"
            fill="#FEF9C3"
            fillOpacity="0.55"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <text x="14" y="28" className="font-typewriter" fontSize="11" fill="#C2410C">
            01. setup sheet
          </text>
          <text x="14" y="54" className="font-hand" fontSize="22" fontWeight="700" fill="currentColor">
            Pick your role
          </text>
          <line x1="14" y1="68" x2="128" y2="68" stroke="currentColor" strokeWidth="1" strokeOpacity="0.35" />
          <text x="14" y="86" fontSize="11" fill="#57534E">
            Difficulty · time · PDF
          </text>
        </g>

        {/* Arrow 1 */}
        <path
          d="M170 72 C 186 64, 194 64, 204 72 M197 64 L 205 72 L 196 78"
          stroke="#C2410C"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Box 2: Live Room */}
        <g transform="translate(212, 18) rotate(0.8)">
          <rect
            x="0"
            y="0"
            width="155"
            height="104"
            rx="8"
            fill="#DBEAFE"
            fillOpacity="0.45"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <text x="14" y="28" className="font-typewriter" fontSize="11" fill="#C2410C">
            02. live room
          </text>
          <text x="14" y="54" className="font-hand" fontSize="22" fontWeight="700" fill="currentColor">
            One question
          </text>
          <line x1="14" y1="68" x2="132" y2="68" stroke="currentColor" strokeWidth="1" strokeOpacity="0.35" />
          <text x="14" y="86" fontSize="11" fill="#57534E">
            Contextual follow-ups
          </text>
        </g>

        {/* Arrow 2 */}
        <path
          d="M376 74 C 392 82, 400 80, 410 71 M402 68 L 411 71 L 406 79"
          stroke="#C2410C"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Box 3: Rubric */}
        <g transform="translate(418, 22) rotate(-0.7)">
          <rect
            x="0"
            y="0"
            width="150"
            height="104"
            rx="8"
            fill="#FFEDD5"
            fillOpacity="0.55"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <text x="14" y="28" className="font-typewriter" fontSize="11" fill="#C2410C">
            03. rubric check
          </text>
          <text x="14" y="54" className="font-hand" fontSize="22" fontWeight="700" fill="currentColor">
            Honest scores
          </text>
          <line x1="14" y1="68" x2="124" y2="68" stroke="currentColor" strokeWidth="1" strokeOpacity="0.35" />
          <text x="14" y="86" fontSize="11" fill="#57534E">
            Evidence &amp; gaps noted
          </text>
        </g>

        {/* Arrow 3 */}
        <path
          d="M576 71 C 590 64, 598 64, 608 73 M601 64 L 609 73 L 600 79"
          stroke="#C2410C"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Box 4: Journal Plan */}
        <g transform="translate(614, 18) rotate(0.9)">
          <rect
            x="0"
            y="0"
            width="138"
            height="104"
            rx="8"
            fill="#DCFCE7"
            fillOpacity="0.5"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <text x="14" y="28" className="font-typewriter" fontSize="11" fill="#C2410C">
            04. study log
          </text>
          <text x="14" y="54" className="font-hand" fontSize="22" fontWeight="700" fill="currentColor">
            7-day plan
          </text>
          <line x1="14" y1="68" x2="112" y2="68" stroke="currentColor" strokeWidth="1" strokeOpacity="0.35" />
          <text x="14" y="86" fontSize="11" fill="#57534E">
            Revise &amp; track growth
          </text>
        </g>
      </svg>
    </div>
  );
}
