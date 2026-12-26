import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Gamepad2, SkipForward, Sparkles, Trophy, Zap } from "lucide-react";
import confetti from "canvas-confetti";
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
  const [countdownStep, setCountdownStep] = useState<3 | 2 | 1 | "GO">(3);

  const isPinMode = mode === "pin_unlocked";
  const isGameStartMode = mode === "game_start";
  const isGameEndMode = mode === "game_end";
  const durationMs = isPinMode ? 1550 : isGameStartMode ? 2350 : isGameEndMode ? 2450 : 2100;

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    const totalMs = prefersReducedMotion ? 550 : durationMs;

    const timers: number[] = [];

    if (isGameStartMode && !prefersReducedMotion) {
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
              // ignore confetti errors in headless browsers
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
            // ignore confetti errors in headless browsers
          }
        }, 260)
      );
    } else if (!isPinMode && !isGameStartMode && !isGameEndMode && !prefersReducedMotion && !confettiFiredRef.current) {
      confettiFiredRef.current = true;
      timers.push(
        window.setTimeout(() => {
          try {
            confetti({
              particleCount: 38,
              spread: 68,
              origin: { y: 0.48 },
              zIndex: 260,
              colors: ["#6366f1", "#8b5cf6", "#38bdf8", "#10b981", "#fbbf24"],
              disableForReducedMotion: true,
            });
          } catch {
            // ignore confetti errors in headless browsers
          }
        }, 320)
      );
    }

    timers.push(
      window.setTimeout(() => {
        onCompleteRef.current();
      }, totalMs)
    );

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onCompleteRef.current();
      }
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("keydown", handleKey);
    };
  }, [durationMs, isPinMode, isGameStartMode, isGameEndMode]);

  const pinParts = (pinCode || "").replace(/\s+/g, "");
  const formattedFirst = pinParts.slice(0, 3);
  const formattedSecond = pinParts.slice(3, 6);

  const raysBackground = isPinMode
    ? "conic-gradient(from 0deg, transparent 0deg 22deg, rgba(16,185,129,0.22) 22deg 36deg, transparent 36deg 72deg, rgba(99,102,241,0.24) 72deg 88deg, transparent 88deg 140deg, rgba(56,189,248,0.18) 140deg 154deg, transparent 154deg 210deg, rgba(99,102,241,0.22) 210deg 224deg, transparent 224deg 290deg, rgba(16,185,129,0.18) 290deg 304deg, transparent 304deg 360deg)"
    : isGameEndMode
    ? "conic-gradient(from 0deg, transparent 0deg 18deg, rgba(251,191,36,0.34) 18deg 34deg, transparent 34deg 66deg, rgba(168,85,247,0.26) 66deg 82deg, transparent 82deg 122deg, rgba(245,158,11,0.28) 122deg 138deg, transparent 138deg 184deg, rgba(99,102,241,0.26) 184deg 200deg, transparent 200deg 248deg, rgba(251,191,36,0.26) 248deg 264deg, transparent 264deg 310deg, rgba(56,189,248,0.22) 310deg 326deg, transparent 326deg 360deg)"
    : isGameStartMode
    ? "conic-gradient(from 0deg, transparent 0deg 16deg, rgba(251,191,36,0.28) 16deg 30deg, transparent 30deg 62deg, rgba(16,185,129,0.26) 62deg 76deg, transparent 76deg 118deg, rgba(99,102,241,0.28) 118deg 134deg, transparent 134deg 184deg, rgba(56,189,248,0.24) 184deg 198deg, transparent 198deg 248deg, rgba(244,63,94,0.22) 248deg 262deg, transparent 262deg 310deg, rgba(251,191,36,0.22) 310deg 326deg, transparent 326deg 360deg)"
    : "conic-gradient(from 0deg, transparent 0deg 18deg, rgba(139,92,246,0.3) 18deg 34deg, transparent 34deg 68deg, rgba(56,189,248,0.24) 68deg 84deg, transparent 84deg 132deg, rgba(251,191,36,0.18) 132deg 146deg, transparent 146deg 196deg, rgba(99,102,241,0.28) 196deg 214deg, transparent 214deg 272deg, rgba(16,185,129,0.22) 272deg 288deg, transparent 288deg 360deg)";

  const glowBackground = isPinMode
    ? "radial-gradient(circle at center, rgba(16,185,129,0.22) 0%, rgba(15,23,42,0.5) 45%, rgba(2,6,23,0.96) 80%)"
    : isGameEndMode
    ? "radial-gradient(circle at center, rgba(251,191,36,0.34) 0%, rgba(124,58,237,0.22) 40%, rgba(2,6,23,0.97) 80%)"
    : isGameStartMode
    ? countdownStep === "GO"
      ? "radial-gradient(circle at center, rgba(16,185,129,0.36) 0%, rgba(15,23,42,0.45) 44%, rgba(2,6,23,0.96) 80%)"
      : "radial-gradient(circle at center, rgba(251,191,36,0.28) 0%, rgba(99,102,241,0.22) 38%, rgba(2,6,23,0.96) 80%)"
    : "radial-gradient(circle at center, rgba(99,102,241,0.32) 0%, rgba(15,23,42,0.48) 44%, rgba(2,6,23,0.96) 80%)";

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
      onClick={() => onCompleteRef.current()}
      className="fixed inset-0 h-[100dvh] z-[200] bg-slate-950 text-white overflow-hidden select-none touch-none flex items-center justify-center cursor-pointer"
      style={{ animation: `cinemaFadeOut ${durationMs}ms ease-out forwards` }}
    >
      {/* Pure CSS Rotating Spotlight Rays (Zero Blur, GPU-Composited) */}
      <div
        aria-hidden="true"
        className="animate-cinema-rays absolute w-[120vmax] h-[120vmax] pointer-events-none opacity-25 will-change-transform"
        style={{ background: raysBackground }}
      />

      {/* Crisp Radial Vignette Center Glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        style={{ background: glowBackground }}
      />

      {/* Widescreen Letterbox Bars */}
      <div
        aria-hidden="true"
        className="absolute top-0 inset-x-0 h-10 sm:h-12 bg-black/95 z-20 pointer-events-none"
        style={{ animation: `cinemaBarTop ${durationMs}ms cubic-bezier(0.16, 1, 0.3, 1) forwards` }}
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 inset-x-0 h-10 sm:h-12 bg-black/95 z-20 pointer-events-none"
        style={{ animation: `cinemaBarBottom ${durationMs}ms cubic-bezier(0.16, 1, 0.3, 1) forwards` }}
      />

      {/* Skip Hint */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onCompleteRef.current();
        }}
        className="absolute top-14 sm:top-16 right-5 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white/80 hover:text-white transition-colors cursor-pointer"
      >
        <span>{lang === "nl" ? "Overslaan" : "Skip"}</span>
        <SkipForward className="w-3.5 h-3.5" />
      </button>

      {/* Main Center Stage */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-lg w-full">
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

            {/* Golden Trophy Slam with Dual Shockwave Rings */}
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
              <span>
                {lang === "nl" ? "Het spel begint!" : "Game starting!"}
              </span>
              {totalQuestions ? (
                <span className="text-white/50">
                  · {totalQuestions} {lang === "nl" ? "vragen" : "questions"}
                </span>
              ) : null}
            </div>

            {/* Dramatic 3 -> 2 -> 1 -> GO! Burst */}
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
                  {countdownStep === "GO" ? (lang === "nl" ? "GO!" : "GO!") : countdownStep}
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
          <>
            <span
              className="animate-cinema-rise font-mono text-xs font-bold uppercase tracking-[0.26em] text-emerald-400 mb-5"
              style={{ animationDelay: "60ms" }}
            >
              {lang === "nl" ? "Toegang verleend" : "Access granted"}
            </span>

            {/* Expanding Shockwave + Verified Badge */}
            <div className="relative flex items-center justify-center mb-6">
              <span
                aria-hidden="true"
                className="animate-cinema-ring absolute w-28 h-28 rounded-full border-2 border-emerald-400"
              />
              <span
                aria-hidden="true"
                className="animate-cinema-ring absolute w-28 h-28 rounded-full border-2 border-indigo-400"
                style={{ animationDelay: "180ms" }}
              />
              <div className="animate-cinema-slam w-24 h-24 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-2xl shadow-emerald-500/35 ring-4 ring-white/20">
                <Check className="w-12 h-12 text-white stroke-[3.2]" />
              </div>
            </div>

            {/* 3+3 PIN Lock-in Strip */}
            {formattedFirst && (
              <div
                className="animate-cinema-rise inline-flex items-center gap-2.5 px-5 py-2.5 rounded-2xl bg-slate-900/90 border border-emerald-400/40 font-mono text-2xl sm:text-3xl font-extrabold tracking-[0.18em] text-white mb-5 shadow-lg"
                style={{ animationDelay: "140ms" }}
              >
                <span>{formattedFirst}</span>
                <span className="text-emerald-400/70">·</span>
                <span>{formattedSecond}</span>
              </div>
            )}

            <h2
              className="animate-cinema-rise text-3xl sm:text-5xl font-extrabold font-display tracking-tight text-white leading-tight"
              style={{ animationDelay: "220ms" }}
            >
              {lang === "nl" ? "Lobby gevonden!" : "Lobby unlocked!"}
            </h2>

            <p
              className="animate-cinema-rise text-sm sm:text-base text-slate-300 font-medium mt-2.5 max-w-sm truncate"
              style={{ animationDelay: "320ms" }}
            >
              {quizTitle
                ? quizTitle
                : lang === "nl"
                ? "Kies nu je karakter..."
                : "Now pick your character..."}
            </p>
          </>
        ) : (
          <>
            <div
              className="animate-cinema-rise inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.24em] text-indigo-300 mb-5"
              style={{ animationDelay: "40ms" }}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>{lang === "nl" ? "Speler gereed" : "Player ready"}</span>
              {formattedFirst && (
                <span className="text-white/50">
                  · {formattedFirst} {formattedSecond}
                </span>
              )}
            </div>

            {/* Dramatic Avatar Reveal Stage */}
            <div className="relative flex items-center justify-center mb-6">
              <span
                aria-hidden="true"
                className="animate-cinema-ring absolute w-36 h-36 sm:w-40 sm:h-40 rounded-full border-2 border-indigo-400"
              />
              <span
                aria-hidden="true"
                className="animate-cinema-ring absolute w-36 h-36 sm:w-40 sm:h-40 rounded-full border-2 border-sky-400"
                style={{ animationDelay: "220ms" }}
              />
              <div className="animate-cinema-slam relative p-1.5 rounded-full bg-gradient-to-tr from-indigo-500 via-violet-400 to-sky-400 shadow-2xl shadow-indigo-500/40">
                {playerAvatarUrl ? (
                  <img
                    src={playerAvatarUrl}
                    alt={playerName || "Avatar"}
                    className="w-28 h-28 sm:w-36 sm:h-36 rounded-full object-cover bg-slate-900 border-4 border-slate-950"
                  />
                ) : (
                  <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-indigo-600 border-4 border-slate-950 flex items-center justify-center">
                    <Gamepad2 className="w-14 h-14 text-white" />
                  </div>
                )}
                {isVerified && (
                  <span
                    className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-blue-500 border-4 border-slate-950 text-white text-sm font-black flex items-center justify-center shadow-lg"
                    title={lang === "nl" ? "Geverifieerde speler" : "Verified player"}
                  >
                    ✓
                  </span>
                )}
              </div>
            </div>

            <div
              className="animate-cinema-rise flex items-center justify-center gap-2 mb-1"
              style={{ animationDelay: "180ms" }}
            >
              <h2 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight text-white truncate max-w-[85vw]">
                {playerName || (lang === "nl" ? "Speler" : "Player")}
              </h2>
            </div>

            <p
              className="animate-cinema-rise text-base sm:text-lg font-semibold text-indigo-300 tracking-wide mt-1"
              style={{ animationDelay: "280ms" }}
            >
              {lang === "nl" ? "Klaar voor de strijd!" : "Ready to play!"}
            </p>

            {quizTitle && (
              <p
                className="animate-cinema-rise text-xs sm:text-sm text-slate-400 font-medium mt-3 max-w-xs truncate"
                style={{ animationDelay: "360ms" }}
              >
                {quizTitle}
              </p>
            )}
          </>
        )}
      </div>

      {/* Bottom Timing Progress Line */}
      <div
        aria-hidden="true"
        className="absolute bottom-10 sm:bottom-12 inset-x-0 h-1 bg-white/10 z-30 pointer-events-none"
      >
        <div
          className={`h-full w-full origin-left ${
            isPinMode
              ? "bg-gradient-to-r from-emerald-400 via-teal-400 to-sky-400"
              : isGameEndMode
              ? "bg-gradient-to-r from-amber-400 via-yellow-300 to-violet-400"
              : isGameStartMode
              ? "bg-gradient-to-r from-amber-400 via-emerald-400 to-sky-400"
              : "bg-gradient-to-r from-indigo-500 via-violet-400 to-sky-400"
          }`}
          style={{ animation: `cinemaProgress ${durationMs}ms linear forwards` }}
        />
      </div>
    </div>,
    document.body
  );
}
