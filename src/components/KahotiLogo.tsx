import React from "react";

interface KahotiLogoProps {
  size?: "sm" | "md" | "lg" | "hero";
  theme?: "auto" | "dark" | "light";
  showWordmark?: boolean;
  stacked?: boolean;
  suffix?: string;
  className?: string;
}

const SIZE_MAP = {
  sm: {
    icon: "w-9 h-9",
    title: "text-lg",
    v2: "text-[11px]",
    gap: "gap-2.5",
  },
  md: {
    icon: "w-10 h-10",
    title: "text-xl",
    v2: "text-xs",
    gap: "gap-3",
  },
  lg: {
    icon: "w-16 h-16",
    title: "text-3xl md:text-4xl",
    v2: "text-sm md:text-base",
    gap: "gap-3.5",
  },
  hero: {
    icon: "w-24 h-24 sm:w-28 sm:h-28",
    title: "text-5xl sm:text-6xl md:text-7xl",
    v2: "text-xl sm:text-2xl",
    gap: "gap-5",
  },
};

export const KahotiMark: React.FC<{ className?: string; idPrefix?: string }> = ({
  className = "w-10 h-10",
  idPrefix = "kv2",
}) => {
  const bgId = `${idPrefix}-bg`;
  const iceTopId = `${idPrefix}-ice-top`;
  const iceSideId = `${idPrefix}-ice-side`;
  const coreId = `${idPrefix}-core`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e2952" />
          <stop offset="52%" stopColor="#0f1733" />
          <stop offset="100%" stopColor="#070b1a" />
        </linearGradient>
        <linearGradient id={iceTopId} x1="16" y1="10" x2="48" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="55%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id={iceSideId} x1="20" y1="22" x2="50" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
        <linearGradient id={coreId} x1="18" y1="14" x2="46" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f0f9ff" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
      </defs>

      {/* Outer faceted dark indigo shield */}
      <path
        d="M32 3L55 15.5V48.5L32 61L9 48.5V15.5L32 3Z"
        fill={`url(#${bgId})`}
        stroke="#7dd3fc"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />

      {/* Inner prism depth facets */}
      <path
        d="M32 7L51 17.5V46.5L32 57L13 46.5V17.5L32 7Z"
        fill="none"
        stroke="#818cf8"
        strokeOpacity="0.28"
        strokeWidth="1"
      />
      <path d="M32 3L55 15.5L32 25L9 15.5L32 3Z" fill={`url(#${iceTopId})`} fillOpacity="0.18" />
      <path d="M32 25L55 15.5V48.5L32 61V25Z" fill={`url(#${iceSideId})`} fillOpacity="0.28" />

      {/* Geometric ice-crystal "K" emblem */}
      {/* Vertical crystal spine */}
      <path
        d="M21.5 19L27.5 15.5V48.5L21.5 45V19Z"
        fill={`url(#${coreId})`}
      />
      {/* Upper diagonal prism arm */}
      <path
        d="M27.5 31L42.5 17.5L47 20.5L33.5 33L27.5 31Z"
        fill={`url(#${iceTopId})`}
      />
      {/* Lower diagonal prism arm */}
      <path
        d="M27.5 31.5L34 29.5L47 44L41.5 48L27.5 31.5Z"
        fill="#a5b4fc"
      />
      {/* Crisp central glint diamond */}
      <path d="M32 28.5L36.5 32L32 35.5L27.5 32L32 28.5Z" fill="#f0f9ff" />
    </svg>
  );
};

export const KahotiLogo: React.FC<KahotiLogoProps> = ({
  size = "md",
  theme = "auto",
  showWordmark = true,
  stacked = false,
  suffix,
  className = "",
}) => {
  const s = SIZE_MAP[size];

  const titleColor =
    theme === "dark"
      ? "text-white"
      : theme === "light"
        ? "text-slate-900"
        : "text-slate-900 dark:text-white";

  const v2Color =
    theme === "dark"
      ? "text-sky-300"
      : theme === "light"
        ? "text-indigo-600"
        : "text-indigo-600 dark:text-sky-300";

  const dividerColor =
    theme === "dark"
      ? "bg-sky-300/35"
      : theme === "light"
        ? "bg-indigo-300"
        : "bg-indigo-300 dark:bg-sky-300/35";

  const suffixColor =
    theme === "dark"
      ? "text-indigo-200/85"
      : theme === "light"
        ? "text-slate-500"
        : "text-slate-500 dark:text-indigo-200/80";

  const uniqueId = `kv2-${size}-${theme}-${stacked ? "st" : "in"}`;

  return (
    <span
      className={`inline-flex ${
        stacked ? "flex-col items-center text-center" : "items-center"
      } ${s.gap} shrink-0 select-none ${className}`}
    >
      <KahotiMark className={`${s.icon} shrink-0`} idPrefix={uniqueId} />

      {showWordmark && (
        <span
          className={`inline-flex items-baseline gap-2 font-display font-extrabold tracking-tight leading-none whitespace-nowrap ${s.title} ${titleColor}`}
        >
          <span>Kahoti</span>
          <span
            aria-hidden="true"
            className={`self-center w-px h-[0.68em] ${dividerColor}`}
          />
          <span
            className={`font-mono font-bold tracking-[0.06em] ${s.v2} ${v2Color}`}
          >
            V2
          </span>
          {suffix && (
            <span className={`font-display font-semibold tracking-tight text-[0.72em] ${suffixColor}`}>
              {suffix}
            </span>
          )}
        </span>
      )}
    </span>
  );
};

export default KahotiLogo;
