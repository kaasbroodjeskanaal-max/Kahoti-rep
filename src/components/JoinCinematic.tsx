import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Gamepad2, SkipForward, Sparkles, Trophy, Zap } from "lucide-react";
import confetti from "../lib/pixelConfetti";
import { sfx } from "../soundManager";

export interface JoinCinematicProps {
  mode: "pin_unlocked" | "character_enter" | "game_start" | "game_end";
  lang?: "nl" | "en";
  pinCode?: string;
  quizTitle?: string;
  totalQuestions?: number;
  playerName?: string;
  playerAvatarUrl?: string;
  isVerified?: boolean;
  score?: number;
  onComplete: () => void;
}

function PixelLockIcon({ unlocked }: { unlocked: boolean }) {
  return (
    <svg
      viewBox="0 0 16 18"
      className="w-12 h-14 sm:w-14 sm:h-16 pixelated"
      fill="none"
      aria-hidden="true"
    >
      {/* Shackle */}
      {unlocked ? (
        <path
          d="M5 7V4h1V3h4v1h1v1h2V3h-1V2h-1V1H5v1H4v1H3v4h2z"
          fill="#6ee7b7"
        />
      ) : (
        <path
          d="M3 8V4h1V2h2V1h4v1h2v2h1v4h-2V4h-1V3H6v1H5v4H3z"
          fill="#94a3b8"
        />
      )}
      {/* Body outline */}
      <rect x="1" y="7" width="14" height="10" fill="#020617" />
      {/* Body fill */}
      <rect x="2" y="8" width="12" height="8" fill={unlocked ? "#10b981" : "#4f46e5"} />
      {/* Top highlight */}
      <rect x="2" y="8" width="12" height="2" fill={unlocked ? "#6ee7b7" : "#818cf8"} />
      {/* Bottom shade */}
      <rect x="2" y="14" width="12" height="2" fill={unlocked ? "#047857" : "#312e81"} />
      {/* Keyhole */}
      <rect x="7" y="10" width="2" height="2" fill="#020617" />
      <rect x="7" y="12" width="2" height="2" fill="#020617" />
    </svg>
  );
}

function PixelSpark({ className = "", color = "#7dd3fc" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 7 7" className={`pixelated ${className}`} fill="none" aria-hidden="true">
      <rect x="3" y="0" width="1" height="7" fill={color} />
      <rect x="0" y="3" width="7" height="1" fill={color} />
      <rect x="2" y="2" width="3" height="3" fill="#ffffff" />
      <rect x="3" y="3" width="1" height="1" fill={color} />
    </svg>
  );
}

export default function JoinCinematic({
  mode,
  lang = "nl",
  pinCode,
  quizTitle,
  totalQuestions,
  playerName,
  playerAvatarUrl,
  isVerified = false,
  score,
  onComplete,
}: JoinCinematicProps) {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const confettiFiredRef = useRef(false);
  const doneRef = useRef(false);

  const [countdownStep, setCountdownStep] = useState<3 | 2 | 1 | "GO">(3);
  const [pinBeat, setPinBeat] = useState<"checking" | "unlocked">("checking");
  const [charBeat, setCharBeat] = useState<"warp" | "reveal">("warp");
  const [flashKey, setFlashKey] = useState(0);

  const isPinMode = mode === "pin_unlocked";
  const isCharacterMode = mode === "character_enter";
  const isGameStartMode = mode === "game_start";
  const isGameEndMode = mode === "game_end";
  const isAndroid =
    typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);

  const durationMs = isPinMode
    ? 2550
    : isCharacterMode
    ? 2850
    : isGameStartMode
    ? 2350
    : 2450;

  const finishOnce = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    doneRef.current = false;
    confettiFiredRef.current = false;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    const totalMs = prefersReducedMotion ? 600 : durationMs;
    const timers: number[] = [];

    if (isPinMode) {
      if (prefersReducedMotion) {
        setPinBeat("unlocked");
      } else {
        setPinBeat("checking");
        sfx.playWheelTick(0.35);
        timers.push(window.setTimeout(() => sfx.playWheelTick(0.55), 240));
        timers.push(window.setTimeout(() => sfx.playWheelTick(0.75), 480));
        timers.push(
          window.setTimeout(() => {
            setPinBeat("unlocked");
            setFlashKey((k) => k + 1);
            sfx.playWheelFanfare(true);
            if (!confettiFiredRef.current) {
              confettiFiredRef.current = true;
              try {
                confetti({
                  particleCount: 44,
                  spread: 72,
                  startVelocity: 26,
                  shapes: ["square"],
                  origin: { x: 0.5, y: 0.45 },
                  zIndex: 260,
                  colors: ["#10b981", "#34d399", "#7dd3fc", "#818cf8", "#fde047"],
                  disableForReducedMotion: true,
                });
              } catch {
                // ignore
              }
            }
          }, 760)
        );
      }
    } else if (isCharacterMode) {
      if (prefersReducedMotion) {
        setCharBeat("reveal");
      } else {
        setCharBeat("warp");
        sfx.playWheelTick(0.4);
        timers.push(window.setTimeout(() => sfx.playWheelTick(0.7), 300));
        timers.push(
          window.setTimeout(() => {
            setCharBeat("reveal");
            setFlashKey((k) => k + 1);
            sfx.playWheelFanfare(true);
            if (!confettiFiredRef.current) {
              confettiFiredRef.current = true;
              try {
                confetti({
                  particleCount: 52,
                  spread: 80,
                  startVelocity: 28,
                  shapes: ["square"],
                  origin: { x: 0.5, y: 0.44 },
                  zIndex: 260,
                  colors: ["#6366f1", "#7dd3fc", "#fde047", "#34d399", "#f472b6"],
                  disableForReducedMotion: true,
                });
              } catch {
                // ignore
              }
            }
          }, 680)
        );
      }
    } else if (isGameStartMode && !prefersReducedMotion) {
      setCountdownStep(3);
      sfx.playSelectAnswer();
      timers.push(
        window.setTimeout(() => {
          setCountdownStep(2);
          sfx.playSelectAnswer();
        }, 520)
      );
      timers.push(
        window.setTimeout(() => {
          setCountdownStep(1);
          sfx.playSelectAnswer();
        }, 1040)
      );
      timers.push(
        window.setTimeout(() => {
          setCountdownStep("GO");
          sfx.playLobbyJoin();
          if (!confettiFiredRef.current) {
            confettiFiredRef.current = true;
            try {
              confetti({
                particleCount: 48,
                spread: 80,
                origin: { y: 0.5 },
                zIndex: 260,
                colors: ["#10b981", "#38bdf8", "#6366f1", "#fbbf24", "#ec4899"],
                disableForReducedMotion: true,
              });
            } catch {
              // ignore
            }
          }
        }, 1560)
      );
    } else if (isGameEndMode && !prefersReducedMotion && !confettiFiredRef.current) {
      confettiFiredRef.current = true;
      sfx.playCorrect();
      timers.push(
        window.setTimeout(() => {
          try {
            confetti({
              particleCount: 55,
              spread: 90,
              origin: { x: 0.25, y: 0.55 },
              zIndex: 260,
              colors: ["#fbbf24", "#f59e0b", "#6366f1", "#a855f7", "#38bdf8"],
              disableForReducedMotion: true,
            });
            confetti({
              particleCount: 55,
              spread: 90,
              origin: { x: 0.75, y: 0.55 },
              zIndex: 260,
              colors: ["#fbbf24", "#10b981", "#8b5cf6", "#ec4899", "#38bdf8"],
              disableForReducedMotion: true,
            });
          } catch {
            // ignore
          }
        }, 260)
      );
    }

    timers.push(
      window.setTimeout(() => {
        finishOnce();
      }, totalMs)
    );

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        finishOnce();
      }
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("keydown", handleKey);
    };
  }, [durationMs, isPinMode, isCharacterMode, isGameStartMode, isGameEndMode]);

  const pinParts = (pinCode || "").replace(/\s+/g, "").slice(0, 6);
  const digits = pinParts.split("");
  const formattedFirst = pinParts.slice(0, 3);
  const formattedSecond = pinParts.slice(3, 6);

  const raysBackground = isPinMode
    ? "conic-gradient(from 0deg, transparent 0deg 22deg, rgba(16,185,129,0.2) 22deg 36deg, transparent 36deg 72deg, rgba(56,189,248,0.2) 72deg 88deg, transparent 88deg 140deg, rgba(99,102,241,0.22) 140deg 154deg, transparent 154deg 210deg, rgba(16,185,129,0.2) 210deg 224deg, transparent 224deg 290deg, rgba(56,189,248,0.18) 290deg 304deg, transparent 304deg 360deg)"
    : isGameEndMode
    ? "conic-gradient(from 0deg, transparent 0deg 18deg, rgba(251,191,36,0.34) 18deg 34deg, transparent 34deg 66deg, rgba(168,85,247,0.26) 66deg 82deg, transparent 82deg 122deg, rgba(245,158,11,0.28) 122deg 138deg, transparent 138deg 184deg, rgba(99,102,241,0.26) 184deg 200deg, transparent 200deg 248deg, rgba(251,191,36,0.26) 248deg 264deg, transparent 264deg 310deg, rgba(56,189,248,0.22) 310deg 326deg, transparent 326deg 360deg)"
    : isGameStartMode
    ? "conic-gradient(from 0deg, transparent 0deg 16deg, rgba(251,191,36,0.28) 16deg 30deg, transparent 30deg 62deg, rgba(16,185,129,0.26) 62deg 76deg, transparent 76deg 118deg, rgba(99,102,241,0.28) 118deg 134deg, transparent 134deg 184deg, rgba(56,189,248,0.24) 184deg 198deg, transparent 198deg 248deg, rgba(244,63,94,0.22) 248deg 262deg, transparent 262deg 310deg, rgba(251,191,36,0.22) 310deg 326deg, transparent 326deg 360deg)"
    : "conic-gradient(from 0deg, transparent 0deg 18deg, rgba(129,140,248,0.26) 18deg 34deg, transparent 34deg 68deg, rgba(56,189,248,0.26) 68deg 84deg, transparent 84deg 132deg, rgba(251,191,36,0.16) 132deg 146deg, transparent 146deg 196deg, rgba(99,102,241,0.28) 196deg 214deg, transparent 214deg 272deg, rgba(52,211,153,0.2) 272deg 288deg, transparent 288deg 360deg)";

  const glowBackground = isPinMode
    ? "radial-gradient(circle at center, rgba(16,185,129,0.22) 0%, rgba(15,23,42,0.5) 46%, rgba(6,9,22,0.96) 80%)"
    : isGameEndMode
    ? "radial-gradient(circle at center, rgba(251,191,36,0.34) 0%, rgba(124,58,237,0.22) 40%, rgba(2,6,23,0.97) 80%)"
    : isGameStartMode
    ? countdownStep === "GO"
      ? "radial-gradient(circle at center, rgba(16,185,129,0.36) 0%, rgba(15,23,42,0.45) 44%, rgba(2,6,23,0.96) 80%)"
      : "radial-gradient(circle at center, rgba(251,191,36,0.28) 0%, rgba(99,102,241,0.22) 38%, rgba(2,6,23,0.96) 80%)"
    : "radial-gradient(circle at center, rgba(99,102,241,0.3) 0%, rgba(15,23,42,0.48) 46%, rgba(6,9,22,0.96) 80%)";

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-label={
        isPinMode
          ? lang === "nl"
            ? "Lobby gevonden"
            : "Lobby unlocked"
          : isGameEndMode
          ? lang === "nl"
            ? "Spel afgelopen"
            : "Game finished"
          : isGameStartMode
          ? lang === "nl"
            ? "Spel begint"
            : "Game starting"
          : lang === "nl"
          ? "Speler klaar"
          : "Player ready"
      }
      onClick={finishOnce}
      className="fixed inset-0 h-[100dvh] z-[200] bg-[#060916] text-white overflow-hidden select-none touch-none flex items-center justify-center cursor-pointer"
      style={{ animation: `cinemaFadeOut ${durationMs}ms ease-out forwards` }}
    >
      {/* Subtle scrolling pixel grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-8 pixel-grid-bg opacity-45 animate-pixel-grid-scroll"
      />

      {/* Crisp Rotating Spotlight Rays (Zero Blur, GPU-Composited) */}
      <div
        aria-hidden="true"
        className="animate-cinema-rays absolute w-[115vmax] h-[115vmax] pointer-events-none opacity-30 will-change-transform"
        style={{ background: raysBackground }}
      />

      {/* Radial Vignette Center Glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{ background: glowBackground }}
      />

      {/* Soft broadcast scanlines */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pixel-scanlines opacity-40 pointer-events-none z-10"
      />

      {/* Impact flash on unlock / player reveal */}
      {flashKey > 0 && (isPinMode || isCharacterMode) && (
        <div
          key={flashKey}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 animate-pixel-flash z-30 ${
            isPinMode ? "bg-emerald-100" : "bg-sky-100"
          }`}
        />
      )}

      {/* Top & bottom letterbox bars */}
      <div
        aria-hidden="true"
        className="absolute top-0 inset-x-0 h-12 sm:h-14 bg-black/95 border-b border-white/[0.08] z-20 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 inset-x-0 h-12 sm:h-14 bg-black/95 border-t border-white/[0.08] z-20 pointer-events-none"
      />

      {/* Clear, easy-to-tap Skip button (extra luminous on Android/mobile) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          finishOnce();
        }}
        className={`absolute top-2.5 sm:top-3 right-4 z-40 pointer-events-auto touch-manipulation inline-flex items-center gap-1.5 rounded-full font-extrabold cursor-pointer whitespace-nowrap active:scale-95 transition-transform ${
          isAndroid
            ? "px-5 py-2 min-h-[42px] text-sm bg-gradient-to-r from-cyan-300 via-sky-300 to-indigo-300 text-slate-950 border-2 border-white btn-skip-glow"
            : "px-4 py-1.5 min-h-[36px] text-xs bg-white/15 hover:bg-white/25 border border-white/25 text-white"
        }`}
      >
        <span>{lang === "nl" ? "Overslaan" : "Skip"}</span>
        <SkipForward className="w-3.5 h-3.5" />
      </button>

      {/* Main Center Stage */}
      <div className="relative z-20 flex flex-col items-center text-center px-6 max-w-lg w-full">
        {isGameEndMode ? (
          <>
            <div
              className="animate-cinema-rise inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.26em] text-amber-300 mb-6"
              style={{ animationDelay: "30ms" }}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>{lang === "nl" ? "Grote Finale" : "Grand Finale"}</span>
              {totalQuestions ? (
                <span className="text-white/50">
                  · {totalQuestions} {lang === "nl" ? "vragen" : "questions"}
                </span>
              ) : null}
            </div>

            <div className="relative flex items-center justify-center mb-6 h-36 w-36">
              <span
                aria-hidden="true"
                className="animate-cinema-ring absolute inset-0 rounded-full border-4 border-amber-400"
              />
              <span
                aria-hidden="true"
                className="animate-cinema-ring absolute inset-0 rounded-full border-2 border-violet-400"
                style={{ animationDelay: "180ms" }}
              />
              <span
                aria-hidden="true"
                className="animate-orbit-slow absolute -inset-4 rounded-full border border-dashed border-amber-300/35"
              />
              <div className="animate-cinema-slam w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-200 flex items-center justify-center shadow-2xl shadow-amber-500/40 ring-4 ring-white/25">
                <Trophy className="w-14 h-14 sm:w-16 sm:h-16 text-slate-950 stroke-[2.2]" />
              </div>
            </div>

            <h2
              className="animate-cinema-rise text-3xl sm:text-5xl font-extrabold font-display tracking-tight text-white leading-tight"
              style={{ animationDelay: "160ms" }}
            >
              {lang === "nl" ? "Spel Afgelopen!" : "Game Complete!"}
            </h2>

            <p
              className="animate-cinema-rise text-sm sm:text-base text-amber-200/90 font-medium mt-2.5 max-w-sm truncate"
              style={{ animationDelay: "260ms" }}
            >
              {quizTitle
                ? quizTitle
                : lang === "nl"
                ? "De eindstand wordt nu onthuld..."
                : "Revealing the final podium..."}
            </p>

            {(playerName || typeof score === "number") && (
              <div
                className="animate-cinema-rise mt-6 inline-flex items-center gap-3 pl-2 pr-4 py-2 rounded-full bg-white/10 border border-amber-300/25 shadow-lg"
                style={{ animationDelay: "340ms" }}
              >
                {playerAvatarUrl ? (
                  <img
                    src={playerAvatarUrl}
                    alt={playerName || "Avatar"}
                    className="w-9 h-9 rounded-full object-cover bg-slate-900 border-2 border-amber-300/60"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-amber-500/20 flex items-center justify-center">
                    <Trophy className="w-4 h-4 text-amber-300" />
                  </div>
                )}
                <div className="text-left leading-tight">
                  {playerName && (
                    <p className="text-xs font-bold text-white truncate max-w-[140px]">
                      {playerName}
                    </p>
                  )}
                  {typeof score === "number" && (
                    <p className="text-[11px] font-mono font-bold text-amber-300 tabular-nums">
                      {score.toLocaleString("nl-NL")} pt
                    </p>
                  )}
                </div>
                {isVerified && (
                  <span className="w-4 h-4 rounded-full bg-blue-500 text-white text-[9px] font-black flex items-center justify-center">
                    ✓
                  </span>
                )}
              </div>
            )}
          </>
        ) : isGameStartMode ? (
          <>
            <div
              className="animate-cinema-rise inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.26em] text-amber-300 mb-6"
              style={{ animationDelay: "30ms" }}
            >
              <Zap className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
              <span>{lang === "nl" ? "Het spel begint!" : "Game starting!"}</span>
              {totalQuestions ? (
                <span className="text-white/50">
                  · {totalQuestions} {lang === "nl" ? "vragen" : "questions"}
                </span>
              ) : null}
            </div>

            <div className="relative flex items-center justify-center mb-6 h-40 w-40">
              <span
                key={`ring-${countdownStep}`}
                aria-hidden="true"
                className={`animate-cinema-ring absolute inset-0 rounded-full border-4 ${
                  countdownStep === "GO" ? "border-emerald-400" : "border-amber-400"
                }`}
              />
              <span
                key={`ring2-${countdownStep}`}
                aria-hidden="true"
                className="animate-cinema-ring absolute inset-0 rounded-full border-2 border-indigo-400"
                style={{ animationDelay: "120ms" }}
              />
              <div
                key={`core-${countdownStep}`}
                className={`animate-cinema-slam w-32 h-32 sm:w-36 sm:h-36 rounded-full flex items-center justify-center shadow-2xl ring-4 ring-white/25 ${
                  countdownStep === "GO"
                    ? "bg-gradient-to-tr from-emerald-500 via-teal-400 to-sky-400 shadow-emerald-500/45"
                    : countdownStep === 1
                    ? "bg-gradient-to-tr from-rose-500 via-orange-500 to-amber-400 shadow-rose-500/40"
                    : countdownStep === 2
                    ? "bg-gradient-to-tr from-violet-600 via-indigo-500 to-sky-400 shadow-indigo-500/40"
                    : "bg-gradient-to-tr from-indigo-600 via-violet-500 to-amber-400 shadow-violet-500/40"
                }`}
              >
                <span className="font-display font-extrabold text-white text-5xl sm:text-6xl tracking-tight tabular-nums leading-none">
                  {countdownStep === "GO" ? "GO!" : countdownStep}
                </span>
              </div>
            </div>

            <h2
              className="animate-cinema-rise text-2xl sm:text-4xl font-extrabold font-display tracking-tight text-white leading-tight truncate max-w-[85vw]"
              style={{ animationDelay: "140ms" }}
            >
              {quizTitle || (lang === "nl" ? "Maak je klaar!" : "Get ready!")}
            </h2>

            {playerName && (
              <div
                className="animate-cinema-rise mt-5 inline-flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-full bg-white/10 border border-white/15"
                style={{ animationDelay: "220ms" }}
              >
                {playerAvatarUrl ? (
                  <img
                    src={playerAvatarUrl}
                    alt={playerName}
                    className="w-7 h-7 rounded-full object-cover bg-slate-900 border border-white/25"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center">
                    <Gamepad2 className="w-3.5 h-3.5 text-white" />
                  </div>
                )}
                <span className="text-xs sm:text-sm font-bold text-white truncate max-w-[160px]">
                  {playerName}
                </span>
                {isVerified && (
                  <span className="w-4 h-4 rounded-full bg-blue-500 text-white text-[9px] font-black flex items-center justify-center">
                    ✓
                  </span>
                )}
              </div>
            )}
          </>
        ) : isPinMode ? (
          /* UPGRADED PIN -> CHARACTER MAKER PIXEL-ARCADE TRANSITION */
          <div className="flex flex-col items-center w-full space-y-5">
            <span
              style={{ fontFamily: "var(--font-pixel)" }}
              className={`text-[10px] sm:text-xs uppercase tracking-[0.2em] pixel-text-shadow ${
                pinBeat === "unlocked" ? "text-emerald-300" : "text-cyan-300 animate-pixel-blink"
              }`}
            >
              {pinBeat === "unlocked"
                ? lang === "nl"
                  ? "TOEGANG VERLEEND!"
                  : "ACCESS GRANTED!"
                : lang === "nl"
                ? "PIN CONTROLEREN..."
                : "CHECKING PIN..."}
            </span>

            {/* Animated pixel padlock with sparks */}
            <div className="relative flex items-center justify-center h-28 w-28">
              <span
                aria-hidden="true"
                className={`animate-cinema-ring absolute inset-0 rounded-2xl border-2 ${
                  pinBeat === "unlocked" ? "border-emerald-400" : "border-indigo-400"
                }`}
              />
              {pinBeat === "unlocked" && (
                <>
                  <PixelSpark className="absolute -left-5 top-3 w-4 h-4 animate-pixel-star" color="#6ee7b7" />
                  <PixelSpark className="absolute -right-5 bottom-4 w-3.5 h-3.5 animate-pixel-star" color="#fde047" />
                </>
              )}
              <div
                className={`w-24 h-24 rounded-2xl flex items-center justify-center border-[3px] pixel-stage-frame transition-colors duration-200 ${
                  pinBeat === "unlocked"
                    ? "bg-emerald-950/90 border-emerald-400 animate-pixel-pop"
                    : "bg-indigo-950/90 border-indigo-400 animate-pixel-shake"
                }`}
              >
                <PixelLockIcon unlocked={pinBeat === "unlocked"} />
              </div>
            </div>

            {/* 6 individual pixel digit lock-in tiles */}
            {digits.length > 0 && (
              <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                {digits.map((d, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 sm:gap-2">
                    {idx === 3 && (
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-1 bg-slate-500"
                      />
                    )}
                    <div
                      style={{
                        fontFamily: "var(--font-pixel)",
                        animationDelay: `${idx * 70}ms`,
                      }}
                      className={`w-10 h-12 sm:w-12 sm:h-14 border-[3px] flex items-center justify-center text-lg sm:text-xl tabular-nums animate-pixel-pop transition-colors ${
                        pinBeat === "unlocked"
                          ? "bg-emerald-500/25 border-emerald-300 text-emerald-100"
                          : "bg-slate-900/90 border-indigo-400 text-white"
                      }`}
                    >
                      {d}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Headline & destination hint */}
            <div className="space-y-1.5 pt-1">
              <h2 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight text-white leading-tight">
                {pinBeat === "unlocked"
                  ? lang === "nl"
                    ? "Lobby gevonden!"
                    : "Lobby unlocked!"
                  : lang === "nl"
                  ? "Even geduld..."
                  : "One moment..."}
              </h2>
              <p className="text-sm sm:text-base text-sky-200 font-semibold truncate max-w-sm mx-auto">
                {quizTitle
                  ? quizTitle
                  : lang === "nl"
                  ? "Je gaat nu naar de karaktermaker"
                  : "Opening character creator"}
              </p>
            </div>

            {/* Stepped loading strip into character maker */}
            <div className="w-56 sm:w-64 space-y-1.5">
              <div className="h-3 bg-slate-950 border-2 border-emerald-400/70 p-0.5">
                <div
                  className="h-full w-full bg-gradient-to-r from-emerald-400 via-cyan-300 to-indigo-400 origin-left"
                  style={{ animation: `cinemaProgress ${durationMs}ms steps(14, end) forwards` }}
                />
              </div>
              <p
                style={{ fontFamily: "var(--font-pixel)" }}
                className="text-[8px] sm:text-[9px] text-emerald-300/90 uppercase tracking-wider"
              >
                {lang === "nl" ? "Naar karaktermaker..." : "To character maker..."}
              </p>
            </div>
          </div>
        ) : (
          /* UPGRADED CHARACTER MAKER -> LOBBY PIXEL-ARCADE TRANSITION */
          <div className="flex flex-col items-center w-full space-y-5">
            <span
              style={{ fontFamily: "var(--font-pixel)" }}
              className={`text-[10px] sm:text-xs uppercase tracking-[0.2em] pixel-text-shadow ${
                charBeat === "reveal" ? "text-amber-300" : "text-cyan-300 animate-pixel-blink"
              }`}
            >
              {charBeat === "reveal"
                ? lang === "nl"
                  ? "SPELER GEREED!"
                  : "PLAYER READY!"
                : lang === "nl"
                ? "KARAKTER LADEN..."
                : "LOADING CHARACTER..."}
            </span>

            {/* Fighter Card / Player Portal Frame */}
            <div className="relative flex items-center justify-center">
              {charBeat === "reveal" && (
                <>
                  <span
                    aria-hidden="true"
                    className="animate-cinema-ring absolute w-40 h-40 sm:w-44 sm:h-44 rounded-3xl border-2 border-cyan-300"
                  />
                  <span
                    aria-hidden="true"
                    className="animate-cinema-ring absolute w-40 h-40 sm:w-44 sm:h-44 rounded-3xl border-2 border-indigo-400"
                    style={{ animationDelay: "160ms" }}
                  />
                  <PixelSpark className="absolute -left-7 top-2 w-4 h-4 animate-pixel-star" color="#fde047" />
                  <PixelSpark className="absolute -right-7 bottom-3 w-4 h-4 animate-pixel-star" color="#7dd3fc" />
                </>
              )}

              <div
                className={`relative p-4 sm:p-5 rounded-3xl bg-[#0d1430] border-[3px] pixel-stage-frame flex flex-col items-center gap-3 min-w-[240px] max-w-[300px] ${
                  charBeat === "reveal"
                    ? "border-cyan-300 animate-pixel-pop"
                    : "border-indigo-400/70"
                }`}
              >
                {/* Pixel corner rivets */}
                <span aria-hidden="true" className="absolute top-2 left-2 w-1.5 h-1.5 bg-cyan-300/80" />
                <span aria-hidden="true" className="absolute top-2 right-2 w-1.5 h-1.5 bg-cyan-300/80" />
                <span aria-hidden="true" className="absolute bottom-2 left-2 w-1.5 h-1.5 bg-indigo-400/80" />
                <span aria-hidden="true" className="absolute bottom-2 right-2 w-1.5 h-1.5 bg-indigo-400/80" />

                <div className="relative p-1 rounded-full bg-gradient-to-tr from-indigo-500 via-violet-400 to-cyan-300 shadow-lg">
                  {playerAvatarUrl ? (
                    <img
                      src={playerAvatarUrl}
                      alt={playerName || "Avatar"}
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover bg-slate-950 border-4 border-slate-950"
                    />
                  ) : (
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-indigo-600 border-4 border-slate-950 flex items-center justify-center">
                      <Gamepad2 className="w-12 h-12 text-white" />
                    </div>
                  )}
                  {isVerified && (
                    <span
                      className="absolute bottom-0.5 right-0.5 w-7 h-7 rounded-full bg-sky-500 border-3 border-slate-950 text-white text-xs font-black flex items-center justify-center"
                      title={lang === "nl" ? "Geverifieerde speler" : "Verified player"}
                    >
                      ✓
                    </span>
                  )}
                </div>

                <div className="space-y-0.5 max-w-full">
                  <h2 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-white truncate max-w-[230px]">
                    {playerName || (lang === "nl" ? "Speler" : "Player")}
                  </h2>
                  {formattedFirst && (
                    <p className="text-[11px] font-mono font-bold text-cyan-300/90 tracking-widest">
                      PIN {formattedFirst} {formattedSecond}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-lg sm:text-xl font-extrabold font-display text-white">
                {charBeat === "reveal"
                  ? lang === "nl"
                    ? "Welkom in de lobby!"
                    : "Welcome to the lobby!"
                  : lang === "nl"
                  ? "Verbinding maken..."
                  : "Connecting..."}
              </p>
              {quizTitle && (
                <p className="text-xs sm:text-sm text-indigo-200/90 font-medium truncate max-w-xs mx-auto">
                  {quizTitle}
                </p>
              )}
            </div>

            {/* Stepped loading strip into lobby */}
            <div className="w-56 sm:w-64 space-y-1.5">
              <div className="h-3 bg-slate-950 border-2 border-cyan-400/70 p-0.5">
                <div
                  className="h-full w-full bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-300 origin-left"
                  style={{ animation: `cinemaProgress ${durationMs}ms steps(16, end) forwards` }}
                />
              </div>
              <p
                style={{ fontFamily: "var(--font-pixel)" }}
                className="text-[8px] sm:text-[9px] text-cyan-300/90 uppercase tracking-wider inline-flex items-center gap-1"
              >
                <Check className="w-3 h-3 text-emerald-300" />
                {lang === "nl" ? "Naar de wachtlobby..." : "Entering lobby..."}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Timing Progress Hairline */}
      <div
        aria-hidden="true"
        className="absolute bottom-12 sm:bottom-14 inset-x-0 h-1 bg-white/10 z-30 pointer-events-none"
      >
        <div
          className={`h-full w-full origin-left ${
            isPinMode
              ? "bg-gradient-to-r from-emerald-400 via-cyan-300 to-indigo-400"
              : isGameEndMode
              ? "bg-gradient-to-r from-amber-400 via-yellow-300 to-violet-400"
              : isGameStartMode
              ? "bg-gradient-to-r from-amber-400 via-emerald-400 to-sky-400"
              : "bg-gradient-to-r from-indigo-500 via-cyan-300 to-emerald-300"
          }`}
          style={{ animation: `cinemaProgress ${durationMs}ms linear forwards` }}
        />
      </div>
    </div>,
    document.body
  );
}
