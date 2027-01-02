import React, { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { Check, Pause, Play, Share2, X } from "lucide-react";
import {
  QuizRecapData,
  RecapAchievement,
  computeRecapSummary,
  formatReactionSeconds,
} from "../recapStorage";
import { sfx } from "../soundManager";

interface QuizRecapCinematicProps {
  recap: QuizRecapData | null;
  quizTitle: string;
  playerName: string;
  playerAvatarUrl: string;
  isVerified?: boolean;
  totalQuestions: number;
  finalScore: number;
  finalRank: number | null;
  totalPlayers: number;
  lang?: "nl" | "en";
  onClose: () => void;
}

const SLIDE_COUNT = 8;
const SLIDE_DURATION_MS = 3000;

const SLIDE_BG_CLASSES = [
  "bg-[#090d20]",
  "bg-[#061812]",
  "bg-[#041422]",
  "bg-[#160824]",
  "bg-[#0a1326]",
  "bg-[#1a0a06]",
  "bg-[#110a24]",
  "bg-[#0d0a1f]",
];

const SLIDE_FLASH_COLORS = [
  "bg-indigo-200",
  "bg-emerald-200",
  "bg-cyan-200",
  "bg-fuchsia-200",
  "bg-sky-200",
  "bg-amber-200",
  "bg-violet-200",
  "bg-yellow-100",
];

const STAGE_LABELS_NL = [
  "STAGE 1 · RECAP",
  "STAGE 2 · GOED/FOUT",
  "STAGE 3 · TURBO",
  "STAGE 4 · KLEUREN",
  "STAGE 5 · GRAFIEK",
  "STAGE 6 · COMBO",
  "STAGE 7 · MEDAILLES",
  "STAGE 8 · VICTORY",
];

const STAGE_LABELS_EN = [
  "STAGE 1 · RECAP",
  "STAGE 2 · ACCURACY",
  "STAGE 3 · TURBO",
  "STAGE 4 · COLORS",
  "STAGE 5 · CHART",
  "STAGE 6 · COMBO",
  "STAGE 7 · MEDALS",
  "STAGE 8 · VICTORY",
];

const SPEED_LINES = [
  { top: "16%", width: "26%", delay: "0s", dur: "0.7s", color: "bg-cyan-300/80" },
  { top: "28%", width: "16%", delay: "0.2s", dur: "0.58s", color: "bg-white/75" },
  { top: "44%", width: "34%", delay: "0.1s", dur: "0.78s", color: "bg-sky-400/75" },
  { top: "62%", width: "22%", delay: "0.32s", dur: "0.65s", color: "bg-cyan-200/75" },
  { top: "75%", width: "28%", delay: "0.14s", dur: "0.8s", color: "bg-blue-300/70" },
  { top: "86%", width: "14%", delay: "0.4s", dur: "0.6s", color: "bg-white/65" },
];

const EMBER_BLOCKS = [
  { left: "8%", size: "w-2.5 h-2.5", delay: "0s", dur: "2.0s", color: "bg-amber-300" },
  { left: "20%", size: "w-3 h-3", delay: "0.4s", dur: "2.4s", color: "bg-orange-400" },
  { left: "34%", size: "w-2 h-2", delay: "0.7s", dur: "1.9s", color: "bg-yellow-200" },
  { left: "48%", size: "w-2.5 h-2.5", delay: "0.2s", dur: "2.2s", color: "bg-rose-400" },
  { left: "62%", size: "w-3 h-3", delay: "0.6s", dur: "2.1s", color: "bg-amber-400" },
  { left: "76%", size: "w-2 h-2", delay: "0.9s", dur: "2.3s", color: "bg-orange-300" },
  { left: "90%", size: "w-2.5 h-2.5", delay: "0.25s", dur: "1.95s", color: "bg-yellow-300" },
];

// Pure CSS GPU-only zero-lag 8-bit confetti squares for the finale!
const PIXEL_CONFETTI = [
  { left: "4%", color: "bg-amber-300", size: "w-2.5 h-2.5", dur: "2.6s", delay: "0s", x: "26px", r: "420deg" },
  { left: "11%", color: "bg-sky-400", size: "w-2 h-2", dur: "3.1s", delay: "0.4s", x: "-18px", r: "-380deg" },
  { left: "18%", color: "bg-rose-400", size: "w-3 h-3", dur: "2.8s", delay: "0.9s", x: "22px", r: "520deg" },
  { left: "26%", color: "bg-emerald-400", size: "w-2 h-2", dur: "3.3s", delay: "0.2s", x: "-24px", r: "360deg" },
  { left: "34%", color: "bg-yellow-200", size: "w-2.5 h-2.5", dur: "2.5s", delay: "1.1s", x: "18px", r: "-460deg" },
  { left: "42%", color: "bg-fuchsia-400", size: "w-2 h-2", dur: "3.0s", delay: "0.6s", x: "-14px", r: "480deg" },
  { left: "52%", color: "bg-cyan-300", size: "w-2.5 h-2.5", dur: "2.7s", delay: "0.1s", x: "20px", r: "-420deg" },
  { left: "60%", color: "bg-amber-400", size: "w-2 h-2", dur: "3.2s", delay: "0.8s", x: "-26px", r: "540deg" },
  { left: "68%", color: "bg-white", size: "w-2 h-2", dur: "2.9s", delay: "0.3s", x: "16px", r: "-340deg" },
  { left: "76%", color: "bg-emerald-300", size: "w-3 h-3", dur: "2.6s", delay: "1.0s", x: "-22px", r: "460deg" },
  { left: "84%", color: "bg-violet-400", size: "w-2 h-2", dur: "3.1s", delay: "0.5s", x: "24px", r: "-500deg" },
  { left: "92%", color: "bg-yellow-300", size: "w-2.5 h-2.5", dur: "2.8s", delay: "0.7s", x: "-18px", r: "440deg" },
];

function getArcadeGrade(accuracyPct: number, finalRank: number | null): { grade: string; color: string } {
  if (finalRank === 1 || accuracyPct >= 95) return { grade: "S+", color: "text-amber-300 border-amber-300 bg-amber-950" };
  if (accuracyPct >= 85) return { grade: "S", color: "text-emerald-300 border-emerald-300 bg-emerald-950" };
  if (accuracyPct >= 70) return { grade: "A", color: "text-cyan-300 border-cyan-300 bg-cyan-950" };
  if (accuracyPct >= 50) return { grade: "B", color: "text-indigo-200 border-indigo-300 bg-indigo-950" };
  return { grade: "C", color: "text-rose-200 border-rose-300 bg-rose-950" };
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

function PixelCrownMini({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 8" className={`pixelated ${className}`} fill="none" aria-hidden="true">
      <rect x="1" y="2" width="2" height="5" fill="#fbbf24" />
      <rect x="5" y="0" width="2" height="7" fill="#fde047" />
      <rect x="9" y="2" width="2" height="5" fill="#fbbf24" />
      <rect x="1" y="4" width="10" height="3" fill="#f59e0b" />
      <rect x="2" y="6" width="8" height="1" fill="#fde047" />
      <rect x="5" y="4" width="2" height="1" fill="#38bdf8" />
    </svg>
  );
}

function PixelFlameIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 14" className={`pixelated ${className}`} fill="none" aria-hidden="true">
      <rect x="5" y="0" width="2" height="2" fill="#f97316" />
      <rect x="4" y="2" width="4" height="2" fill="#f97316" />
      <rect x="3" y="4" width="6" height="2" fill="#ea580c" />
      <rect x="2" y="6" width="8" height="4" fill="#f97316" />
      <rect x="3" y="10" width="6" height="2" fill="#ea580c" />
      <rect x="4" y="12" width="4" height="1" fill="#c2410c" />
      <rect x="5" y="4" width="2" height="2" fill="#fbbf24" />
      <rect x="4" y="6" width="4" height="4" fill="#fbbf24" />
      <rect x="5" y="7" width="2" height="3" fill="#fef08a" />
    </svg>
  );
}

function PixelBoltIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 14" className={`pixelated ${className}`} fill="none" aria-hidden="true">
      <rect x="5" y="0" width="3" height="2" fill="#67e8f9" />
      <rect x="4" y="2" width="3" height="2" fill="#22d3ee" />
      <rect x="2" y="4" width="6" height="2" fill="#ffffff" />
      <rect x="1" y="6" width="8" height="2" fill="#22d3ee" />
      <rect x="4" y="8" width="4" height="2" fill="#06b6d4" />
      <rect x="3" y="10" width="3" height="2" fill="#22d3ee" />
      <rect x="2" y="12" width="2" height="2" fill="#67e8f9" />
    </svg>
  );
}

function PixelCheckIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 9 7" className={`pixelated ${className}`} fill="none" aria-hidden="true">
      <rect x="7" y="0" width="2" height="2" fill="#6ee7b7" />
      <rect x="6" y="1" width="2" height="2" fill="#34d399" />
      <rect x="5" y="2" width="2" height="2" fill="#34d399" />
      <rect x="4" y="3" width="2" height="2" fill="#10b981" />
      <rect x="2" y="4" width="3" height="2" fill="#34d399" />
      <rect x="1" y="3" width="2" height="2" fill="#6ee7b7" />
      <rect x="0" y="2" width="2" height="2" fill="#6ee7b7" />
    </svg>
  );
}

function PixelCrossIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 7 7" className={`pixelated ${className}`} fill="none" aria-hidden="true">
      <rect x="0" y="0" width="2" height="2" fill="#fda4af" />
      <rect x="5" y="0" width="2" height="2" fill="#fda4af" />
      <rect x="1" y="1" width="2" height="2" fill="#fb7185" />
      <rect x="4" y="1" width="2" height="2" fill="#fb7185" />
      <rect x="2" y="2" width="3" height="3" fill="#f43f5e" />
      <rect x="1" y="4" width="2" height="2" fill="#fb7185" />
      <rect x="4" y="4" width="2" height="2" fill="#fb7185" />
      <rect x="0" y="5" width="2" height="2" fill="#fda4af" />
      <rect x="5" y="5" width="2" height="2" fill="#fda4af" />
    </svg>
  );
}

function PixelTrophyMini({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={`pixelated ${className}`} fill="none" aria-hidden="true">
      <rect x="2" y="1" width="8" height="2" fill="#fef08a" />
      <rect x="1" y="2" width="1" height="3" fill="#f59e0b" />
      <rect x="10" y="2" width="1" height="3" fill="#f59e0b" />
      <rect x="2" y="3" width="8" height="4" fill="#fbbf24" />
      <rect x="3" y="3" width="2" height="3" fill="#fef08a" />
      <rect x="3" y="7" width="6" height="1" fill="#f59e0b" />
      <rect x="5" y="8" width="2" height="2" fill="#d97706" />
      <rect x="3" y="10" width="6" height="2" fill="#78350f" />
      <rect x="4" y="10" width="4" height="1" fill="#fde047" />
    </svg>
  );
}

function AchievementIcon({ type }: { type: RecapAchievement["icon"] }) {
  if (type === "crown") return <PixelCrownMini className="w-8 h-6" />;
  if (type === "bolt") return <PixelBoltIcon className="w-5 h-7" />;
  if (type === "flame") return <PixelFlameIcon className="w-6 h-7" />;
  if (type === "target") return <span style={{ fontFamily: "var(--font-pixel)" }} className="text-base text-emerald-300">◎</span>;
  if (type === "trend") return <span style={{ fontFamily: "var(--font-pixel)" }} className="text-base text-sky-300">▲</span>;
  if (type === "palette") return <span style={{ fontFamily: "var(--font-pixel)" }} className="text-base text-fuchsia-300">◆</span>;
  if (type === "star") return <PixelStarBurst className="w-6 h-6" color="#c4b5fd" />;
  return <PixelTrophyMini className="w-7 h-7" />;
}

function PixelCorners({ color = "bg-amber-300" }: { color?: string }) {
  return (
    <>
      <span aria-hidden="true" className={`pointer-events-none absolute -top-1 -left-1 w-2.5 h-2.5 ${color}`} />
      <span aria-hidden="true" className={`pointer-events-none absolute -top-1 -right-1 w-2.5 h-2.5 ${color}`} />
      <span aria-hidden="true" className={`pointer-events-none absolute -bottom-1 -left-1 w-2.5 h-2.5 ${color}`} />
      <span aria-hidden="true" className={`pointer-events-none absolute -bottom-1 -right-1 w-2.5 h-2.5 ${color}`} />
    </>
  );
}

export default function QuizRecapCinematic({
  recap,
  quizTitle,
  playerName,
  playerAvatarUrl,
  isVerified = false,
  totalQuestions,
  finalScore,
  finalRank,
  totalPlayers,
  lang = "nl",
  onClose,
}: QuizRecapCinematicProps) {
  const isNl = lang === "nl";
  const [slide, setSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [shareStatus, setShareStatus] = useState<"idle" | "saving" | "done">("idle");
  const [animatedScore, setAnimatedScore] = useState(0);
  const [animatedPct, setAnimatedPct] = useState(0);
  const [animatedMs, setAnimatedMs] = useState(0);
  const [animatedStreak, setAnimatedStreak] = useState(0);
  const [flashCount, setFlashCount] = useState(0);
  const elapsedRef = useRef(0);
  const holdTimerRef = useRef<number | null>(null);
  const heldLongEnoughRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const isAndroid =
    typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

  const summary = useMemo(
    () =>
      computeRecapSummary(recap, {
        totalQuestions,
        finalScore,
        finalRank,
        totalPlayers,
      }),
    [recap, totalQuestions, finalScore, finalRank, totalPlayers]
  );

  const gradeInfo = useMemo(
    () => getArcadeGrade(summary.accuracyPct, finalRank),
    [summary.accuracyPct, finalRank]
  );

  const effectivePaused = isPaused || isHolding;

  // Reset elapsed when changing slide
  useEffect(() => {
    elapsedRef.current = 0;
    setProgress(0);
  }, [slide]);

  // Snappy 3.0s auto-advance story timer that resumes cleanly from exact position
  useEffect(() => {
    if (effectivePaused || slide >= SLIDE_COUNT - 1) return;

    const tickMs = 50;
    const interval = window.setInterval(() => {
      elapsedRef.current += tickMs;
      const pct = Math.min(100, (elapsedRef.current / SLIDE_DURATION_MS) * 100);
      setProgress(pct);
      if (elapsedRef.current >= SLIDE_DURATION_MS) {
        window.clearInterval(interval);
        elapsedRef.current = 0;
        setSlide((s) => Math.min(SLIDE_COUNT - 1, s + 1));
      }
    }, tickMs);

    return () => window.clearInterval(interval);
  }, [slide, effectivePaused]);

  // Fast count-up animations + crisp sound cues (ZERO canvas-confetti lag!)
  useEffect(() => {
    setFlashCount((c) => c + 1);

    if (slide === 0) {
      sfx.playLobbyJoin();
      if (prefersReducedMotion || finalScore === 0) {
        setAnimatedScore(finalScore);
      } else {
        setAnimatedScore(0);
        let frame = 0;
        const totalFrames = 15;
        const t = window.setInterval(() => {
          frame++;
          const eased = 1 - Math.pow(1 - frame / totalFrames, 3);
          setAnimatedScore(Math.round(finalScore * eased));
          if (frame >= totalFrames) window.clearInterval(t);
        }, 24);
        return () => window.clearInterval(t);
      }
    }

    if (slide === 1) {
      sfx.playWheelTick(0.45);
      const target = summary.accuracyPct;
      if (prefersReducedMotion || target === 0) {
        setAnimatedPct(target);
      } else {
        setAnimatedPct(0);
        let frame = 0;
        const totalFrames = 16;
        const t = window.setInterval(() => {
          frame++;
          const eased = 1 - Math.pow(1 - frame / totalFrames, 3);
          setAnimatedPct(Math.round(target * eased));
          if (frame >= totalFrames) window.clearInterval(t);
        }, 24);
        return () => window.clearInterval(t);
      }
    }

    if (slide === 2) {
      sfx.playWheelTick(0.6);
      if (summary.avgReactionMs !== null) {
        const target = summary.avgReactionMs;
        if (prefersReducedMotion) {
          setAnimatedMs(target);
        } else {
          setAnimatedMs(0);
          let frame = 0;
          const totalFrames = 16;
          const t = window.setInterval(() => {
            frame++;
            const eased = 1 - Math.pow(1 - frame / totalFrames, 3);
            setAnimatedMs(Math.round(target * eased));
            if (frame >= totalFrames) window.clearInterval(t);
          }, 24);
          return () => window.clearInterval(t);
        }
      }
    }

    if (slide === 3 || slide === 4 || slide === 6) {
      sfx.playWheelTick(0.55 + slide * 0.06);
    }

    if (slide === 5) {
      sfx.playWheelTick(0.9);
      const target = summary.bestStreak;
      if (prefersReducedMotion || target === 0) {
        setAnimatedStreak(target);
      } else {
        setAnimatedStreak(0);
        let current = 0;
        const t = window.setInterval(() => {
          current++;
          setAnimatedStreak(Math.min(target, current));
          if (current >= target) window.clearInterval(t);
        }, 85);
        return () => window.clearInterval(t);
      }
    }

    if (slide === SLIDE_COUNT - 1) {
      sfx.playWheelFanfare(true);
    }
  }, [
    slide,
    finalScore,
    summary.accuracyPct,
    summary.avgReactionMs,
    summary.bestStreak,
    prefersReducedMotion,
  ]);

  // Keyboard navigation (Space toggles pause/resume)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
      if (e.key === "ArrowRight") {
        setSlide((s) => Math.min(SLIDE_COUNT - 1, s + 1));
      }
      if (e.key === "ArrowLeft") {
        setSlide((s) => Math.max(0, s - 1));
      }
      if (e.key === " ") {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleSharePoster = useCallback(async () => {
    if (shareStatus === "saving") return;
    setShareStatus("saving");
    try {
      const W = 720;
      const H = 900;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("No 2D context");

      // Background
      ctx.fillStyle = "#090d20";
      ctx.fillRect(0, 0, W, H);

      // Subtle pixel grid
      ctx.strokeStyle = "rgba(99, 102, 241, 0.16)";
      ctx.lineWidth = 2;
      for (let x = 0; x < W; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y < H; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Outer gold arcade border
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 10;
      ctx.strokeRect(28, 28, W - 56, H - 56);
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 3;
      ctx.strokeRect(42, 42, W - 84, H - 84);

      // Corner pixels
      const drawCorner = (x: number, y: number) => {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x, y, 16, 16);
      };
      drawCorner(20, 20);
      drawCorner(W - 36, 20);
      drawCorner(20, H - 36);
      drawCorner(W - 36, H - 36);

      // Header
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 28px monospace";
      ctx.textAlign = "center";
      ctx.fillText("★ QUIZ RECAP ★", W / 2, 108);

      ctx.fillStyle = "#c7d2fe";
      ctx.font = "bold 22px monospace";
      ctx.fillText(quizTitle.slice(0, 32), W / 2, 148);

      // Avatar frame (best effort with CORS)
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(W / 2 - 66, 178, 132, 132);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(W / 2 - 58, 186, 116, 116);
      if (playerAvatarUrl) {
        try {
          const img = new Image();
          img.crossOrigin = "anonymous";
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error("img failed"));
            img.src = playerAvatarUrl;
          });
          ctx.drawImage(img, W / 2 - 58, 186, 116, 116);
        } catch {
          ctx.fillStyle = "#38bdf8";
          ctx.font = "bold 52px monospace";
          ctx.fillText((playerName || "P").slice(0, 1).toUpperCase(), W / 2, 262);
        }
      }

      // Rank & Grade badges
      if (finalRank !== null) {
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(W / 2 - 74, 294, 148, 38);
        ctx.fillStyle = "#020617";
        ctx.font = "bold 22px monospace";
        ctx.fillText(`#${finalRank}${totalPlayers > 0 ? `/${totalPlayers}` : ""}`, W / 2, 321);
      }

      // Player Name & Title
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 36px monospace";
      ctx.fillText((playerName || "Speler").slice(0, 20), W / 2, 388);

      ctx.fillStyle = "#fde047";
      ctx.font = "bold 26px monospace";
      ctx.fillText((isNl ? summary.personalityTitleNl : summary.personalityTitleEn).toUpperCase(), W / 2, 430);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 20px monospace";
      ctx.fillText(`GRADE: ${gradeInfo.grade}  •  ${finalScore.toLocaleString("nl-NL")} PT`, W / 2, 468);

      // 4 Stat boxes
      const stats = [
        { label: isNl ? "GOED / FOUT" : "OK / MISS", val: `${summary.correctCount}/${summary.wrongCount} (${summary.accuracyPct}%)`, border: "#34d399", labelColor: "#6ee7b7" },
        { label: isNl ? "SNELHEID" : "SPEED", val: formatReactionSeconds(summary.avgReactionMs, lang), border: "#22d3ee", labelColor: "#67e8f9" },
        { label: "MAX COMBO", val: `${summary.bestStreak}×`, border: "#fb923c", labelColor: "#fdba74" },
        { label: isNl ? "TOP KLEUR" : "COLOR", val: summary.favoriteColor ? `${summary.favoriteColor.shape} ${isNl ? summary.favoriteColor.nameNl : summary.favoriteColor.nameEn}` : "—", border: "#e879f9", labelColor: "#f0abfc" },
      ];
      stats.forEach((st, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = 72 + col * 298;
        const by = 508 + row * 124;
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(bx, by, 278, 106);
        ctx.strokeStyle = st.border;
        ctx.lineWidth = 4;
        ctx.strokeRect(bx, by, 278, 106);
        ctx.textAlign = "left";
        ctx.fillStyle = st.labelColor;
        ctx.font = "bold 16px monospace";
        ctx.fillText(st.label, bx + 20, by + 36);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 28px monospace";
        ctx.fillText(st.val, bx + 20, by + 78);
      });

      // Unlocked medals strip
      ctx.textAlign = "center";
      ctx.fillStyle = "#c4b5fd";
      ctx.font = "bold 18px monospace";
      const medalText = summary.achievements.map((a) => (isNl ? a.titleNl : a.titleEn)).join("  ★  ");
      ctx.fillText(medalText.slice(0, 44), W / 2, 796);

      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.font = "bold 16px monospace";
      ctx.fillText("KAHOTI 8-BIT RECAP", W / 2, 842);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (!blob) throw new Error("Blob creation failed");

      const fileName = `kahoti-recap-${(playerName || "speler").replace(/[^a-z0-9]/gi, "_").toLowerCase()}.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      if (navigator.canShare && navigator.canShare({ files: [file] }) && typeof navigator.share === "function") {
        await navigator.share({
          files: [file],
          title: quizTitle,
          text: isNl
            ? `Mijn Quiz Recap voor ${quizTitle}: ${finalScore.toLocaleString("nl-NL")} punten (${summary.accuracyPct}% goed)!`
            : `My Quiz Recap for ${quizTitle}: ${finalScore.toLocaleString("nl-NL")} points (${summary.accuracyPct}% correct)!`,
        });
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      }

      setShareStatus("done");
      window.setTimeout(() => setShareStatus("idle"), 2200);
    } catch {
      setShareStatus("idle");
    }
  }, [
    shareStatus,
    quizTitle,
    playerName,
    playerAvatarUrl,
    finalRank,
    totalPlayers,
    finalScore,
    gradeInfo.grade,
    isNl,
    lang,
    summary,
  ]);

  if (typeof document === "undefined") return null;

  const goPrev = () => setSlide((s) => Math.max(0, s - 1));
  const goNext = () => {
    if (slide < SLIDE_COUNT - 1) {
      setSlide((s) => s + 1);
    } else {
      onClose();
    }
  };
  const handleReplay = () => {
    elapsedRef.current = 0;
    setSlide(0);
    setProgress(0);
    setIsPaused(false);
    setIsHolding(false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    heldLongEnoughRef.current = false;
    if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      heldLongEnoughRef.current = true;
      setIsHolding(true);
    }, 140);
  };

  const handlePointerEnd = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setIsHolding(false);
  };

  const handleStageTap = (e: React.MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    if (heldLongEnoughRef.current) {
      heldLongEnoughRef.current = false;
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (x < rect.width * 0.3) {
      goPrev();
    } else if (slide < SLIDE_COUNT - 1) {
      goNext();
    }
  };

  // 12-block chunky 8-bit HP/Accuracy meter
  const totalHpBlocks = 12;
  const filledHpBlocks = Math.round((animatedPct / 100) * totalHpBlocks);

  // Speedometer needle angle (-110deg slow -> +110deg blazing fast)
  const avgSec = summary.avgReactionMs !== null ? summary.avgReactionMs / 1000 : 6;
  const speedRatio = Math.max(0, Math.min(1, 1 - (avgSec - 0.6) / 10));
  const needleAngle = -110 + speedRatio * 220;

  // Score-per-question bar chart max
  const maxQPoints = Math.max(
    1,
    ...summary.timeline.map((t) => Math.max(0, t.pointsDelta || 0))
  );

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isNl ? "Quiz Recap" : "Quiz Recap"}
      className={`fixed inset-0 h-[100dvh] z-[245] ${SLIDE_BG_CLASSES[slide]} text-white overflow-hidden select-none touch-none flex flex-col transition-colors duration-200`}
    >
      {/* GLOBAL 8-BIT GRID (lightweight static on finale so GPU stays 60-120fps) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-8 pixel-grid-bg opacity-45 ${
          slide < SLIDE_COUNT - 1 ? "animate-pixel-grid-scroll" : ""
        }`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 pixel-scanlines opacity-35 z-30"
      />

      {/* === PER-SLIDE GPU-ONLY BACKGROUNDS === */}
      {slide === 0 && (
        <div
          aria-hidden="true"
          className="animate-cinema-rays absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[115vmax] h-[115vmax] pointer-events-none opacity-45 will-change-transform"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg 16deg, rgba(129,140,248,0.34) 16deg 30deg, transparent 30deg 64deg, rgba(251,191,36,0.26) 64deg 78deg, transparent 78deg 120deg, rgba(192,132,252,0.3) 120deg 134deg, transparent 134deg 180deg, rgba(56,189,248,0.28) 180deg 194deg, transparent 194deg 244deg, rgba(251,191,36,0.24) 244deg 258deg, transparent 258deg 308deg, rgba(129,140,248,0.32) 308deg 322deg, transparent 322deg 360deg)",
          }}
        />
      )}

      {slide === 1 && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
          <span className="animate-cinema-ring w-64 h-64 border-[4px] border-emerald-400/60" />
        </div>
      )}

      {slide === 2 && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {SPEED_LINES.map((line, i) => (
            <div
              key={i}
              className={`absolute left-0 h-2.5 ${line.color} animate-recap-speed-line will-change-transform`}
              style={{
                top: line.top,
                width: line.width,
                animationDelay: line.delay,
                animationDuration: line.dur,
              }}
            />
          ))}
        </div>
      )}

      {slide === 3 && (
        <div
          aria-hidden="true"
          className="animate-cinema-rays absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[115vmax] h-[115vmax] pointer-events-none opacity-40 will-change-transform"
          style={{
            background:
              "conic-gradient(from 0deg, rgba(239,68,68,0.3) 0deg 60deg, rgba(59,130,246,0.3) 60deg 120deg, rgba(234,179,8,0.26) 120deg 180deg, rgba(34,197,94,0.26) 180deg 240deg, rgba(168,85,247,0.3) 240deg 300deg, rgba(249,115,22,0.28) 300deg 360deg)",
          }}
        />
      )}

      {slide === 5 && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {EMBER_BLOCKS.map((p, i) => (
            <span
              key={i}
              className={`absolute bottom-0 ${p.size} ${p.color} animate-recap-ember will-change-transform`}
              style={{
                left: p.left,
                animationDelay: p.delay,
                animationDuration: p.dur,
              }}
            />
          ))}
        </div>
      )}

      {/* Slide 7 Finale: ZERO-LAG PURE CSS GPU PIXEL CONFETTI */}
      {slide === 7 && !prefersReducedMotion && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-10">
          {PIXEL_CONFETTI.map((c, i) => (
            <span
              key={i}
              className={`absolute top-0 ${c.size} ${c.color} animate-recap-confetti will-change-transform`}
              style={
                {
                  left: c.left,
                  "--cf-dur": c.dur,
                  "--cf-delay": c.delay,
                  "--cf-x": c.x,
                  "--cf-r": c.r,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Subtle static vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(2,6,23,0.12) 0%, rgba(2,6,23,0.72) 82%)",
        }}
      />

      {/* Crisp Slide Cut Impact Flash */}
      {flashCount > 0 && !prefersReducedMotion && (
        <div
          key={`flash-${flashCount}`}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-40 animate-pixel-flash opacity-55 ${SLIDE_FLASH_COLORS[slide]}`}
        />
      )}

      {/* TOP ARCADE LETTERBOX BAR */}
      <header className="relative z-40 w-full bg-black/95 border-b-2 border-white/15 pt-[max(0.65rem,env(safe-area-inset-top))] pb-2.5 px-4">
        <div className="max-w-xl mx-auto space-y-2.5">
          {/* 8 Chunky Segmented Stage Bars */}
          <div className="flex items-center gap-1">
            {Array.from({ length: SLIDE_COUNT }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setSlide(i)}
                aria-label={`${isNl ? "Dia" : "Slide"} ${i + 1}`}
                className="flex-1 h-2.5 bg-slate-900 border border-white/35 p-0.5 cursor-pointer"
              >
                <div
                  className={`h-full transition-[width] duration-75 ${
                    i < slide
                      ? "bg-amber-300"
                      : i === slide
                      ? "bg-cyan-300"
                      : "bg-transparent"
                  }`}
                  style={{
                    width:
                      i < slide
                        ? "100%"
                        : i === slide
                        ? slide === SLIDE_COUNT - 1
                          ? "100%"
                          : `${progress}%`
                        : "0%",
                  }}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={playerAvatarUrl}
                alt={playerName}
                className="w-8 h-8 border-2 border-amber-300 object-cover bg-slate-900 shrink-0"
              />
              <div className="min-w-0 text-left">
                <p
                  style={{ fontFamily: "var(--font-pixel)" }}
                  className="text-[8px] sm:text-[10px] text-amber-300 uppercase tracking-wider truncate"
                >
                  {isNl ? STAGE_LABELS_NL[slide] : STAGE_LABELS_EN[slide]}
                </p>
                <p className="text-[10px] font-mono font-bold text-white/65 truncate">
                  {playerName}{isVerified ? " ✓" : ""}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {slide < SLIDE_COUNT - 1 && (
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? (isNl ? "Hervatten" : "Resume") : (isNl ? "Pauzeren" : "Pause")}
                  className="w-9 h-9 bg-slate-900 hover:bg-slate-800 border-2 border-white/40 flex items-center justify-center cursor-pointer"
                >
                  {isPaused ? <Play className="w-4 h-4 fill-current text-cyan-300" /> : <Pause className="w-4 h-4 text-white" />}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                style={{ fontFamily: "var(--font-pixel)" }}
                className={`inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap active:scale-95 transition-transform ${
                  isAndroid
                    ? "px-4 py-2 min-h-[38px] text-[9px] bg-cyan-300 text-slate-950 border-2 border-white btn-skip-glow"
                    : "px-3.5 py-2 min-h-[36px] text-[9px] bg-slate-900 hover:bg-slate-800 border-2 border-white/40 text-white"
                }`}
              >
                <X className="w-3.5 h-3.5" />
                <span>{isNl ? "STOP" : "EXIT"}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN 8-BIT ARCADE STAGE (Tap left = prev, tap right = next, hold = pause) */}
      <main
        onClick={handleStageTap}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={handlePointerEnd}
        className="relative z-20 flex-1 flex items-center justify-center px-4 py-3 overflow-y-auto cursor-pointer"
      >
        {effectivePaused && slide < SLIDE_COUNT - 1 && (
          <div
            style={{ fontFamily: "var(--font-pixel)" }}
            className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-30 px-3 py-1 bg-slate-950/95 border-2 border-cyan-300 text-cyan-200 text-[8px] uppercase tracking-widest"
          >
            ❚❚ {isNl ? "GEPAUZEERD" : "PAUSED"}
          </div>
        )}
        <div
          key={`slide-${slide}`}
          className="w-full max-w-md flex flex-col items-center text-center gap-4"
        >
          {/* === STAGE 1: INTRO === */}
          {slide === 0 && (
            <>
              <div
                style={{ fontFamily: "var(--font-pixel)" }}
                className="animate-banner-unfurl px-4 py-2 bg-indigo-950 border-2 border-amber-300 text-amber-300 text-[9px] sm:text-[10px] uppercase tracking-[0.16em] pixel-box-gold"
              >
                ★ {isNl ? "PLAYER RECAP!" : "PLAYER RECAP!"} ★
              </div>

              <div className="relative py-2">
                <div className="animate-orbit-slow absolute inset-0 -m-6 pointer-events-none" aria-hidden="true">
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-3 h-3 bg-red-500 border border-white" />
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3 h-3 bg-green-500 border border-white" />
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-blue-500 border border-white" />
                  <span className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-yellow-400 border border-white" />
                </div>
                <div className="relative p-1.5 bg-amber-300 border-[4px] border-slate-950 pixel-box-gold animate-avatar-hero">
                  <img
                    src={playerAvatarUrl}
                    alt={playerName}
                    className="w-28 h-28 sm:w-32 sm:h-32 object-cover bg-slate-950 border-2 border-slate-950"
                  />
                  <PixelCorners color="bg-white" />
                </div>
                {finalRank !== null && (
                  <span
                    style={{ fontFamily: "var(--font-pixel)", animationDelay: "140ms" }}
                    className="animate-recap-pop absolute -bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 bg-amber-400 text-slate-950 border-2 border-slate-950 text-[10px] whitespace-nowrap"
                  >
                    #{finalRank}{totalPlayers > 0 ? `/${totalPlayers}` : ""}
                  </span>
                )}
              </div>

              <div className="space-y-1.5 pt-2 animate-cinema-slam" style={{ animationDelay: "80ms" }}>
                <h2 style={{ fontFamily: "var(--font-pixel)" }} className="text-lg sm:text-2xl text-white pixel-text-shadow leading-snug break-words">
                  {playerName}
                </h2>
                <p className="text-xs font-mono font-bold text-indigo-200 line-clamp-1">{quizTitle}</p>
              </div>

              <div className="w-full grid grid-cols-2 gap-3">
                <div className="animate-recap-card bg-slate-950/95 border-[3px] border-amber-300 p-3.5 pixel-stage-frame" style={{ animationDelay: "140ms" }}>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-amber-300 mb-2">SCORE</p>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-lg sm:text-xl text-amber-300 tabular-nums">
                    {animatedScore.toLocaleString("nl-NL")}
                  </p>
                </div>
                <div className="animate-recap-card bg-slate-950/95 border-[3px] border-cyan-300 p-3.5 pixel-stage-frame" style={{ animationDelay: "210ms" }}>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-cyan-300 mb-2">{isNl ? "VRAGEN" : "LEVELS"}</p>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-lg sm:text-xl text-cyan-300 tabular-nums">
                    {summary.totalQuestions}
                  </p>
                </div>
              </div>
            </>
          )}

          {/* === STAGE 2: GOED VS FOUT === */}
          {slide === 1 && (
            <>
              <div className="relative w-full bg-slate-950/95 border-[3px] border-emerald-300 p-5 space-y-4 pixel-stage-frame animate-recap-pop">
                <PixelCorners color="bg-emerald-300" />
                <span
                  style={{ fontFamily: "var(--font-pixel)", animationDelay: "220ms" }}
                  className={`animate-recap-color-slam absolute -top-4 -right-3 px-2.5 py-1.5 border-[3px] text-sm rotate-6 ${gradeInfo.color}`}
                >
                  {gradeInfo.grade}
                </span>

                <span
                  style={{ fontFamily: "var(--font-pixel)" }}
                  className={`block text-4xl sm:text-5xl tabular-nums pixel-text-shadow ${
                    summary.accuracyPct >= 75 ? "text-emerald-300" : summary.accuracyPct >= 45 ? "text-amber-300" : "text-rose-300"
                  }`}
                >
                  {animatedPct}%
                </span>

                <div className="grid grid-cols-12 gap-1 bg-black border-2 border-white/35 p-1.5">
                  {Array.from({ length: totalHpBlocks }).map((_, i) => {
                    const active = i < filledHpBlocks;
                    const color =
                      summary.accuracyPct >= 75 ? "bg-emerald-400" : summary.accuracyPct >= 45 ? "bg-amber-400" : "bg-rose-400";
                    return (
                      <div
                        key={i}
                        className={`h-6 transition-colors duration-75 ${
                          active ? `${color} border-t-2 border-white/75` : "bg-slate-800/80"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="w-full grid grid-cols-3 gap-2.5">
                <div className="animate-recap-card bg-emerald-950/95 border-[3px] border-emerald-400 p-3 flex flex-col items-center gap-1.5" style={{ animationDelay: "100ms" }}>
                  <PixelCheckIcon className="w-5 h-4" />
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-xl text-emerald-200 tabular-nums">{summary.correctCount}</p>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-emerald-300">{isNl ? "GOED" : "OK"}</p>
                </div>
                <div className="animate-recap-card bg-rose-950/95 border-[3px] border-rose-400 p-3 flex flex-col items-center gap-1.5" style={{ animationDelay: "170ms" }}>
                  <PixelCrossIcon className="w-4 h-4" />
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-xl text-rose-200 tabular-nums">{summary.wrongCount}</p>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-rose-300">{isNl ? "FOUT" : "MISS"}</p>
                </div>
                <div className="animate-recap-card bg-slate-900 border-[3px] border-slate-400/70 p-3 flex flex-col items-center gap-1.5" style={{ animationDelay: "240ms" }}>
                  <span style={{ fontFamily: "var(--font-pixel)" }} className="text-xs text-slate-300 leading-none">--</span>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-xl text-slate-200 tabular-nums">{summary.unansweredCount}</p>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-slate-300">{isNl ? "LAAT" : "TIME"}</p>
                </div>
              </div>

              {summary.timeline.length > 0 && (
                <div className="animate-recap-card w-full bg-slate-950/90 border-2 border-white/25 p-3" style={{ animationDelay: "260ms" }}>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {summary.timeline.map((item, idx) => (
                      <span
                        key={item.questionIndex}
                        style={{ animationDelay: `${260 + idx * 45}ms`, fontFamily: "var(--font-pixel)" }}
                        className={`animate-recap-tile w-8 h-8 text-[10px] flex items-center justify-center border-2 ${
                          item.isWheel
                            ? "bg-amber-400/35 border-amber-300 text-amber-100"
                            : !item.answered
                            ? "bg-slate-800 border-slate-500 text-slate-400"
                            : item.isCorrect
                            ? "bg-emerald-500/45 border-emerald-300 text-emerald-50"
                            : "bg-rose-500/45 border-rose-300 text-rose-50"
                        }`}
                      >
                        {item.isWheel ? "★" : !item.answered ? "-" : item.isCorrect ? "✓" : "X"}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* === STAGE 3: TURBO SPEED === */}
          {slide === 2 && (
            <>
              <div
                style={{ fontFamily: "var(--font-pixel)" }}
                className="animate-banner-unfurl inline-flex items-center gap-2 px-4 py-2 bg-cyan-950 border-2 border-cyan-300 text-cyan-200 text-[9px] sm:text-[10px] uppercase tracking-[0.14em]"
              >
                <PixelBoltIcon className="w-3 h-4" />
                <span>TURBO SPEED</span>
              </div>

              <div className="relative w-60 h-36 flex items-end justify-center animate-recap-pop">
                <svg viewBox="0 0 200 115" className="w-full h-full overflow-visible pixelated">
                  <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="#1e293b" strokeWidth="18" />
                  <path d="M 20 100 A 80 80 0 0 1 82 22" fill="none" stroke="#f97316" strokeWidth="14" />
                  <path d="M 86 21 A 80 80 0 0 1 138 30" fill="none" stroke="#fbbf24" strokeWidth="14" />
                  <path d="M 142 33 A 80 80 0 0 1 180 100" fill="none" stroke="#22d3ee" strokeWidth="14" />
                  <g className="animate-recap-needle" style={{ "--needle-deg": `${needleAngle}deg` } as React.CSSProperties}>
                    <rect x="96" y="24" width="8" height="76" fill="#ffffff" stroke="#020617" strokeWidth="2" />
                  </g>
                  <rect x="88" y="88" width="24" height="24" fill="#22d3ee" stroke="#020617" strokeWidth="4" />
                  <rect x="95" y="95" width="10" height="10" fill="#ffffff" />
                </svg>
              </div>

              <div className="space-y-1.5 animate-cinema-slam" style={{ animationDelay: "100ms" }}>
                <p style={{ fontFamily: "var(--font-pixel)" }} className="text-3xl sm:text-4xl text-cyan-300 tabular-nums pixel-text-shadow leading-none">
                  {summary.avgReactionMs !== null ? formatReactionSeconds(animatedMs, lang) : "--"}
                </p>
                <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[10px] text-amber-300 uppercase pt-1">
                  {isNl ? summary.speedBadgeNl : summary.speedBadgeEn}
                </p>
              </div>

              <div className="w-full grid grid-cols-3 gap-2">
                <div className="relative animate-recap-card bg-cyan-950/95 border-[3px] border-cyan-300 p-2.5 text-center" style={{ animationDelay: "160ms" }}>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[6px] text-cyan-200 mb-1.5">{isNl ? "SNELSTE" : "FAST"}</p>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-xs sm:text-sm text-white tabular-nums">
                    {formatReactionSeconds(summary.fastestReactionMs, lang)}
                  </p>
                </div>
                <div className="animate-recap-card bg-slate-950/95 border-[3px] border-white/30 p-2.5 text-center" style={{ animationDelay: "220ms" }}>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[6px] text-slate-300 mb-1.5">{isNl ? "TRAAGSTE" : "SLOW"}</p>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-xs sm:text-sm text-slate-100 tabular-nums">
                    {formatReactionSeconds(summary.slowestReactionMs, lang)}
                  </p>
                </div>
                <div className="animate-recap-card bg-indigo-950/95 border-[3px] border-indigo-300 p-2.5 text-center" style={{ animationDelay: "280ms" }}>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[6px] text-indigo-200 mb-1.5">{isNl ? "TOTAAL" : "TOTAL"}</p>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-xs sm:text-sm text-indigo-100 tabular-nums">
                    {summary.totalAnswerTimeMs > 0 ? formatReactionSeconds(summary.totalAnswerTimeMs, lang) : "--"}
                  </p>
                </div>
              </div>
            </>
          )}

          {/* === STAGE 4: TOP KLEUREN === */}
          {slide === 3 && (
            <>
              {summary.favoriteColor ? (
                <>
                  <div className="space-y-2 relative pt-2">
                    <div className="relative flex flex-col items-center">
                      <PixelCrownMini className="w-10 h-7 -mb-1 z-20 animate-pixel-crown-bob" />
                      <div className={`relative z-10 w-24 h-24 ${summary.favoriteColor.barClass} border-[4px] border-white pixel-stage-frame flex items-center justify-center animate-recap-color-slam`}>
                        <PixelCorners color="bg-amber-300" />
                        <span className="text-4xl text-white font-black animate-recap-float">{summary.favoriteColor.shape}</span>
                      </div>
                    </div>
                    <h3 style={{ fontFamily: "var(--font-pixel)" }} className="text-lg sm:text-xl text-white uppercase pixel-text-shadow animate-cinema-slam pt-1">
                      {isNl ? summary.favoriteColor.nameNl : summary.favoriteColor.nameEn}
                    </h3>
                    <p className="text-xs font-mono font-bold text-fuchsia-200">
                      {summary.favoriteColor.count}× · {summary.favoriteColor.pct}%
                      {summary.leastColor && (
                        <span className="text-white/55">
                          {" "}· {isNl ? "minst:" : "least:"} {isNl ? summary.leastColor.nameNl : summary.leastColor.nameEn} ({summary.leastColor.count}×)
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="relative animate-recap-card w-full space-y-2.5 bg-slate-950/95 border-[3px] border-white/35 p-4 pixel-stage-frame" style={{ animationDelay: "160ms" }}>
                    <PixelCorners color="bg-fuchsia-300" />
                    {summary.colorStats.map((c, idx) => (
                      <div key={c.idx} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-mono font-extrabold">
                          <span className="flex items-center gap-2 text-white">
                            <span className={`w-6 h-6 ${c.barClass} border-2 border-slate-950 inline-flex items-center justify-center text-[11px] font-black`}>
                              {c.shape}
                            </span>
                            <span style={{ fontFamily: "var(--font-pixel)" }} className="text-[9px] uppercase">
                              {isNl ? c.nameNl : c.nameEn}
                            </span>
                          </span>
                          <span className="text-white/90 tabular-nums">{c.count}× ({c.pct}%)</span>
                        </div>
                        <div className="h-4 bg-black border-2 border-white/30 p-0.5">
                          <div
                            className={`h-full ${c.barClass} animate-recap-bar origin-left border-t-2 border-white/55`}
                            style={{ width: `${Math.max(12, c.pct)}%`, animationDelay: `${200 + idx * 70}ms` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="animate-recap-card bg-slate-950/90 border-[3px] border-fuchsia-300/60 p-6 space-y-2">
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-xs text-fuchsia-200">{isNl ? "GEEN KLEUREN" : "NO COLORS"}</p>
                  <p className="text-xs font-mono text-white/75">{isNl ? "Deze quiz had vooral speciale vragen." : "This quiz mostly had special questions."}</p>
                </div>
              )}
            </>
          )}

          {/* === STAGE 5: SCORE-GRAFIEK & MOMENTUM (NEW!) === */}
          {slide === 4 && (
            <>
              <div
                style={{ fontFamily: "var(--font-pixel)" }}
                className="animate-banner-unfurl px-4 py-2 bg-sky-950 border-2 border-sky-300 text-sky-200 text-[9px] sm:text-[10px] uppercase tracking-[0.14em]"
              >
                {isNl ? summary.momentumNl : summary.momentumEn}
              </div>

              {/* 8-bit Vertical Points Bar Chart */}
              <div className="relative w-full bg-slate-950/95 border-[3px] border-sky-300 p-4 pixel-stage-frame animate-recap-pop">
                <PixelCorners color="bg-sky-300" />
                <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-sky-200 mb-3 uppercase">
                  {isNl ? "PUNTEN PER VRAAG" : "POINTS PER QUESTION"}
                </p>
                <div className="h-32 flex items-end justify-center gap-1.5 px-1">
                  {summary.timeline.length > 0 ? (
                    summary.timeline.map((item, idx) => {
                      const heightPct = item.pointsDelta > 0 ? Math.max(18, Math.round((item.pointsDelta / maxQPoints) * 100)) : 8;
                      const barColor = item.isWheel
                        ? "bg-amber-400"
                        : item.isCorrect
                        ? "bg-emerald-400"
                        : "bg-rose-500/80";
                      return (
                        <div key={item.questionIndex} className="flex-1 max-w-[34px] h-full flex flex-col items-center justify-end gap-1">
                          <div
                            style={{ height: `${heightPct}%`, animationDelay: `${120 + idx * 55}ms` }}
                            className={`animate-recap-tile w-full ${barColor} border-2 border-slate-950 border-t-white/70 origin-bottom`}
                            title={`#${item.questionIndex + 1}: +${item.pointsDelta} pt`}
                          />
                          <span style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-white/60">
                            {item.questionIndex + 1}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <span className="text-xs font-mono text-white/60 m-auto">—</span>
                  )}
                </div>
              </div>

              <div className="w-full grid grid-cols-2 gap-3">
                <div className="animate-recap-card bg-slate-950/95 border-[3px] border-sky-300 p-3.5 text-left" style={{ animationDelay: "180ms" }}>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-sky-200 mb-2">
                    {isNl ? "GEM. / VRAAG" : "AVG / Q"}
                  </p>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-lg text-white tabular-nums">
                    {summary.avgPointsPerQuestion.toLocaleString("nl-NL")}
                  </p>
                </div>
                <div className="animate-recap-card bg-slate-950/95 border-[3px] border-emerald-300 p-3.5 text-left" style={{ animationDelay: "260ms" }}>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-emerald-200 mb-2">
                    {isNl ? "1E → 2E HELFT" : "1ST → 2ND"}
                  </p>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-sm sm:text-base text-emerald-300 tabular-nums">
                    {summary.firstHalfAccuracyPct}%→{summary.secondHalfAccuracyPct}%
                  </p>
                </div>
              </div>
            </>
          )}

          {/* === STAGE 6: COMBO & STREAK === */}
          {slide === 5 && (
            <>
              <div className="relative overflow-hidden w-full animate-recap-poster bg-slate-950/95 border-[3px] border-orange-400 p-5 flex items-center justify-between gap-4 pixel-box-bronze">
                <PixelCorners color="bg-amber-300" />
                <div className="text-left relative z-10">
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[8px] text-amber-300 mb-2">MAX COMBO</p>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-4xl sm:text-5xl text-white tabular-nums pixel-text-shadow leading-none">
                    {animatedStreak}X
                  </p>
                </div>
                <div className="w-16 h-16 bg-orange-950 border-[3px] border-amber-300 flex items-center justify-center shrink-0 relative z-10 animate-recap-flame">
                  <PixelFlameIcon className="w-10 h-11" />
                </div>
              </div>

              {summary.bestQuestion && (
                <div className="w-full animate-recap-card bg-slate-950/95 border-[3px] border-white/30 p-4 text-left space-y-1.5" style={{ animationDelay: "140ms" }}>
                  <div className="flex items-center justify-between gap-2">
                    <span style={{ fontFamily: "var(--font-pixel)" }} className="text-[8px] text-amber-300">
                      {isNl ? `TOP #${summary.bestQuestion.questionIndex + 1}` : `BEST #${summary.bestQuestion.questionIndex + 1}`}
                    </span>
                    <span style={{ fontFamily: "var(--font-pixel)" }} className="text-[10px] text-emerald-300 tabular-nums">
                      +{summary.bestQuestion.pointsDelta.toLocaleString("nl-NL")}
                    </span>
                  </div>
                  <p className="text-sm font-mono font-bold text-white line-clamp-2">
                    {summary.bestQuestion.questionText || (isNl ? "Topscore!" : "Top score!")}
                  </p>
                </div>
              )}

              <div className="w-full grid grid-cols-2 gap-3">
                <div className="animate-recap-card bg-slate-950/95 border-[3px] border-amber-300/80 p-3.5 text-left" style={{ animationDelay: "220ms" }}>
                  <PixelTrophyMini className="w-6 h-6 mb-1.5" />
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-amber-200 mb-1">{isNl ? "EINDPLEK" : "RANK"}</p>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-xl text-white tabular-nums">{finalRank !== null ? `#${finalRank}` : "--"}</p>
                </div>
                <div className="animate-recap-card bg-slate-950/95 border-[3px] border-violet-300/80 p-3.5 text-left" style={{ animationDelay: "280ms" }}>
                  <span style={{ fontFamily: "var(--font-pixel)" }} className="text-base text-violet-300 block mb-1">★</span>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-violet-200 mb-1">{isNl ? "RAD" : "WHEEL"}</p>
                  <p style={{ fontFamily: "var(--font-pixel)" }} className="text-xl text-white tabular-nums">{summary.wheelCount}</p>
                </div>
              </div>
            </>
          )}

          {/* === STAGE 7: MEDAILLES / ACHIEVEMENTS (NEW!) === */}
          {slide === 6 && (
            <>
              <div
                style={{ fontFamily: "var(--font-pixel)" }}
                className="animate-banner-unfurl px-4 py-2 bg-violet-950 border-2 border-violet-300 text-violet-100 text-[9px] sm:text-[10px] uppercase tracking-[0.14em]"
              >
                ★ {isNl ? "VRIJGESPEELD!" : "UNLOCKED!"} ★
              </div>

              <div className="w-full grid grid-cols-2 gap-3">
                {summary.achievements.map((ach, idx) => (
                  <div
                    key={ach.id}
                    style={{ animationDelay: `${110 + idx * 90}ms` }}
                    className={`relative animate-recap-card border-[3px] p-4 flex flex-col items-center gap-2 text-center pixel-stage-frame ${ach.colorClass}`}
                  >
                    <PixelCorners color="bg-white" />
                    <div className="h-9 flex items-center justify-center">
                      <AchievementIcon type={ach.icon} />
                    </div>
                    <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[8px] sm:text-[9px] leading-snug text-white">
                      {isNl ? ach.titleNl : ach.titleEn}
                    </p>
                    <p className="text-[11px] font-mono font-bold text-white/80">
                      {isNl ? ach.descNl : ach.descEn}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* === STAGE 8: 8-BIT VICTORY CARTRIDGE (ZERO-LAG!) === */}
          {slide === 7 && (
            <>
              <div className="relative w-full">
                <div className="animate-recap-poster relative overflow-hidden w-full bg-slate-950/95 p-5 sm:p-6 space-y-4 pixel-box-gold">
                  <PixelCorners color="bg-white" />
                  <div className="flex items-center justify-center gap-3 relative z-10">
                    <div className="flex flex-col items-center shrink-0">
                      <PixelCrownMini className="w-8 h-5 -mb-0.5 animate-pixel-crown-bob" />
                      <img
                        src={playerAvatarUrl}
                        alt={playerName}
                        className="w-16 h-16 border-[3px] border-amber-300 object-cover bg-slate-900"
                      />
                    </div>
                    <div className="text-left min-w-0 flex-1">
                      <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-amber-300 mb-1.5">
                        {isNl ? "JOUW TITEL" : "YOUR TITLE"}
                      </p>
                      <h3 style={{ fontFamily: "var(--font-pixel)" }} className="text-sm sm:text-base text-white leading-snug pixel-text-shadow">
                        {isNl ? summary.personalityTitleNl : summary.personalityTitleEn}
                      </h3>
                      <p className="text-xs font-mono font-bold text-slate-300 truncate mt-1">{playerName}</p>
                    </div>
                    <span style={{ fontFamily: "var(--font-pixel)" }} className={`px-2 py-1.5 border-2 text-xs shrink-0 ${gradeInfo.color}`}>
                      {gradeInfo.grade}
                    </span>
                  </div>

                  <p className="text-xs font-mono font-bold text-amber-100/90 relative z-10">
                    {isNl ? summary.personalityDescNl : summary.personalityDescEn}
                  </p>

                  <div className="grid grid-cols-2 gap-2.5 text-left relative z-10">
                    <div className="bg-slate-900 border-2 border-emerald-400/75 p-3">
                      <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-emerald-300 mb-1">{isNl ? "GOED/FOUT" : "OK/MISS"}</p>
                      <p className="text-sm font-mono font-black text-white tabular-nums">{summary.correctCount}/{summary.wrongCount} ({summary.accuracyPct}%)</p>
                    </div>
                    <div className="bg-slate-900 border-2 border-cyan-400/75 p-3">
                      <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-cyan-300 mb-1">{isNl ? "SNELHEID" : "SPEED"}</p>
                      <p className="text-sm font-mono font-black text-white tabular-nums">{formatReactionSeconds(summary.avgReactionMs, lang)}</p>
                    </div>
                    <div className="bg-slate-900 border-2 border-orange-400/75 p-3">
                      <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-orange-300 mb-1">COMBO</p>
                      <p className="text-sm font-mono font-black text-white tabular-nums">{summary.bestStreak}×</p>
                    </div>
                    <div className="bg-slate-900 border-2 border-fuchsia-400/75 p-3">
                      <p style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-fuchsia-300 mb-1">{isNl ? "TOP KLEUR" : "COLOR"}</p>
                      <p className="text-sm font-mono font-black text-white truncate">
                        {summary.favoriteColor ? `${summary.favoriteColor.shape} ${isNl ? summary.favoriteColor.nameNl : summary.favoriteColor.nameEn}` : "—"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleReplay}
                  style={{ fontFamily: "var(--font-pixel)" }}
                  className="pixel-btn min-h-[46px] px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-[9px] sm:text-[10px] cursor-pointer"
                >
                  ↺ {isNl ? "OPNIEUW" : "REPLAY"}
                </button>
                <button
                  type="button"
                  onClick={handleSharePoster}
                  disabled={shareStatus === "saving"}
                  style={{ fontFamily: "var(--font-pixel)" }}
                  className={`pixel-btn min-h-[46px] px-4 py-2.5 text-[9px] sm:text-[10px] inline-flex items-center gap-1.5 cursor-pointer ${
                    shareStatus === "done"
                      ? "bg-emerald-400 text-slate-950"
                      : "bg-cyan-300 hover:bg-cyan-200 text-slate-950"
                  }`}
                >
                  {shareStatus === "done" ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{isNl ? "OPGESLAGEN!" : "SAVED!"}</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span>{shareStatus === "saving" ? "..." : isNl ? "DEEL" : "SHARE"}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  style={{ fontFamily: "var(--font-pixel)" }}
                  className="pixel-btn min-h-[46px] px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-[9px] sm:text-[10px] cursor-pointer"
                >
                  {isNl ? "KLAAR →" : "DONE →"}
                </button>
              </div>
            </>
          )}
        </div>
      </main>

      {/* BOTTOM ARCADE LETTERBOX BAR */}
      <footer className="relative z-40 w-full bg-black/95 border-t-2 border-white/15 px-4 pt-2.5 pb-[max(0.85rem,env(safe-area-inset-bottom))]">
        <div className="max-w-md mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goPrev}
            disabled={slide === 0}
            style={{ fontFamily: "var(--font-pixel)" }}
            className="pixel-btn min-h-[44px] px-4 bg-slate-800 hover:bg-slate-700 text-white text-[9px] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
          >
            ◀ {isNl ? "TERUG" : "PREV"}
          </button>

          <span style={{ fontFamily: "var(--font-pixel)" }} className="text-[7px] text-white/55 uppercase">
            {slide + 1}/{SLIDE_COUNT}
          </span>

          <button
            type="button"
            onClick={goNext}
            style={{ fontFamily: "var(--font-pixel)" }}
            className="pixel-btn min-h-[44px] px-4 bg-cyan-300 hover:bg-cyan-200 text-slate-950 text-[9px] cursor-pointer"
          >
            {slide < SLIDE_COUNT - 1 ? `${isNl ? "VERDER" : "NEXT"} ▶` : `${isNl ? "KLAAR" : "DONE"} ✓`}
          </button>
        </div>
      </footer>
    </div>,
    document.body
  );
}
