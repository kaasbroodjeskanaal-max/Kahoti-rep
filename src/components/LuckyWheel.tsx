import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import confetti from "../lib/pixelConfetti";
import { FastForward, Play, Sparkles, Trophy, Skull } from "lucide-react";
import { sfx } from "../soundManager";

interface LuckyWheelProps {
  options: string[];
  onSpinComplete: (selectedIndex: number, optionText: string) => void;
  disabled?: boolean;
  lang?: "nl" | "en";
}

type CutscenePhase = "intro" | "spin" | "flash" | "reveal";

const ARCADE_COLORS = [
  "#EF4444", // Red
  "#3B82F6", // Blue
  "#F59E0B", // Amber
  "#10B981", // Green
  "#8B5CF6", // Violet
  "#EC4899", // Pink
];

const ARCADE_HIGHLIGHTS = [
  "#FCA5A5",
  "#93C5FD",
  "#FDE68A",
  "#6EE7B7",
  "#C4B5FD",
  "#F9A8D4",
];

const WHEEL_SIZE = 144;
const WHEEL_CENTER = WHEEL_SIZE / 2;
const WHEEL_RIM_R = 68;
const WHEEL_SECTOR_R = 59;
const WHEEL_HUB_R = 11;
const BULB_COUNT = 16;

function isNegativeOption(text: string): boolean {
  const lower = text.toLowerCase().trim();
  return (
    lower.includes("bankroet") ||
    lower.includes("verlies") ||
    lower.includes("bankrupt") ||
    lower.includes("min ") ||
    lower.startsWith("-") ||
    lower.includes("lose") ||
    lower.includes("halveer") ||
    lower.includes("0 punten")
  );
}

function formatSliceLabel(text: string, index: number): string {
  const cleaned = text.trim().replace(/\s+/g, " ");
  if (!cleaned) return `#${index + 1}`;
  if (cleaned.length <= 5) return cleaned.toUpperCase();
  const numMatch = cleaned.match(/[+-]?\d+(?:[.,]\d+)?|x\d+/i);
  if (numMatch && numMatch[0].length <= 5) {
    return numMatch[0].toUpperCase();
  }
  return cleaned.slice(0, 4).toUpperCase();
}

function formatTimecode(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms));
  const mins = Math.floor(clamped / 60000);
  const secs = Math.floor((clamped % 60000) / 1000);
  const centis = Math.floor((clamped % 1000) / 10);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}:${String(centis).padStart(2, "0")}`;
}

function drawPixelWheel(
  ctx: CanvasRenderingContext2D,
  options: string[],
  angleDeg: number,
  bulbPhase: number,
  highlightWinIndex: number | null,
  strobeOn: boolean,
  isIdle: boolean
) {
  const count = options.length;
  if (count === 0) return;
  const sectorAngleRad = (Math.PI * 2) / count;
  const rotRad = (angleDeg * Math.PI) / 180;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, WHEEL_SIZE, WHEEL_SIZE);

  // Outer pixel drop rim
  ctx.fillStyle = "#020617";
  ctx.beginPath();
  ctx.arc(WHEEL_CENTER, WHEEL_CENTER, WHEEL_RIM_R + 2, 0, Math.PI * 2);
  ctx.fill();

  // Dark arcade bezel
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.arc(WHEEL_CENTER, WHEEL_CENTER, WHEEL_RIM_R, 0, Math.PI * 2);
  ctx.fill();

  // Inner gold trim border
  ctx.fillStyle = "#b45309";
  ctx.beginPath();
  ctx.arc(WHEEL_CENTER, WHEEL_CENTER, WHEEL_SECTOR_R + 3, 0, Math.PI * 2);
  ctx.fill();

  // Draw rotating sectors
  for (let i = 0; i < count; i++) {
    const startRad = -Math.PI / 2 + i * sectorAngleRad + rotRad;
    const endRad = startRad + sectorAngleRad;
    const isWinFlash = highlightWinIndex === i && strobeOn;

    // Main sector wedge
    ctx.fillStyle = isWinFlash
      ? "#fef08a"
      : ARCADE_COLORS[i % ARCADE_COLORS.length];
    ctx.beginPath();
    ctx.moveTo(WHEEL_CENTER, WHEEL_CENTER);
    ctx.arc(WHEEL_CENTER, WHEEL_CENTER, WHEEL_SECTOR_R, startRad, endRad);
    ctx.closePath();
    ctx.fill();

    // Outer pixel highlight arc for crisp 16-bit rim shading
    ctx.strokeStyle = isWinFlash
      ? "#ffffff"
      : ARCADE_HIGHLIGHTS[i % ARCADE_HIGHLIGHTS.length];
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(
      WHEEL_CENTER,
      WHEEL_CENTER,
      WHEEL_SECTOR_R - 2.5,
      startRad + 0.03,
      endRad - 0.03
    );
    ctx.stroke();

    // Crisp dark divider spoke
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(WHEEL_CENTER, WHEEL_CENTER);
    ctx.lineTo(
      WHEEL_CENTER + Math.cos(startRad) * WHEEL_SECTOR_R,
      WHEEL_CENTER + Math.sin(startRad) * WHEEL_SECTOR_R
    );
    ctx.stroke();

    // Compact pixel label inside wedge
    const midRad = startRad + sectorAngleRad / 2;
    const labelRadius = count > 6 ? 37 : 35;
    const lx = WHEEL_CENTER + Math.cos(midRad) * labelRadius;
    const ly = WHEEL_CENTER + Math.sin(midRad) * labelRadius;
    const label = formatSliceLabel(options[i], i);

    ctx.save();
    ctx.translate(Math.round(lx), Math.round(ly));
    let textRot = midRad;
    if (Math.cos(midRad) < -0.15) {
      textRot += Math.PI;
    }
    ctx.rotate(textRot);
    ctx.font = count > 6 ? "bold 7px monospace" : "bold 8px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isWinFlash ? "#0f172a" : "#020617";
    ctx.fillText(label, 1, 1);
    ctx.fillStyle = isWinFlash ? "#0f172a" : "#ffffff";
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }

  // Thick inner ring around sectors
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(WHEEL_CENTER, WHEEL_CENTER, WHEEL_SECTOR_R, 0, Math.PI * 2);
  ctx.stroke();

  // Rim square pixel bulbs
  const bulbRadius = WHEEL_RIM_R - 4.5;
  for (let b = 0; b < BULB_COUNT; b++) {
    const bAngle = -Math.PI / 2 + (b * Math.PI * 2) / BULB_COUNT;
    const bx = Math.round(WHEEL_CENTER + Math.cos(bAngle) * bulbRadius);
    const by = Math.round(WHEEL_CENTER + Math.sin(bAngle) * bulbRadius);
    const isLit =
      highlightWinIndex !== null
        ? strobeOn || b % 2 === 0
        : isIdle
          ? (b + bulbPhase) % 2 === 0
          : (b + bulbPhase) % 4 === 0 || (b + bulbPhase + 1) % 4 === 0;

    // Socket
    ctx.fillStyle = "#020617";
    ctx.fillRect(bx - 3, by - 3, 6, 6);
    // Bulb pixel
    ctx.fillStyle = isLit ? "#fef08a" : "#78350f";
    ctx.fillRect(bx - 2, by - 2, 4, 4);
    if (isLit) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(bx - 1, by - 1, 2, 2);
    }
  }

  // Stepped pixel center hub
  ctx.fillStyle = "#020617";
  ctx.beginPath();
  ctx.arc(WHEEL_CENTER, WHEEL_CENTER, WHEEL_HUB_R + 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.arc(WHEEL_CENTER, WHEEL_CENTER, WHEEL_HUB_R, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fef08a";
  ctx.fillRect(WHEEL_CENTER - 5, WHEEL_CENTER - 5, 4, 4);

  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(WHEEL_CENTER, WHEEL_CENTER, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(WHEEL_CENTER - 1, WHEEL_CENTER - 1, 2, 2);
}

const PixelNeedle: React.FC<{ kicked: boolean; size?: "sm" | "lg" }> = ({
  kicked,
  size = "sm",
}) => {
  const cls = size === "lg" ? "w-11 h-11" : "w-8 h-8";
  return (
    <svg
      viewBox="0 0 12 12"
      className={`${cls} pixelated transition-transform duration-75 origin-top ${
        kicked ? "rotate-[22deg] scale-y-95" : "rotate-0"
      }`}
      aria-hidden="true"
    >
      <rect x="2" y="0" width="8" height="2" fill="#020617" />
      <rect x="3" y="1" width="6" height="2" fill="#f43f5e" />
      <rect x="2" y="2" width="8" height="2" fill="#020617" />
      <rect x="3" y="2" width="6" height="2" fill="#f43f5e" />
      <rect x="4" y="2" width="2" height="2" fill="#fda4af" />
      <rect x="3" y="4" width="6" height="2" fill="#020617" />
      <rect x="4" y="4" width="4" height="2" fill="#e11d48" />
      <rect x="4" y="6" width="4" height="2" fill="#020617" />
      <rect x="5" y="6" width="2" height="2" fill="#be123c" />
      <rect x="5" y="8" width="2" height="3" fill="#020617" />
      <rect x="5" y="8" width="2" height="2" fill="#fef08a" />
      <rect x="5" y="10" width="2" height="1" fill="#020617" />
    </svg>
  );
};

export const LuckyWheel: React.FC<LuckyWheelProps> = ({
  options,
  onSpinComplete,
  disabled = false,
  lang = "nl",
}) => {
  const [showCutscene, setShowCutscene] = useState(false);
  const [phase, setPhase] = useState<CutscenePhase>("intro");
  const [result, setResult] = useState<{ index: number; text: string } | null>(null);
  const [needleKicked, setNeedleKicked] = useState(false);
  const [timecodeMs, setTimecodeMs] = useState(0);
  const [isPositiveResult, setIsPositiveResult] = useState(true);
  const [hasSpun, setHasSpun] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cutsceneCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const needleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const totalDurationRef = useRef(5450);
  const completedRef = useRef(false);
  const winIndexRef = useRef(0);
  const finalAngleRef = useRef(0);
  const isSpunRef = useRef(false);
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const onSpinCompleteRef = useRef(onSpinComplete);
  onSpinCompleteRef.current = onSpinComplete;

  const numSectors = options.length;

  // Draw standby / post-spin preview canvas
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || numSectors === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frame = 0;
    const render = () => {
      drawPixelWheel(
        ctx,
        options,
        finalAngleRef.current,
        frame,
        result ? result.index : null,
        frame % 2 === 0,
        true
      );
    };

    render();
    const id = setInterval(() => {
      frame = (frame + 1) % 8;
      render();
    }, 360);

    return () => clearInterval(id);
  }, [options, numSectors, result]);

  const finishCutscene = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (needleTimerRef.current) {
      clearTimeout(needleTimerRef.current);
      needleTimerRef.current = null;
    }

    const idx = winIndexRef.current;
    const text = optionsRef.current[idx] ?? "";
    setNeedleKicked(false);
    setShowCutscene(false);
    setResult({ index: idx, text });
    onSpinCompleteRef.current(idx, text);
  }, []);

  // Run cutscene animation loop strictly once per spin (immune to parent timer re-renders)
  useEffect(() => {
    if (!showCutscene) return;
    const currentOptions = optionsRef.current;
    const sectorCount = currentOptions.length;
    if (sectorCount === 0) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const introEnd = prefersReduced ? 120 : 450;
    const spinEnd = prefersReduced ? 820 : 3850;
    const flashEnd = prefersReduced ? 900 : 4120;
    const totalEnd = prefersReduced ? 1450 : 5450;
    totalDurationRef.current = totalEnd;

    const winIndex = winIndexRef.current;
    const targetAngle = finalAngleRef.current;
    const sectorAngle = 360 / sectorCount;
    const positive = !isNegativeOption(currentOptions[winIndex] ?? "");
    setIsPositiveResult(positive);

    let lastSectorTick = -1;
    let fanfarePlayed = false;
    let currentPhase: CutscenePhase = "intro";
    const startTime = performance.now();
    let lastTcUpdate = 0;

    setPhase("intro");
    setTimecodeMs(0);

    const canvas = cutsceneCanvasRef.current;
    const ctx = canvas ? canvas.getContext("2d") : null;
    if (ctx) {
      drawPixelWheel(ctx, currentOptions, 0, 0, null, false, false);
    }

    const tick = (now: number) => {
      if (completedRef.current) return;
      const elapsed = now - startTime;

      // Update retro timecode around ~20fps so React isn't spammed
      if (elapsed - lastTcUpdate >= 50 || elapsed >= totalEnd) {
        lastTcUpdate = elapsed;
        setTimecodeMs(Math.min(elapsed, totalEnd));
      }

      let currentAngle = 0;
      let bulbPhase = Math.floor(elapsed / 90);
      let highlightIdx: number | null = null;
      let strobeOn = false;

      if (elapsed < introEnd) {
        if (currentPhase !== "intro") {
          currentPhase = "intro";
          setPhase("intro");
        }
        // Tiny wind-up anticipation back-pull
        const p = elapsed / introEnd;
        currentAngle = -14 * Math.sin(p * Math.PI);
      } else if (elapsed < spinEnd) {
        if (currentPhase !== "spin") {
          currentPhase = "spin";
          setPhase("spin");
        }
        const t = Math.min(1, (elapsed - introEnd) / (spinEnd - introEnd));
        const eased = 1 - Math.pow(1 - t, 3.6);
        currentAngle = eased * targetAngle;

        const sectorCountPassed = Math.floor(currentAngle / sectorAngle);
        if (sectorCountPassed !== lastSectorTick) {
          lastSectorTick = sectorCountPassed;
          if (!prefersReduced) {
            sfx.playWheelTick(1 - t);
            setNeedleKicked(true);
            if (needleTimerRef.current) clearTimeout(needleTimerRef.current);
            needleTimerRef.current = setTimeout(() => setNeedleKicked(false), 65);
          }
        }
      } else if (elapsed < flashEnd) {
        currentAngle = targetAngle;
        highlightIdx = winIndex;
        strobeOn = Math.floor((elapsed - spinEnd) / 65) % 2 === 0;
        if (currentPhase !== "flash") {
          currentPhase = "flash";
          setPhase("flash");
          if (!fanfarePlayed) {
            fanfarePlayed = true;
            sfx.playWheelFanfare(positive);
            if (positive && !prefersReduced) {
              confetti({
                particleCount: 55,
                spread: 72,
                origin: { y: 0.55 },
                shapes: ["square"],
                scalar: 1.25,
                colors: ["#FDE047", "#F59E0B", "#10B981", "#3B82F6", "#EC4899"],
                disableForReducedMotion: true,
              });
            }
          }
        }
      } else if (elapsed < totalEnd) {
        currentAngle = targetAngle;
        highlightIdx = winIndex;
        strobeOn = Math.floor((elapsed - spinEnd) / 140) % 2 === 0;
        if (currentPhase !== "reveal") {
          currentPhase = "reveal";
          setPhase("reveal");
        }
      } else {
        finishCutscene();
        return;
      }

      const activeCanvas = cutsceneCanvasRef.current;
      const activeCtx = ctx || (activeCanvas ? activeCanvas.getContext("2d") : null);
      if (activeCtx) {
        drawPixelWheel(activeCtx, currentOptions, currentAngle, bulbPhase, highlightIdx, strobeOn, false);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (needleTimerRef.current) {
        clearTimeout(needleTimerRef.current);
        needleTimerRef.current = null;
      }
    };
  }, [showCutscene, finishCutscene]);

  // Keyboard skip handler during cutscene
  useEffect(() => {
    if (!showCutscene) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        finishCutscene();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showCutscene, finishCutscene]);

  // Unmount cleanup
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (needleTimerRef.current) clearTimeout(needleTimerRef.current);
    };
  }, []);

  const handleSpin = () => {
    if (disabled || isSpunRef.current || numSectors === 0) return;

    isSpunRef.current = true;
    completedRef.current = false;
    setHasSpun(true);
    setResult(null);

    const winIndex = Math.floor(Math.random() * numSectors);
    const sectorAngle = 360 / numSectors;
    // Stay safely away from segment dividing lines (20%..80% inside sector)
    const offsetInsideSector = sectorAngle * (0.2 + Math.random() * 0.6);
    const targetMod = (360 - ((winIndex * sectorAngle + offsetInsideSector) % 360)) % 360;
    const extraSpins = 7 * 360;

    winIndexRef.current = winIndex;
    finalAngleRef.current = extraSpins + targetMod;

    sfx.playSelectAnswer();
    setShowCutscene(true);
  };

  if (numSectors === 0) {
    return (
      <div className="p-4 rounded-xl bg-slate-900 border-2 border-slate-700 text-xs text-slate-300 font-mono text-center">
        {lang === "nl" ? "Geen opties voor het rad." : "No wheel options available."}
      </div>
    );
  }

  const winningText = options[winIndexRef.current] ?? "";
  const winningColor = ARCADE_COLORS[winIndexRef.current % ARCADE_COLORS.length];

  return (
    <div className="flex flex-col items-center space-y-5 w-full max-w-sm mx-auto">
      {/* Standby Pixel Arcade Preview Wheel (directly clickable/tappable) */}
      <div className="relative select-none pt-3">
        {/* Pixel top needle */}
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <PixelNeedle kicked={false} size="sm" />
        </div>

        {/* Clickable Pixel arcade CRT monitor frame */}
        <button
          type="button"
          onClick={handleSpin}
          disabled={disabled || hasSpun}
          aria-label={lang === "nl" ? "Tik op het rad om te draaien" : "Tap the wheel to spin"}
          className={`relative p-3 bg-slate-950 pixel-frame block transition-transform duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 ${
            !disabled && !hasSpun
              ? "cursor-pointer hover:scale-[1.02] active:scale-[0.96]"
              : "cursor-default"
          }`}
        >
          <div className="absolute inset-0 pixel-scanlines pointer-events-none z-10 opacity-60" />
          <canvas
            ref={previewCanvasRef}
            width={WHEEL_SIZE}
            height={WHEEL_SIZE}
            className="w-56 h-56 sm:w-64 sm:h-64 pixelated block pointer-events-none"
          />
          {!disabled && !hasSpun && (
            <span
              style={{ fontFamily: "var(--font-pixel)" }}
              className="absolute left-1/2 bottom-2.5 -translate-x-1/2 z-20 px-2 py-1 bg-slate-950/90 border border-amber-400/80 text-amber-300 text-[8px] uppercase tracking-wider whitespace-nowrap pointer-events-none animate-pixel-blink"
            >
              {lang === "nl" ? "TIK OP HET RAD" : "TAP WHEEL"}
            </span>
          )}
          {/* Corner pixel screws */}
          <span className="absolute top-1.5 left-1.5 w-2 h-2 bg-amber-400 pointer-events-none" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-400 pointer-events-none" />
          <span className="absolute bottom-1.5 left-1.5 w-2 h-2 bg-amber-400 pointer-events-none" />
          <span className="absolute bottom-1.5 right-1.5 w-2 h-2 bg-amber-400 pointer-events-none" />
        </button>
      </div>

      {/* Compact color legend so players can read long options clearly */}
      <div className="flex flex-wrap justify-center gap-1.5 max-w-xs">
        {options.map((opt, idx) => (
          <div
            key={`${idx}-${opt}`}
            className={`inline-flex items-center gap-1.5 px-2 py-1 text-[10px] font-mono font-bold border-2 border-slate-950 ${
              result && result.index === idx
                ? "bg-amber-300 text-slate-950"
                : "bg-slate-900/90 text-slate-100"
            }`}
          >
            <span
              className="w-2.5 h-2.5 shrink-0 border border-slate-950"
              style={{ backgroundColor: ARCADE_COLORS[idx % ARCADE_COLORS.length] }}
            />
            <span className="truncate max-w-[110px]">{opt}</span>
          </div>
        ))}
      </div>

      {/* Control / Post-spin result */}
      <div className="text-center w-full min-h-[4.5rem] flex items-center justify-center">
        {!hasSpun ? (
          <button
            type="button"
            onClick={handleSpin}
            disabled={disabled}
            style={{ fontFamily: "var(--font-pixel)" }}
            className="pixel-btn px-6 py-3.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 text-xs sm:text-sm uppercase tracking-wider cursor-pointer transition-colors flex items-center justify-center gap-2.5 mx-auto"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>{lang === "nl" ? "DRAAI HET RAD!" : "SPIN WHEEL!"}</span>
          </button>
        ) : result ? (
          <div
            className={`inline-flex flex-col items-center px-5 py-3 border-4 border-slate-950 pixel-frame ${
              isNegativeOption(result.text) ? "bg-rose-600 text-white" : "bg-emerald-500 text-slate-950"
            }`}
          >
            <span
              style={{ fontFamily: "var(--font-pixel)" }}
              className="text-[9px] uppercase tracking-wider opacity-90 flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {lang === "nl" ? "UITKOMST" : "RESULT"}
            </span>
            <span
              style={{ fontFamily: "var(--font-pixel)" }}
              className="text-xs sm:text-sm mt-1.5 pixel-text-shadow text-white text-center leading-relaxed"
            >
              {result.text}
            </span>
          </div>
        ) : (
          <span
            style={{ fontFamily: "var(--font-pixel)" }}
            className="text-[10px] text-amber-300 animate-pixel-blink uppercase tracking-wider"
          >
            {lang === "nl" ? "DRAAIEN..." : "SPINNING..."}
          </span>
        )}
      </div>

      {/* Retro Pixel-Arcade Video Cutscene Overlay (portaled to body so parent transforms never clip it) */}
      {showCutscene && typeof document !== "undefined" && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lang === "nl" ? "Geluksrad video-animatie" : "Lucky wheel cutscene"}
          className="fixed inset-0 h-[100dvh] z-[210] bg-slate-950 flex flex-col items-center justify-between overflow-hidden select-none touch-none"
        >
          {/* Animated pixel grid background */}
          <div className="absolute -inset-8 pixel-grid-bg animate-pixel-grid-scroll opacity-80 pointer-events-none will-change-transform" />

          {/* Subtle rotating arcade spotlight rays (no blur) */}
          <div
            className="absolute w-[115vmax] h-[115vmax] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-[0.09] animate-cinema-rays will-change-transform"
            style={{
              background:
                "repeating-conic-gradient(from 0deg, #f59e0b 0deg 10deg, transparent 10deg 30deg)",
            }}
          />

          {/* Top widescreen black letterbox bar + VHS/arcade HUD */}
          <div className="relative z-30 w-full bg-black border-b-4 border-slate-900 px-4 sm:px-8 py-3 sm:py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                style={{ fontFamily: "var(--font-pixel)" }}
                className="inline-flex items-center gap-2 text-[9px] sm:text-[10px] text-rose-500"
              >
                <span className="w-2.5 h-2.5 bg-rose-500 animate-pixel-blink inline-block" />
                REC
              </span>
              <span
                style={{ fontFamily: "var(--font-pixel)" }}
                className="text-[9px] sm:text-[10px] text-amber-300 tabular-nums"
              >
                {formatTimecode(timecodeMs)}
              </span>
            </div>

            <button
              type="button"
              onClick={finishCutscene}
              style={{ fontFamily: "var(--font-pixel)" }}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 border-2 border-slate-600 text-slate-100 text-[9px] uppercase cursor-pointer transition-colors"
            >
              <span>{lang === "nl" ? "Overslaan" : "Skip"}</span>
              <FastForward className="w-3 h-3" />
            </button>
          </div>

          {/* Center Cutscene Stage */}
          <div
            className={`relative z-20 flex-1 w-full flex flex-col items-center justify-center px-4 py-4 gap-4 ${
              phase === "reveal" && !isPositiveResult ? "animate-error-shake" : ""
            }`}
          >
            {/* Phase Title Banner */}
            <div
              style={{ fontFamily: "var(--font-pixel)" }}
              className="text-center text-xs sm:text-base text-amber-300 pixel-text-shadow uppercase tracking-wider min-h-[1.75rem]"
            >
              {phase === "intro" && (
                <span className="animate-pixel-blink">
                  {lang === "nl" ? "KLAAR... DRAAI!" : "READY... SPIN!"}
                </span>
              )}
              {phase === "spin" && (
                <span className="text-sky-300">
                  {lang === "nl" ? "HET RAD DRAAIT!" : "WHEEL SPINNING!"}
                </span>
              )}
              {phase === "flash" && (
                <span className="text-white">
                  {lang === "nl" ? "STOP!" : "STOP!"}
                </span>
              )}
              {phase === "reveal" && (
                <span className={isPositiveResult ? "text-emerald-300" : "text-rose-400"}>
                  {isPositiveResult
                    ? lang === "nl"
                      ? "GEFELICITEERD!"
                      : "WINNER!"
                    : lang === "nl"
                      ? "OEI... PECH!"
                      : "OH NO!"}
                </span>
              )}
            </div>

            {/* Pixel Wheel + Needle Container */}
            <div className="relative pt-6 flex flex-col items-center">
              <div className="absolute -top-1 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
                <PixelNeedle kicked={needleKicked} size="lg" />
              </div>

              <div
                className={`relative p-3 sm:p-4 bg-slate-950 pixel-frame transition-transform duration-300 ${
                  phase === "intro" ? "scale-95" : phase === "reveal" ? "scale-95 sm:scale-100" : "scale-100"
                }`}
              >
                <canvas
                  ref={cutsceneCanvasRef}
                  width={WHEEL_SIZE}
                  height={WHEEL_SIZE}
                  className="pixelated block"
                  style={{
                    width: "min(76vw, 340px)",
                    height: "min(76vw, 340px)",
                  }}
                />
                {/* Arcade cabinet corner rivets */}
                <span className="absolute top-1.5 left-1.5 w-2.5 h-2.5 bg-amber-400" />
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-amber-400" />
                <span className="absolute bottom-1.5 left-1.5 w-2.5 h-2.5 bg-amber-400" />
                <span className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 bg-amber-400" />
              </div>

              {/* Pixel Impact Result Card overlaid cleanly when landed */}
              {phase === "reveal" && (
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-40 flex justify-center px-2">
                  <div
                    className={`animate-pixel-pop px-5 py-4 sm:px-7 sm:py-5 border-4 border-slate-950 text-center max-w-[90vw] shadow-[0_10px_0_0_rgba(0,0,0,0.75)] ${
                      isPositiveResult ? "bg-amber-400 text-slate-950" : "bg-rose-600 text-white"
                    }`}
                  >
                    <div className="flex items-center justify-center gap-2 mb-2">
                      {isPositiveResult ? (
                        <Trophy className="w-6 h-6 text-slate-950" />
                      ) : (
                        <Skull className="w-6 h-6 text-white" />
                      )}
                      <span
                        style={{ fontFamily: "var(--font-pixel)" }}
                        className="text-[9px] sm:text-[10px] uppercase tracking-wider"
                      >
                        {lang === "nl" ? "UITKOMST" : "LANDED ON"}
                      </span>
                    </div>

                    <div
                      style={{ fontFamily: "var(--font-pixel)" }}
                      className="text-sm sm:text-xl leading-snug text-white pixel-text-shadow break-words"
                    >
                      {winningText}
                    </div>

                    {/* Matching winning swatch strip */}
                    <div className="mt-3 flex items-center justify-center gap-1.5">
                      <span
                        className="w-4 h-2 border border-slate-950"
                        style={{ backgroundColor: winningColor }}
                      />
                      <span className="w-4 h-2 border border-slate-950 bg-white" />
                      <span
                        className="w-4 h-2 border border-slate-950"
                        style={{ backgroundColor: winningColor }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom hint / progress label */}
            <div className="w-full max-w-xs h-3 bg-black border-2 border-slate-700 overflow-hidden mt-1">
              <div
                className="h-full origin-left bg-amber-400"
                style={{
                  transform: `scaleX(${Math.min(1, timecodeMs / totalDurationRef.current)})`,
                }}
              />
            </div>
          </div>

          {/* Bottom widescreen black letterbox bar */}
          <div className="relative z-30 w-full bg-black border-t-4 border-slate-900 px-4 sm:px-8 py-3 sm:py-4 flex items-center justify-between gap-2">
            <span
              style={{ fontFamily: "var(--font-pixel)" }}
              className="text-[8px] sm:text-[9px] text-slate-400 uppercase"
            >
              {lang === "nl" ? "PIXEL ARCADE MODE" : "PIXEL ARCADE MODE"}
            </span>
            <span
              style={{ fontFamily: "var(--font-pixel)" }}
              className="text-[8px] sm:text-[9px] text-slate-500 uppercase"
            >
              {lang === "nl" ? "SPATIE = OVERSLAAN" : "SPACE = SKIP"}
            </span>
          </div>

          {/* CRT scanlines overlay across cutscene */}
          <div className="absolute inset-0 pixel-scanlines pointer-events-none z-40 opacity-50" />

          {/* Crisp stepped impact flash on landing */}
          {phase === "flash" && (
            <div className="absolute inset-0 bg-white z-50 pointer-events-none animate-pixel-flash" />
          )}
        </div>,
        document.body
      )}
    </div>
  );
};
