import React, { useEffect, useState, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import confetti, { firePixelSalvo } from "../lib/pixelConfetti";
import { ArrowRight, RotateCcw, SkipForward } from "lucide-react";
import { sfx } from "../soundManager";

interface TrophyAwardCinematicProps {
  rank: number;
  totalPlayers: number;
  playerName: string;
  playerAvatarUrl: string;
  isVerified?: boolean;
  score: number;
  lang?: "nl" | "en";
  onClose: () => void;
}

type CeremonyPhase = "drumroll" | "entrance" | "trophy" | "settled";

const GOLD_CONFETTI = ["#fde047", "#fbbf24", "#f59e0b", "#ffffff", "#fef08a", "#fb7185"];
const SILVER_CONFETTI = ["#f8fafc", "#e2e8f0", "#cbd5e1", "#7dd3fc", "#818cf8"];
const BRONZE_CONFETTI = ["#fdba74", "#fb923c", "#ea580c", "#fde047", "#fef3c7"];
const FINALIST_CONFETTI = ["#7dd3fc", "#38bdf8", "#818cf8", "#a855f7", "#fde047"];
const TOP10_CONFETTI = ["#6ee7b7", "#34d399", "#2dd4bf", "#38bdf8", "#fde047"];
const PLAYER_CONFETTI = ["#7dd3fc", "#38bdf8", "#a5b4fc", "#c084fc", "#34d399"];

function getConfettiColors(rank: number): string[] {
  if (rank === 1) return GOLD_CONFETTI;
  if (rank === 2) return SILVER_CONFETTI;
  if (rank === 3) return BRONZE_CONFETTI;
  if (rank <= 5) return FINALIST_CONFETTI;
  if (rank <= 10) return TOP10_CONFETTI;
  return PLAYER_CONFETTI;
}

function PixelStarBurst({ className = "", color = "#fde047" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 7 7" className={`pixelated ${className}`} fill="none" aria-hidden="true">
      <rect x="3" y="0" width="1" height="7" fill={color} />
      <rect x="0" y="3" width="7" height="1" fill={color} />
      <rect x="2" y="2" width="3" height="3" fill="#ffffff" />
      <rect x="3" y="3" width="1" height="1" fill={color} />
    </svg>
  );
}

function FireworkRingSvg({ className = "", color = "#fde047", accent = "#ffffff" }: { className?: string; color?: string; accent?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 24 24)`}>
          <rect x="22.5" y="2" width="3" height="9" rx="1.5" fill={color} />
          <circle cx="24" cy="14" r="1.8" fill={accent} />
        </g>
      ))}
    </svg>
  );
}

function PixelCrownTop({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 11" className={`pixelated ${className}`} fill="none" aria-hidden="true">
      <path d="M1 3h2v1h1v1h1V3h1V2h1V1h2v1h1v1h1v2h1V4h1V3h2v7H1V3z" fill="#020617" />
      <rect x="2" y="4" width="12" height="5" fill="#f59e0b" />
      <rect x="2" y="3" width="1" height="2" fill="#fbbf24" />
      <rect x="13" y="3" width="1" height="2" fill="#fbbf24" />
      <rect x="7" y="2" width="2" height="4" fill="#fde047" />
      <rect x="6" y="3" width="4" height="2" fill="#fbbf24" />
      <rect x="2" y="7" width="12" height="1" fill="#fde047" />
      <rect x="2" y="8" width="12" height="1" fill="#b45309" />
      <rect x="4" y="6" width="1" height="1" fill="#ef4444" />
      <rect x="7" y="6" width="2" height="1" fill="#38bdf8" />
      <rect x="11" y="6" width="1" height="1" fill="#22c55e" />
    </svg>
  );
}

function LaurelWreathSvg({ rank, className = "" }: { rank: 1 | 2 | 3; className?: string }) {
  const leafMain = rank === 1 ? "#fbbf24" : rank === 2 ? "#e2e8f0" : "#fb923c";
  const leafLight = rank === 1 ? "#fef08a" : rank === 2 ? "#ffffff" : "#fed7aa";
  const stem = rank === 1 ? "#b45309" : rank === 2 ? "#64748b" : "#9a3412";

  const leftLeaves = [
    { x: 24, y: 112, r: -48 },
    { x: 16, y: 94, r: -68 },
    { x: 13, y: 74, r: -85 },
    { x: 16, y: 54, r: -102 },
    { x: 24, y: 36, r: -122 },
    { x: 36, y: 22, r: -142 },
  ];

  return (
    <svg viewBox="0 0 160 144" className={className} fill="none" aria-hidden="true">
      {/* Left curved branch */}
      <path d="M56 132 C24 120 12 88 18 54 C22 34 32 22 44 16" stroke={stem} strokeWidth="3.5" strokeLinecap="round" />
      {/* Right curved branch */}
      <path d="M104 132 C136 120 148 88 142 54 C138 34 128 22 116 16" stroke={stem} strokeWidth="3.5" strokeLinecap="round" />

      {leftLeaves.map((leaf, i) => (
        <g key={`l-${i}`}>
          <ellipse
            cx={leaf.x}
            cy={leaf.y}
            rx="11"
            ry="5"
            transform={`rotate(${leaf.r} ${leaf.x} ${leaf.y})`}
            fill={i % 2 === 0 ? leafMain : leafLight}
            stroke="#020617"
            strokeWidth="2"
          />
          <ellipse
            cx={160 - leaf.x}
            cy={leaf.y}
            rx="11"
            ry="5"
            transform={`rotate(${-leaf.r} ${160 - leaf.x} ${leaf.y})`}
            fill={i % 2 === 0 ? leafMain : leafLight}
            stroke="#020617"
            strokeWidth="2"
          />
        </g>
      ))}
    </svg>
  );
}

/**
 * 1ST PLACE ONLY: Grand Royal Winged Champion Chalice
 */
function RoyalGoldChaliceSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 156" className={className} fill="none" aria-hidden="true">
      {/* Ground shadow */}
      <ellipse cx="90" cy="145" rx="46" ry="8" fill="rgba(2,6,23,0.65)" />

      {/* Left Golden Angel Wing */}
      <path
        d="M54 58 C34 40 16 24 6 20 C12 38 18 46 28 50 C14 52 10 58 14 66 C26 66 36 68 42 74 C28 76 26 84 32 90 C44 88 52 84 58 78 Z"
        fill="#fbbf24"
        stroke="#020617"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M50 56 C36 42 22 32 14 28 C20 40 28 48 42 56 Z" fill="#fef08a" opacity="0.85" />
      <path d="M46 68 C34 64 24 62 20 62 C26 68 34 72 44 74 Z" fill="#fde047" opacity="0.8" />

      {/* Right Golden Angel Wing */}
      <path
        d="M126 58 C146 40 164 24 174 20 C168 38 162 46 152 50 C166 52 170 58 166 66 C154 66 144 68 138 74 C152 76 154 84 148 90 C136 88 128 84 122 78 Z"
        fill="#fbbf24"
        stroke="#020617"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M130 56 C144 42 158 32 166 28 C160 40 152 48 138 56 Z" fill="#fef08a" opacity="0.85" />
      <path d="M134 68 C146 64 156 62 160 62 C154 68 146 72 136 74 Z" fill="#fde047" opacity="0.8" />

      {/* Crown top finial */}
      <path
        d="M72 22 L76 10 L84 16 L90 5 L96 16 L104 10 L108 22 Z"
        fill="#fde047"
        stroke="#020617"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <circle cx="90" cy="6" r="3" fill="#ef4444" stroke="#020617" strokeWidth="2" />

      {/* Royal chalice body */}
      <path
        d="M52 26 H128 V62 C128 92 110 106 90 106 C70 106 52 92 52 62 V26 Z"
        fill="#fbbf24"
        stroke="#020617"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="M58 31 H78 V62 C78 80 82 93 86 99 C70 95 58 81 58 62 V31 Z"
        fill="#fef08a"
        opacity="0.82"
      />
      <path
        d="M104 31 H122 V62 C122 81 110 95 94 99 C98 93 104 80 104 62 V31 Z"
        fill="#b45309"
        opacity="0.5"
      />
      {/* Top royal rim */}
      <rect x="46" y="21" width="88" height="12" rx="6" fill="#fef08a" stroke="#020617" strokeWidth="4.5" />
      <circle cx="62" cy="27" r="2.8" fill="#ef4444" />
      <circle cx="90" cy="27" r="2.8" fill="#38bdf8" />
      <circle cx="118" cy="27" r="2.8" fill="#22c55e" />

      {/* Starburst medallion + giant 1 */}
      <circle cx="90" cy="64" r="24" fill="#020617" opacity="0.24" />
      <circle cx="90" cy="63" r="22" fill="#fde047" stroke="#020617" strokeWidth="4" />
      <circle cx="90" cy="63" r="17" fill="#f59e0b" />
      <text
        x="90"
        y="74"
        textAnchor="middle"
        fill="#451a03"
        fontSize="32"
        fontWeight="900"
        fontFamily="var(--font-display), system-ui, sans-serif"
      >
        1
      </text>

      {/* Ornate stem */}
      <path d="M80 105 H100 L104 122 H76 Z" fill="#f59e0b" stroke="#020617" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="90" cy="113" r="4" fill="#fef08a" stroke="#020617" strokeWidth="2" />

      {/* Stepped marble-gold grand base */}
      <rect x="58" y="120" width="64" height="10" rx="2.5" fill="#78350f" stroke="#020617" strokeWidth="4" />
      <rect x="44" y="129" width="92" height="18" rx="4" fill="#451a03" stroke="#020617" strokeWidth="4" />
      <rect x="60" y="134" width="60" height="8" rx="2" fill="#fde047" />
    </svg>
  );
}

/**
 * 2ND PLACE ONLY: Sleek Platinum Star-Spire Trophy
 */
function PlatinumStarSpireSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 156 150" className={className} fill="none" aria-hidden="true">
      <ellipse cx="78" cy="139" rx="38" ry="7" fill="rgba(2,6,23,0.6)" />

      {/* Twin angular silver star fins */}
      <path
        d="M48 56 L16 32 L26 66 L44 82 Z"
        fill="#cbd5e1"
        stroke="#020617"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M44 58 L24 42 L31 64 Z" fill="#f8fafc" opacity="0.85" />
      <path
        d="M108 56 L140 32 L130 66 L112 82 Z"
        fill="#94a3b8"
        stroke="#020617"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M112 58 L132 42 L125 64 Z" fill="#e2e8f0" opacity="0.7" />

      {/* Top diamond star spire */}
      <path
        d="M78 6 L88 22 L78 32 L68 22 Z"
        fill="#7dd3fc"
        stroke="#020617"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M78 10 L83 22 L78 27 Z" fill="#ffffff" opacity="0.8" />

      {/* Faceted platinum cup body */}
      <path
        d="M46 28 H110 L102 88 C98 102 88 106 78 106 C68 106 58 102 54 88 Z"
        fill="#cbd5e1"
        stroke="#020617"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M52 33 H72 L70 96 C62 94 58 88 56 80 Z" fill="#f8fafc" opacity="0.82" />
      <path d="M88 33 H104 L98 86 C96 92 92 95 86 98 Z" fill="#64748b" opacity="0.48" />
      <rect x="41" y="24" width="74" height="10" rx="5" fill="#f8fafc" stroke="#020617" strokeWidth="4" />

      {/* Center icy crest + 2 */}
      <polygon
        points="78,42 98,52 94,76 78,86 62,76 58,52"
        fill="#e2e8f0"
        stroke="#020617"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <polygon points="78,46 93,54 90,73 78,81 66,73 63,54" fill="#cbd5e1" />
      <text
        x="78"
        y="74"
        textAnchor="middle"
        fill="#0f172a"
        fontSize="28"
        fontWeight="900"
        fontFamily="var(--font-display), system-ui, sans-serif"
      >
        2
      </text>

      {/* Sleek pedestal */}
      <rect x="69" y="105" width="18" height="15" fill="#94a3b8" stroke="#020617" strokeWidth="4" />
      <rect x="52" y="118" width="52" height="9" rx="2" fill="#334155" stroke="#020617" strokeWidth="4" />
      <rect x="40" y="126" width="76" height="16" rx="3" fill="#0f172a" stroke="#020617" strokeWidth="4" />
      <rect x="55" y="131" width="46" height="6" rx="1.5" fill="#e2e8f0" />
    </svg>
  );
}

/**
 * 3RD PLACE ONLY: Heroic Bronze Laurel Crest Cup
 */
function HeroicBronzeCupSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 156 146" className={className} fill="none" aria-hidden="true">
      <ellipse cx="78" cy="135" rx="38" ry="7" fill="rgba(2,6,23,0.6)" />

      {/* Thick sweeping bronze ring handles */}
      <path
        d="M44 40 C20 34 16 74 44 82"
        stroke="#020617"
        strokeWidth="14"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M44 40 C20 34 16 74 44 82"
        stroke="#f97316"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M112 40 C136 34 140 74 112 82"
        stroke="#020617"
        strokeWidth="14"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M112 40 C136 34 140 74 112 82"
        stroke="#ea580c"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />

      {/* Flame crest on top */}
      <path
        d="M78 6 C86 16 90 22 86 28 C82 24 80 20 78 18 C74 22 72 26 70 28 C66 20 70 14 78 6 Z"
        fill="#fbbf24"
        stroke="#020617"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* Wide heroic bronze bowl */}
      <path
        d="M38 28 H118 V60 C118 88 100 102 78 102 C56 102 38 88 38 60 V28 Z"
        fill="#ea580c"
        stroke="#020617"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M44 34 H66 V62 C66 78 70 88 74 94 C56 90 44 76 44 60 Z" fill="#fed7aa" opacity="0.72" />
      <path d="M94 34 H112 V60 C112 76 100 90 82 94 C86 88 94 78 94 62 Z" fill="#7c2d12" opacity="0.5" />
      <rect x="33" y="23" width="90" height="11" rx="5.5" fill="#fdba74" stroke="#020617" strokeWidth="4" />

      {/* Ribbon crest circle + 3 */}
      <circle cx="78" cy="61" r="21" fill="#020617" opacity="0.24" />
      <circle cx="78" cy="60" r="19" fill="#fdba74" stroke="#020617" strokeWidth="3.5" />
      <text
        x="78"
        y="70"
        textAnchor="middle"
        fill="#431407"
        fontSize="28"
        fontWeight="900"
        fontFamily="var(--font-display), system-ui, sans-serif"
      >
        3
      </text>

      {/* Pedestal */}
      <rect x="69" y="101" width="18" height="15" fill="#c2410c" stroke="#020617" strokeWidth="4" />
      <rect x="52" y="114" width="52" height="9" rx="2" fill="#431407" stroke="#020617" strokeWidth="4" />
      <rect x="40" y="122" width="76" height="16" rx="3" fill="#1c0a04" stroke="#020617" strokeWidth="4" />
      <rect x="55" y="127" width="46" height="6" rx="1.5" fill="#fdba74" />
    </svg>
  );
}

/**
 * OFF-PODIUM (4th, 5th, 6th, ...): Clean Finalist / Player Shield-Medallion Trophy
 */
function FinalistShieldCupSvg({ rank, className = "" }: { rank: number; className?: string }) {
  const isFinalist = rank === 4 || rank === 5;
  const isTop10 = rank >= 6 && rank <= 10;

  const p = isFinalist
    ? { main: "#6366f1", light: "#a5b4fc", dark: "#312e81", plate: "#7dd3fc", text: "#0f172a", trim: "#38bdf8" }
    : isTop10
    ? { main: "#10b981", light: "#6ee7b7", dark: "#065f46", plate: "#a7f3d0", text: "#022c22", trim: "#2dd4bf" }
    : { main: "#38bdf8", light: "#bae6fd", dark: "#1e3a8a", plate: "#e0f2fe", text: "#0f172a", trim: "#a78bfa" };

  const label = rank <= 999 ? `${rank}` : "★";
  const fontSize = label.length >= 3 ? 17 : label.length === 2 ? 25 : 32;
  const textY = label.length >= 3 ? 60 : label.length === 2 ? 63 : 66;

  return (
    <svg viewBox="0 0 116 128" className={className} fill="none" aria-hidden="true">
      <ellipse cx="58" cy="118" rx="30" ry="6" fill="rgba(2,6,23,0.55)" />

      {/* Ribbon tails */}
      <path d="M40 86 L28 112 L42 104 L52 114 L52 86 Z" fill={p.dark} stroke="#020617" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M76 86 L88 112 L74 104 L64 114 L64 86 Z" fill={p.main} stroke="#020617" strokeWidth="3.5" strokeLinejoin="round" />

      {/* Shield crest body */}
      <path
        d="M58 10 L98 22 V56 C98 82 78 96 58 102 C38 96 18 82 18 56 V22 Z"
        fill={p.main}
        stroke="#020617"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      {/* Left sheen */}
      <path
        d="M58 16 L24 26 V56 C24 76 39 88 58 95 Z"
        fill={p.light}
        opacity="0.32"
      />
      {/* Inner trim */}
      <path
        d="M58 18 L90 27 V55 C90 76 74 87 58 93 C42 87 26 76 26 55 V27 Z"
        stroke={p.trim}
        strokeWidth="2.5"
        fill="none"
      />

      {/* Top mini star */}
      <circle cx="58" cy="24" r="3" fill="#fde047" stroke="#020617" strokeWidth="1.5" />

      {/* Center plate with exact rank */}
      <circle cx="58" cy="56" r="24" fill={p.plate} stroke="#020617" strokeWidth="3.5" />
      <text
        x="58"
        y={textY}
        textAnchor="middle"
        fill={p.text}
        fontSize={fontSize}
        fontWeight="900"
        fontFamily="var(--font-display), system-ui, sans-serif"
      >
        {label}
      </text>
    </svg>
  );
}

export default function TrophyAwardCinematic({
  rank: rawRank,
  totalPlayers,
  playerName,
  playerAvatarUrl,
  isVerified = false,
  score,
  lang = "nl",
  onClose,
}: TrophyAwardCinematicProps) {
  const rank = Math.max(1, Math.floor(rawRank || 1));
  const isNl = lang === "nl";
  const isPodium = rank >= 1 && rank <= 3;
  const isGold = rank === 1;
  const isSilver = rank === 2;
  const isBronze = rank === 3;
  const isFinalist = rank === 4 || rank === 5;
  const isTop10 = rank >= 6 && rank <= 10;

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

  const [phase, setPhase] = useState<CeremonyPhase>(prefersReducedMotion ? "settled" : "drumroll");
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const [flashKey, setFlashKey] = useState(0);
  const [runId, setRunId] = useState(0);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const isAndroid =
    typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);

  const theme = isGold
    ? {
        badge: isNl ? "★ GOUDEN PODIUM · 1E PLAATS ★" : "★ GOLD PODIUM · 1ST PLACE ★",
        title: isNl ? "KAMPIOEN!" : "CHAMPION!",
        subtitle: isNl ? "Onbetwiste nummer 1 op het erepodium!" : "Undisputed #1 on the grand podium!",
        bgClass: "bg-[#120b01]",
        rays: "conic-gradient(from 0deg, transparent 0deg 10deg, rgba(251,191,36,0.4) 10deg 22deg, transparent 22deg 48deg, rgba(254,240,138,0.34) 48deg 60deg, transparent 60deg 92deg, rgba(245,158,11,0.36) 92deg 104deg, transparent 104deg 140deg, rgba(251,191,36,0.34) 140deg 152deg, transparent 152deg 190deg, rgba(254,240,138,0.34) 190deg 202deg, transparent 202deg 242deg, rgba(245,158,11,0.36) 242deg 254deg, transparent 254deg 294deg, rgba(251,191,36,0.32) 294deg 306deg, transparent 306deg 360deg)",
        glow: "radial-gradient(circle at 50% 42%, rgba(251,191,36,0.42) 0%, rgba(120,53,15,0.28) 42%, rgba(12,7,1,0.96) 80%)",
        spotColor: "linear-gradient(180deg, rgba(254,240,138,0.52) 0%, rgba(251,191,36,0.16) 55%, transparent 100%)",
        ringColor: "border-amber-300",
        ringGradient: "from-amber-100 via-yellow-400 to-amber-600",
        pedestalClass: "bg-gradient-to-b from-amber-200 via-amber-400 to-amber-700 text-slate-950 pixel-box-gold",
        carpetClass: "bg-gradient-to-b from-rose-600 via-rose-700 to-rose-900 border-x-2 border-amber-300/90",
        badgeClass: "bg-gradient-to-r from-amber-500/35 via-yellow-400/30 to-amber-500/35 border-amber-200 text-amber-100 shadow-lg",
        accentText: "text-amber-300",
        flashColor: "bg-amber-100",
        starA: "#fde047",
        starB: "#ffffff",
      }
    : isSilver
    ? {
        badge: isNl ? "★ ZILVEREN PODIUM · 2E PLAATS ★" : "★ SILVER PODIUM · 2ND PLACE ★",
        title: isNl ? "ZILVER!" : "SILVER!",
        subtitle: isNl ? "Stralende 2e plek op het erepodium!" : "Shining 2nd place on the grand podium!",
        bgClass: "bg-[#080d1b]",
        rays: "conic-gradient(from 0deg, transparent 0deg 14deg, rgba(241,245,249,0.34) 14deg 26deg, transparent 26deg 56deg, rgba(125,211,252,0.28) 56deg 68deg, transparent 68deg 108deg, rgba(226,232,240,0.3) 108deg 120deg, transparent 120deg 164deg, rgba(125,211,252,0.26) 164deg 176deg, transparent 176deg 224deg, rgba(241,245,249,0.3) 224deg 236deg, transparent 236deg 290deg, rgba(125,211,252,0.26) 290deg 302deg, transparent 302deg 360deg)",
        glow: "radial-gradient(circle at 50% 42%, rgba(226,232,240,0.34) 0%, rgba(30,41,59,0.36) 44%, rgba(6,10,22,0.96) 80%)",
        spotColor: "linear-gradient(180deg, rgba(248,250,252,0.45) 0%, rgba(125,211,252,0.14) 55%, transparent 100%)",
        ringColor: "border-slate-200",
        ringGradient: "from-white via-slate-300 to-sky-300",
        pedestalClass: "bg-gradient-to-b from-white via-slate-300 to-slate-500 text-slate-950 pixel-box-silver",
        carpetClass: "bg-gradient-to-b from-sky-600 via-indigo-700 to-slate-900 border-x-2 border-white/85",
        badgeClass: "bg-gradient-to-r from-slate-200/30 via-white/25 to-sky-200/25 border-white/85 text-white shadow-lg",
        accentText: "text-slate-100",
        flashColor: "bg-white",
        starA: "#f8fafc",
        starB: "#7dd3fc",
      }
    : isBronze
    ? {
        badge: isNl ? "★ BRONZEN PODIUM · 3E PLAATS ★" : "★ BRONZE PODIUM · 3RD PLACE ★",
        title: isNl ? "BRONS!" : "BRONZE!",
        subtitle: isNl ? "Trots op het erepodium! Top 3!" : "Proudly on the grand podium! Top 3!",
        bgClass: "bg-[#140702]",
        rays: "conic-gradient(from 0deg, transparent 0deg 14deg, rgba(251,146,60,0.34) 14deg 26deg, transparent 26deg 58deg, rgba(253,186,116,0.28) 58deg 70deg, transparent 70deg 112deg, rgba(234,88,12,0.3) 112deg 124deg, transparent 124deg 170deg, rgba(253,186,116,0.26) 170deg 182deg, transparent 182deg 232deg, rgba(234,88,12,0.3) 232deg 244deg, transparent 244deg 298deg, rgba(251,146,60,0.28) 298deg 310deg, transparent 310deg 360deg)",
        glow: "radial-gradient(circle at 50% 42%, rgba(234,88,12,0.36) 0%, rgba(67,20,7,0.34) 44%, rgba(14,6,2,0.96) 80%)",
        spotColor: "linear-gradient(180deg, rgba(253,186,116,0.48) 0%, rgba(234,88,12,0.16) 55%, transparent 100%)",
        ringColor: "border-orange-300",
        ringGradient: "from-amber-200 via-orange-500 to-amber-800",
        pedestalClass: "bg-gradient-to-b from-orange-300 via-orange-500 to-amber-900 text-amber-50 pixel-box-bronze",
        carpetClass: "bg-gradient-to-b from-amber-800 via-orange-950 to-stone-950 border-x-2 border-orange-300/80",
        badgeClass: "bg-gradient-to-r from-orange-500/35 via-amber-500/25 to-orange-500/35 border-orange-300 text-orange-100 shadow-lg",
        accentText: "text-orange-300",
        flashColor: "bg-orange-100",
        starA: "#fdba74",
        starB: "#fde047",
      }
    : isFinalist
    ? {
        badge: isNl ? `FINALIST SCHILD · ${rank}E PLAATS` : `FINALIST BADGE · #${rank}`,
        title: isNl ? `${rank}E PLAATS` : `#${rank} PLACE`,
        subtitle: isNl ? "Heel dicht bij het podium! Knap gespeeld!" : "So close to the podium! Well played!",
        bgClass: "bg-[#070b1a]",
        rays: "none",
        glow: "radial-gradient(circle at 50% 45%, rgba(99,102,241,0.28) 0%, rgba(15,23,42,0.45) 46%, rgba(6,9,22,0.96) 82%)",
        spotColor: "",
        ringColor: "border-indigo-300",
        ringGradient: "from-sky-300 via-indigo-400 to-violet-500",
        pedestalClass: "bg-slate-900 border-2 border-indigo-400/50 text-white",
        carpetClass: "",
        badgeClass: "bg-indigo-500/20 border-indigo-300/60 text-indigo-200",
        accentText: "text-sky-300",
        flashColor: "bg-sky-100",
        starA: "#7dd3fc",
        starB: "#a5b4fc",
      }
    : isTop10
    ? {
        badge: isNl ? `TOP 10 SCHILD · ${rank}E PLAATS` : `TOP 10 BADGE · #${rank}`,
        title: isNl ? `${rank}E PLAATS` : `#${rank} PLACE`,
        subtitle: isNl ? "Knap in de top 10 geëindigd!" : "Awesome top 10 finish!",
        bgClass: "bg-[#041412]",
        rays: "none",
        glow: "radial-gradient(circle at 50% 45%, rgba(16,185,129,0.26) 0%, rgba(15,23,42,0.45) 46%, rgba(4,16,14,0.96) 82%)",
        spotColor: "",
        ringColor: "border-emerald-300",
        ringGradient: "from-emerald-200 via-teal-400 to-cyan-500",
        pedestalClass: "bg-slate-900 border-2 border-emerald-400/50 text-white",
        carpetClass: "",
        badgeClass: "bg-emerald-500/20 border-emerald-300/60 text-emerald-200",
        accentText: "text-emerald-300",
        flashColor: "bg-emerald-100",
        starA: "#6ee7b7",
        starB: "#fde047",
      }
    : {
        badge: isNl ? `DEELNEMER SCHILD · ${rank}E PLAATS` : `PLAYER BADGE · #${rank}`,
        title: isNl ? `${rank}E PLAATS` : `#${rank} PLACE`,
        subtitle: isNl ? "Leuk dat je meespeelde! Hier is jouw schild!" : "Thanks for playing! Here is your badge!",
        bgClass: "bg-[#080d1c]",
        rays: "none",
        glow: "radial-gradient(circle at 50% 45%, rgba(56,189,248,0.24) 0%, rgba(15,23,42,0.45) 46%, rgba(6,10,24,0.96) 82%)",
        spotColor: "",
        ringColor: "border-sky-300",
        ringGradient: "from-sky-200 via-indigo-400 to-violet-500",
        pedestalClass: "bg-slate-900 border-2 border-sky-400/45 text-white",
        carpetClass: "",
        badgeClass: "bg-sky-500/20 border-sky-300/60 text-sky-200",
        accentText: "text-sky-300",
        flashColor: "bg-sky-100",
        starA: "#7dd3fc",
        starB: "#c4b5fd",
      };

  const clearAll = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    clearAll();
    if (prefersReducedMotion) {
      setPhase("settled");
      return;
    }

    const activeColors = getConfettiColors(rank);
    const fireConfetti = () => {
      if (typeof window === "undefined") return;
      try {
        if (rank === 1) {
          // Royal double-side staggered gold cannon gala (zero rAF lag!)
          firePixelSalvo(activeColors, 280);
          timersRef.current.push(window.setTimeout(() => firePixelSalvo(activeColors, 280), 650));
          timersRef.current.push(window.setTimeout(() => firePixelSalvo(activeColors, 280), 1350));
        } else if (rank === 2 || rank === 3) {
          // Twin angled side bursts for Silver & Bronze podium!
          confetti({
            particleCount: 55,
            angle: 60,
            spread: 70,
            startVelocity: 40,
            origin: { x: 0.08, y: 0.62 },
            colors: activeColors,
            shapes: ["square", "circle"],
            zIndex: 280,
            disableForReducedMotion: true,
          });
          confetti({
            particleCount: 55,
            angle: 120,
            spread: 70,
            startVelocity: 40,
            origin: { x: 0.92, y: 0.62 },
            colors: activeColors,
            shapes: ["square", "circle"],
            zIndex: 280,
            disableForReducedMotion: true,
          });
        } else {
          // Modest single celebratory pop for off-podium shield
          confetti({
            particleCount: 38,
            spread: 68,
            startVelocity: 24,
            origin: { x: 0.5, y: 0.5 },
            colors: activeColors,
            shapes: ["square"],
            zIndex: 280,
            disableForReducedMotion: true,
          });
        }
      } catch {
        // ignore confetti errors
      }
    };

    if (rank <= 3) {
      // === GRAND PODIUM GALA TIMELINE (4.1s) ===
      setPhase("drumroll");
      setCountdownNum(3);
      sfx.playWheelTick(0.35);

      timersRef.current.push(
        window.setTimeout(() => {
          setCountdownNum(2);
          sfx.playWheelTick(0.6);
        }, 420)
      );
      timersRef.current.push(
        window.setTimeout(() => {
          setCountdownNum(1);
          sfx.playWheelTick(0.9);
        }, 840)
      );

      // Act 2: Sweeping spotlights + avatar inside laurel wreath
      timersRef.current.push(
        window.setTimeout(() => {
          setPhase("entrance");
          setFlashKey((k) => k + 1);
          sfx.playLobbyJoin();
        }, 1280)
      );

      // Act 3: Bespoke iconic trophy slams onto carpeted podium + fireworks + cannons
      timersRef.current.push(
        window.setTimeout(() => {
          setPhase("trophy");
          setFlashKey((k) => k + 1);
          sfx.playWheelFanfare(true);
          fireConfetti();
        }, 2280)
      );

      // Act 4: Settled grand champion poster
      timersRef.current.push(
        window.setTimeout(() => {
          setPhase("settled");
        }, rank === 1 ? 4300 : 3850)
      );
    } else {
      // === CLEAN OFF-PODIUM SHIELD TIMELINE (2.9s) ===
      setPhase("drumroll");
      sfx.playWheelTick(0.28);
      timersRef.current.push(window.setTimeout(() => sfx.playWheelTick(0.55), 350));

      timersRef.current.push(
        window.setTimeout(() => {
          setPhase("entrance");
          setFlashKey((k) => k + 1);
          sfx.playLobbyJoin();
        }, 780)
      );

      timersRef.current.push(
        window.setTimeout(() => {
          setPhase("trophy");
          sfx.playWheelTick(0.8);
          fireConfetti();
        }, 1480)
      );

      timersRef.current.push(
        window.setTimeout(() => {
          setPhase("settled");
        }, 2850)
      );
    }

    return () => clearAll();
  }, [runId, rank, prefersReducedMotion, clearAll]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleSkip = () => {
    clearAll();
    setPhase("settled");
  };

  const handleReplay = () => {
    setRunId((id) => id + 1);
  };

  if (typeof document === "undefined") return null;

  const showCharacter = phase !== "drumroll";
  const showTrophy = phase === "trophy" || phase === "settled";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isNl ? `Trofee uitreiking: ${rank}e plaats` : `Trophy award: #${rank}`}
      className={`fixed inset-0 h-[100dvh] z-[240] ${theme.bgClass} text-white overflow-hidden select-none touch-none flex flex-col items-center justify-center`}
    >
      {/* Background: Podium gets grand grid + rotating rays + twin stadium spotlights */}
      {isPodium && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-8 pixel-grid-bg opacity-40 animate-pixel-grid-scroll"
          />
          <div
            aria-hidden="true"
            className="animate-cinema-rays absolute w-[120vmax] h-[120vmax] pointer-events-none opacity-55 will-change-transform"
            style={{ background: theme.rays }}
          />
          {showCharacter && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-6 left-[8%] sm:left-[18%] w-36 sm:w-52 h-[115vh] animate-podium-spot-left will-change-transform"
                style={{
                  background: theme.spotColor,
                  clipPath: "polygon(36% 0%, 64% 0%, 100% 100%, 0% 100%)",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-6 right-[8%] sm:right-[18%] w-36 sm:w-52 h-[115vh] animate-podium-spot-right will-change-transform"
                style={{
                  background: theme.spotColor,
                  clipPath: "polygon(36% 0%, 64% 0%, 100% 100%, 0% 100%)",
                }}
              />
            </>
          )}
        </>
      )}

      {/* Radial spotlight center glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{ background: theme.glow }}
      />

      {/* Soft scanlines for arcade gala feel on podium */}
      {isPodium && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pixel-scanlines opacity-30 pointer-events-none z-10"
        />
      )}

      {/* Impact flash */}
      {flashKey > 0 && (phase === "entrance" || phase === "trophy") && (
        <div
          key={flashKey}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 animate-pixel-flash z-30 ${theme.flashColor}`}
        />
      )}

      {/* Cinematic top & bottom letterbox bars */}
      <div
        aria-hidden="true"
        className={`absolute top-0 inset-x-0 h-14 sm:h-16 bg-black/95 border-b z-20 pointer-events-none ${
          isGold ? "border-amber-400/35" : isPodium ? "border-white/20" : "border-white/10"
        }`}
      />
      <div
        aria-hidden="true"
        className={`absolute bottom-0 inset-x-0 h-14 sm:h-16 bg-black/95 border-t z-20 pointer-events-none ${
          isGold ? "border-amber-400/35" : isPodium ? "border-white/20" : "border-white/10"
        }`}
      />

      {/* Top Skip / Close header */}
      <div className="absolute top-0 inset-x-0 h-14 sm:h-16 z-40 flex items-center justify-between px-4 sm:px-6 pt-[env(safe-area-inset-top)]">
        <span
          style={{ fontFamily: isPodium ? "var(--font-pixel)" : undefined }}
          className={`${
            isPodium ? "text-[8px] sm:text-[10px]" : "text-xs font-extrabold"
          } tracking-wider uppercase truncate ${theme.accentText}`}
        >
          {isPodium
            ? isNl
              ? "★ GRAND PODIUM GALA ★"
              : "★ GRAND PODIUM GALA ★"
            : isNl
            ? "EINDSTAND & SCHILD"
            : "RESULT & BADGE"}
        </span>

        {phase !== "settled" ? (
          <button
            type="button"
            onClick={handleSkip}
            className={`pointer-events-auto touch-manipulation inline-flex items-center gap-1.5 rounded-full font-extrabold cursor-pointer whitespace-nowrap active:scale-95 transition-transform ${
              isAndroid
                ? "px-5 py-2 min-h-[42px] text-sm bg-gradient-to-r from-cyan-300 via-sky-300 to-indigo-300 text-slate-950 border-2 border-white btn-skip-glow"
                : "px-4 py-1.5 min-h-[36px] text-xs bg-white/15 hover:bg-white/25 border border-white/25 text-white"
            }`}
          >
            <span>{isNl ? "Overslaan" : "Skip"}</span>
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="pointer-events-auto touch-manipulation inline-flex items-center gap-1.5 px-4 py-1.5 min-h-[36px] rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <span>{isNl ? "Sluiten" : "Close"}</span>
          </button>
        )}
      </div>

      {/* Main Stage */}
      <div className="relative z-20 flex flex-col items-center justify-center text-center px-4 sm:px-6 max-w-xl w-full gap-3 sm:gap-4">
        {/* === ACT 1: DISTINCT INTRO FOR PODIUM VS OFF-PODIUM === */}
        {phase === "drumroll" && isPodium && (
          <div className="flex flex-col items-center gap-5 animate-cinema-rise">
            <p
              style={{ fontFamily: "var(--font-pixel)" }}
              className={`text-xs sm:text-sm uppercase tracking-[0.2em] animate-pixel-blink ${theme.accentText}`}
            >
              {isNl ? "★ JE STAAT OP HET PODIUM! ★" : "★ YOU ARE ON THE PODIUM! ★"}
            </p>
            <div
              key={countdownNum}
              className={`w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-slate-950/95 border-[5px] ${theme.ringColor} flex items-center justify-center animate-pixel-pop shadow-2xl`}
            >
              <span
                style={{ fontFamily: "var(--font-pixel)" }}
                className={`text-5xl sm:text-6xl leading-none ${theme.accentText}`}
              >
                {countdownNum}
              </span>
            </div>
            <div className="w-56 h-3.5 bg-slate-950 border-2 border-amber-300/60 p-0.5 rounded-full overflow-hidden">
              <div className="h-full w-full bg-gradient-to-r from-amber-300 via-white to-amber-500 animate-pixel-bar-fill rounded-full" />
            </div>
          </div>
        )}

        {phase === "drumroll" && !isPodium && (
          <div className="flex flex-col items-center gap-4 animate-cinema-rise">
            <p className={`text-xs sm:text-sm font-extrabold uppercase tracking-[0.18em] ${theme.accentText}`}>
              {isNl ? "Jouw uitslag..." : "Your result..."}
            </p>
            <div className={`w-24 h-24 rounded-3xl bg-slate-900/95 border-2 ${theme.ringColor} flex items-center justify-center animate-pixel-shake`}>
              <span className={`text-3xl font-black font-display ${theme.accentText}`}>#{rank}</span>
            </div>
          </div>
        )}

        {/* === ACTS 2-4: GRAND PODIUM GALA (1ST, 2ND, 3RD) === */}
        {showCharacter && isPodium && (
          <>
            {/* Unfurling Royal Banner */}
            <div
              className={`inline-flex items-center gap-2 px-5 py-1.5 rounded-full border-2 font-mono text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.18em] animate-banner-unfurl ${theme.badgeClass}`}
            >
              <span>{theme.badge}</span>
            </div>

            {/* Grand Stage Lockup */}
            <div className="relative flex flex-col items-center justify-end w-full pt-2 sm:pt-3">
              {/* Shockwave rings */}
              <span
                key={`ring-${phase}`}
                aria-hidden="true"
                className={`animate-cinema-ring absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 sm:w-80 sm:h-80 rounded-full border-[3px] ${theme.ringColor} pointer-events-none`}
              />

              {/* Animated pixel fireworks behind winner */}
              {showTrophy && (
                <>
                  <FireworkRingSvg
                    className="pointer-events-none absolute -top-2 left-0 sm:left-4 w-16 h-16 sm:w-20 sm:h-20 animate-podium-firework"
                    color={theme.starA}
                    accent={theme.starB}
                  />
                  <FireworkRingSvg
                    className="pointer-events-none absolute -top-1 right-0 sm:right-4 w-14 h-14 sm:w-20 sm:h-20 animate-podium-firework"
                    color={theme.starB}
                    accent={theme.starA}
                  />
                  <PixelStarBurst className="absolute left-6 sm:left-14 bottom-24 w-5 h-5 animate-pixel-star" color={theme.starA} />
                  <PixelStarBurst className="absolute right-6 sm:right-14 bottom-28 w-5 h-5 animate-pixel-star" color={theme.starB} />
                </>
              )}

              {/* Laurel-Framed Avatar + Iconic Podium Trophy */}
              <div className="relative flex items-end justify-center gap-1 sm:gap-4 z-10">
                {/* Player's REAL Character framed by Laurel Wreath */}
                <div className="relative flex flex-col items-center animate-avatar-hero">
                  {isGold && (
                    <div className={`mb-0.5 z-20 ${showTrophy ? "animate-pixel-crown-bob" : "animate-pixel-crown-drop"}`}>
                      <PixelCrownTop className="w-14 h-9 sm:w-16 sm:h-11" />
                    </div>
                  )}
                  <div className="relative flex items-center justify-center">
                    <LaurelWreathSvg
                      rank={rank as 1 | 2 | 3}
                      className="pointer-events-none absolute -inset-4 sm:-inset-5 w-[calc(100%+2rem)] sm:w-[calc(100%+2.5rem)] h-[calc(100%+2rem)] sm:h-[calc(100%+2.5rem)] animate-laurel-pop z-0"
                    />
                    <div className={`relative p-1.5 rounded-full bg-gradient-to-tr ${theme.ringGradient} shadow-2xl z-10`}>
                      <img
                        src={playerAvatarUrl}
                        alt={playerName}
                        className={`${
                          isGold ? "w-28 h-28 sm:w-36 sm:h-36" : "w-24 h-24 sm:w-32 sm:h-32"
                        } rounded-full object-cover bg-slate-950 border-4 border-slate-950`}
                      />
                      {isVerified && (
                        <span className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-sky-500 border-3 border-slate-950 text-white text-xs font-black flex items-center justify-center">
                          ✓
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bespoke Iconic Trophy (Winged Gold Chalice / Silver Spire / Bronze Cup) */}
                {showTrophy && (
                  <div className="relative -ml-3 sm:-ml-4 mb-0.5 overflow-visible z-20">
                    <div className={phase === "trophy" ? "animate-trophy-drop" : "animate-trophy-float"}>
                      {isGold ? (
                        <RoyalGoldChaliceSvg className="w-36 h-32 sm:w-48 sm:h-40" />
                      ) : isSilver ? (
                        <PlatinumStarSpireSvg className="w-32 h-32 sm:w-40 sm:h-40" />
                      ) : (
                        <HeroicBronzeCupSvg className="w-32 h-30 sm:w-40 sm:h-36" />
                      )}
                    </div>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
                    >
                      <div className="absolute inset-y-0 left-0 w-10 bg-white/40 animate-trophy-beam" />
                    </div>
                  </div>
                )}
              </div>

              {/* Grand Carpeted 3-Step Podium Block */}
              <div className="relative w-72 sm:w-[26rem] -mt-3 flex flex-col items-center animate-podium-carpet z-0">
                <div
                  className={`w-full ${
                    isGold ? "h-16 sm:h-20" : isSilver ? "h-14 sm:h-16" : "h-13 sm:h-15"
                  } rounded-t-2xl flex items-center justify-between px-6 sm:px-8 relative overflow-hidden ${theme.pedestalClass}`}
                >
                  {/* Center velvet carpet runner */}
                  <div
                    aria-hidden="true"
                    className={`absolute inset-y-0 left-1/2 -translate-x-1/2 w-14 sm:w-16 opacity-95 ${theme.carpetClass}`}
                  />
                  <span
                    style={{ fontFamily: "var(--font-pixel)" }}
                    className="relative z-10 text-2xl sm:text-3xl leading-none"
                  >
                    #{rank}
                  </span>
                  <span
                    style={{ fontFamily: "var(--font-pixel)" }}
                    className="relative z-10 text-[10px] sm:text-xs text-white leading-none"
                  >
                    {isGold ? "I" : isSilver ? "II" : "III"}
                  </span>
                  <span className="relative z-10 font-mono font-extrabold text-sm sm:text-base tabular-nums">
                    {score.toLocaleString("nl-NL")} pt
                  </span>
                </div>
                {/* Wide lower podium step */}
                <div
                  className={`w-[108%] h-3.5 sm:h-4 rounded-b-md border-2 border-slate-950 ${
                    isGold
                      ? "bg-amber-900"
                      : isSilver
                      ? "bg-slate-600"
                      : "bg-amber-950"
                  }`}
                />
              </div>
            </div>

            {/* Grand Title */}
            <div className="space-y-1 pt-1">
              <h2
                className={`text-4xl sm:text-5xl font-extrabold font-display tracking-tight leading-none ${
                  isGold ? "text-amber-200" : isSilver ? "text-white" : "text-orange-200"
                }`}
              >
                {theme.title}
              </h2>
              <p className={`text-lg sm:text-xl font-extrabold truncate max-w-sm mx-auto ${theme.accentText}`}>
                {playerName}
              </p>
              <p className="text-sm sm:text-base text-slate-200/90 font-medium">
                {theme.subtitle}
                {totalPlayers > 0 && (
                  <span className="text-white/60"> ({rank}/{totalPlayers})</span>
                )}
              </p>
            </div>
          </>
        )}

        {/* === ACTS 2-4: CLEAN OFF-PODIUM SHIELD AWARD (4TH, 5TH, 6TH, ...) === */}
        {showCharacter && !isPodium && (
          <>
            <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border font-mono text-[11px] font-bold uppercase tracking-[0.14em] animate-cinema-rise ${theme.badgeClass}`}>
              <span>{theme.badge}</span>
            </div>

            <div className="relative flex flex-col items-center gap-3 pt-2">
              <div className="relative flex items-center justify-center gap-3">
                {/* Clean avatar card */}
                <div className="relative animate-avatar-hero">
                  <div className={`p-1 rounded-full bg-gradient-to-tr ${theme.ringGradient} shadow-lg`}>
                    <img
                      src={playerAvatarUrl}
                      alt={playerName}
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover bg-slate-950 border-3 border-slate-950"
                    />
                  </div>
                  {isVerified && (
                    <span className="absolute bottom-0.5 right-0.5 w-6 h-6 rounded-full bg-sky-500 border-2 border-slate-950 text-white text-[10px] font-black flex items-center justify-center">
                      ✓
                    </span>
                  )}
                </div>

                {/* Clean Shield Badge Trophy */}
                {showTrophy && (
                  <div className="animate-trophy-drop">
                    <FinalistShieldCupSvg rank={rank} className="w-24 h-28 sm:w-28 sm:h-32" />
                  </div>
                )}
              </div>

              {/* Clean summary plaque */}
              <div className={`w-64 sm:w-72 rounded-2xl px-5 py-3 flex items-center justify-between ${theme.pedestalClass}`}>
                <span className={`font-display font-black text-xl ${theme.accentText}`}>#{rank}</span>
                <span className="font-mono font-bold text-sm tabular-nums text-white">
                  {score.toLocaleString("nl-NL")} pt
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <h2 className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight text-white leading-none">
                {theme.title}
              </h2>
              <p className={`text-base sm:text-lg font-bold truncate max-w-sm mx-auto ${theme.accentText}`}>
                {playerName}
              </p>
              <p className="text-sm text-slate-300 font-medium">
                {theme.subtitle}
                {totalPlayers > 0 && (
                  <span className="text-white/55"> ({rank}/{totalPlayers})</span>
                )}
              </p>
            </div>
          </>
        )}

        {/* Action buttons once settled */}
        {phase === "settled" && (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2 animate-cinema-rise">
            <button
              type="button"
              onClick={handleReplay}
              className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border-2 border-white/25 text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isNl ? "Opnieuw" : "Replay"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`min-h-[46px] px-6 py-2.5 rounded-2xl font-extrabold text-sm inline-flex items-center gap-2 cursor-pointer whitespace-nowrap active:scale-95 transition-transform ${
                isGold
                  ? "bg-amber-400 hover:bg-amber-300 text-slate-950"
                  : isSilver
                  ? "bg-slate-200 hover:bg-white text-slate-950"
                  : isBronze
                  ? "bg-orange-400 hover:bg-orange-300 text-slate-950"
                  : "bg-indigo-500 hover:bg-indigo-400 text-white"
              }`}
            >
              <span>{isNl ? "Bekijk eindstand" : "See final results"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
