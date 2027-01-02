import React, { useEffect, useState, useRef, useCallback } from "react";
import confetti from "../lib/pixelConfetti";
import { RotateCcw, FastForward, Flame } from "lucide-react";
import { sfx } from "../soundManager";

export interface Top3PixelPlayer {
  id: string;
  displayName: string;
  avatarUrl: string;
  isVerified?: boolean;
  score: number;
  streak?: number;
}

interface LeaderboardTop3PixelProps {
  players: Top3PixelPlayer[];
  lang?: "nl" | "en";
  compact?: boolean;
  soundEnabled?: boolean;
  questionNumber?: number;
  totalQuestions?: number;
  highlightPlayerId?: string;
  resetToken?: string | number;
}

type RevealStage = "intro" | "rank3" | "rank2" | "drumroll" | "rank1" | "done";

const STAGE_ORDER: Record<RevealStage, number> = {
  intro: 0,
  rank3: 1,
  rank2: 2,
  drumroll: 3,
  rank1: 4,
  done: 5,
};

function PixelCrown({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 11"
      className={`pixelated ${className}`}
      fill="none"
      aria-hidden="true"
    >
      {/* Outline */}
      <path d="M1 3h2v1h1v1h1V3h1V2h1V1h2v1h1v1h1v2h1V4h1V3h2v7H1V3z" fill="#020617" />
      {/* Gold body */}
      <rect x="2" y="4" width="12" height="5" fill="#f59e0b" />
      <rect x="2" y="3" width="1" height="2" fill="#fbbf24" />
      <rect x="13" y="3" width="1" height="2" fill="#fbbf24" />
      <rect x="7" y="2" width="2" height="4" fill="#fde047" />
      <rect x="6" y="3" width="4" height="2" fill="#fbbf24" />
      {/* Highlight strip */}
      <rect x="2" y="7" width="12" height="1" fill="#fde047" />
      <rect x="2" y="8" width="12" height="1" fill="#b45309" />
      {/* Pixel gems */}
      <rect x="4" y="6" width="1" height="1" fill="#ef4444" />
      <rect x="7" y="6" width="2" height="1" fill="#38bdf8" />
      <rect x="11" y="6" width="1" height="1" fill="#22c55e" />
    </svg>
  );
}

function PixelStar({ className = "", color = "#fde047" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 7 7" className={`pixelated ${className}`} fill="none" aria-hidden="true">
      <rect x="3" y="0" width="1" height="7" fill={color} />
      <rect x="0" y="3" width="7" height="1" fill={color} />
      <rect x="2" y="2" width="3" height="3" fill="#ffffff" />
      <rect x="3" y="3" width="1" height="1" fill={color} />
    </svg>
  );
}

function PixelTrophyMini({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 11 11" className={`pixelated ${className}`} fill="none" aria-hidden="true">
      <rect x="2" y="1" width="7" height="5" fill="#fbbf24" />
      <rect x="1" y="2" width="1" height="2" fill="#f59e0b" />
      <rect x="9" y="2" width="1" height="2" fill="#f59e0b" />
      <rect x="3" y="6" width="5" height="1" fill="#d97706" />
      <rect x="4" y="7" width="3" height="2" fill="#b45309" />
      <rect x="3" y="9" width="5" height="1" fill="#fbbf24" />
      <rect x="3" y="2" width="1" height="3" fill="#fef08a" />
    </svg>
  );
}

export default function LeaderboardTop3Pixel({
  players,
  lang = "nl",
  compact = false,
  soundEnabled = true,
  questionNumber,
  totalQuestions,
  highlightPlayerId,
  resetToken,
}: LeaderboardTop3PixelProps) {
  const top3 = players.slice(0, 3);
  const first = top3[0] ?? null;
  const second = top3[1] ?? null;
  const third = top3[2] ?? null;

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const [stage, setStage] = useState<RevealStage>(prefersReducedMotion ? "done" : "intro");
  const [flashKey, setFlashKey] = useState(0);
  const [runId, setRunId] = useState(0);
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const soundEnabledRef = useRef(soundEnabled);
  const stageRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  const firePixelConfetti = useCallback(() => {
    if (prefersReducedMotion || typeof window === "undefined") return;
    let originY = 0.36;
    if (stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      if (window.innerHeight > 0) {
        originY = Math.max(0.18, Math.min(0.75, (rect.top + rect.height * 0.38) / window.innerHeight));
      }
    }
    const colors = ["#fbbf24", "#fde047", "#38bdf8", "#818cf8", "#f472b6", "#34d399"];
    confetti({
      particleCount: compact ? 32 : 58,
      spread: compact ? 55 : 74,
      startVelocity: compact ? 22 : 30,
      shapes: ["square"],
      scalar: compact ? 0.9 : 1.15,
      colors,
      origin: { x: 0.5, y: originY },
      disableForReducedMotion: true,
      zIndex: 999,
    });
  }, [compact, prefersReducedMotion]);

  const playTimeline = useCallback(() => {
    clearTimers();
    if (prefersReducedMotion || top3.length === 0) {
      setStage("done");
      return;
    }

    setStage("intro");

    let elapsed = 440;

    if (third) {
      const t3 = elapsed;
      timersRef.current.push(
        setTimeout(() => {
          setStage("rank3");
          if (soundEnabledRef.current) sfx.playWheelTick(0.28);
        }, t3)
      );
      elapsed += 860;
    }

    if (second) {
      const t2 = elapsed;
      timersRef.current.push(
        setTimeout(() => {
          setStage("rank2");
          if (soundEnabledRef.current) sfx.playWheelTick(0.58);
        }, t2)
      );
      elapsed += 920;
    }

    if (first) {
      const tDrum = elapsed;
      timersRef.current.push(
        setTimeout(() => {
          setStage("drumroll");
          if (soundEnabledRef.current) sfx.playWheelTick(0.82);
        }, tDrum)
      );
      elapsed += 640;

      const t1 = elapsed;
      timersRef.current.push(
        setTimeout(() => {
          setStage("rank1");
          setFlashKey((k) => k + 1);
          if (soundEnabledRef.current) sfx.playWheelFanfare(true);
          firePixelConfetti();
        }, t1)
      );
      elapsed += 950;
    }

    timersRef.current.push(
      setTimeout(() => {
        setStage("done");
      }, elapsed)
    );
  }, [clearTimers, firePixelConfetti, first, prefersReducedMotion, second, third, top3.length]);

  useEffect(() => {
    playTimeline();
    return () => {
      clearTimers();
    };
    // Re-run on explicit replay (runId), new question (resetToken), or top-3 count switching from 0 to populated.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId, resetToken, top3.length > 0]);

  const handleSkip = () => {
    clearTimers();
    setStage("done");
  };

  const handleReplay = () => {
    setRunId((id) => id + 1);
  };

  const order = STAGE_ORDER[stage];
  const showRank3 = !!third && order >= STAGE_ORDER.rank3;
  const showRank2 = !!second && order >= STAGE_ORDER.rank2;
  const showDrumroll = !!first && stage === "drumroll";
  const showRank1 = !!first && order >= STAGE_ORDER.rank1;
  const isAnimating = stage !== "done";

  if (top3.length === 0) {
    return (
      <section
        className="relative overflow-hidden rounded-2xl bg-[#0b1026] pixel-stage-frame p-6 text-center"
        style={{ fontFamily: "var(--font-pixel)" }}
      >
        <p className="text-[11px] text-slate-400 tracking-wider uppercase">
          {lang === "nl" ? "Geen spelers in top 3" : "No players in top 3"}
        </p>
      </section>
    );
  }

  const slotHeights = compact
    ? { first: "h-24", second: "h-[4.6rem]", third: "h-14" }
    : { first: "h-32 sm:h-36", second: "h-24 sm:h-28", third: "h-[4.5rem] sm:h-20" };

  const avatarSizes = compact
    ? { first: "w-12 h-12", other: "w-10 h-10" }
    : { first: "w-16 h-16 sm:w-[4.5rem] sm:h-[4.5rem]", other: "w-12 h-12 sm:w-14 sm:h-14" };

  const renderSlot = (
    player: Top3PixelPlayer | null,
    rank: 1 | 2 | 3,
    isVisible: boolean
  ) => {
    const isGold = rank === 1;
    const isSilver = rank === 2;
    const isSelf = !!highlightPlayerId && player?.id === highlightPlayerId;

    const pedestalColor = isGold
      ? "bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 pixel-box-gold text-slate-950"
      : isSilver
      ? "bg-gradient-to-b from-slate-200 via-slate-300 to-slate-400 pixel-box-silver text-slate-950"
      : "bg-gradient-to-b from-orange-400 via-amber-600 to-amber-800 pixel-box-bronze text-amber-50";

    const heightClass = isGold
      ? slotHeights.first
      : isSilver
      ? slotHeights.second
      : slotHeights.third;

    const frameBorder = isGold
      ? "border-amber-300"
      : isSilver
      ? "border-slate-300"
      : "border-orange-500";

    const rankTextColor = isGold
      ? "text-amber-300"
      : isSilver
      ? "text-slate-200"
      : "text-orange-300";

    // Reserve layout space even before reveal so podium never shifts vertically
    if (!player) {
      return <div className="flex-1 min-w-0" aria-hidden="true" />;
    }

    return (
      <div
        className={`relative flex-1 min-w-0 flex flex-col items-center justify-end ${
          isGold ? "z-20" : "z-10"
        }`}
      >
        {/* Drumroll mystery box for #1 */}
        {isGold && showDrumroll && (
          <div className="flex flex-col items-center justify-end w-full animate-pixel-shake mb-2">
            <div
              className={`${compact ? "w-11 h-11 text-base" : "w-14 h-14 sm:w-16 sm:h-16 text-xl"} bg-indigo-950 border-[3px] border-amber-400 flex items-center justify-center text-amber-300 pixel-box-gold`}
              style={{ fontFamily: "var(--font-pixel)" }}
            >
              ?
            </div>
            <span
              className="mt-2 text-[9px] sm:text-[10px] text-amber-300 tracking-widest animate-pixel-blink"
              style={{ fontFamily: "var(--font-pixel)" }}
            >
              #1...
            </span>
          </div>
        )}

        {/* Revealed Player + Pedestal */}
        {isVisible && (
          <div className="w-full flex flex-col items-center">
            {/* Crown + pixel stars for #1 */}
            {isGold && (
              <div className="relative flex items-center justify-center mb-1">
                <PixelStar
                  className={`absolute -left-5 sm:-left-7 top-1 ${compact ? "w-2.5 h-2.5" : "w-3.5 h-3.5"} animate-pixel-star`}
                  color="#fde047"
                />
                <PixelStar
                  className={`absolute -right-5 sm:-right-7 top-0 ${compact ? "w-2.5 h-2.5" : "w-3 h-3"} animate-pixel-star`}
                  color="#38bdf8"
                />
                <div className={stage === "rank1" ? "animate-pixel-crown-drop" : "animate-pixel-crown-bob"}>
                  <PixelCrown className={compact ? "w-7 h-5" : "w-10 h-7 sm:w-12 sm:h-8"} />
                </div>
              </div>
            )}

            {/* Avatar square pixel frame */}
            <div
              className={`relative ${
                isGold ? avatarSizes.first : avatarSizes.other
              } border-[3px] ${frameBorder} bg-slate-900 p-0.5 mb-2 shrink-0 animate-pixel-pop ${
                isSelf ? "ring-2 ring-cyan-300 ring-offset-2 ring-offset-[#0b1026]" : ""
              }`}
              style={{
                boxShadow: "0 4px 0 0 #020617",
              }}
            >
              <img
                src={player.avatarUrl}
                alt={player.displayName}
                className="w-full h-full object-cover pixelated bg-slate-800"
              />
              {isSelf && (
                <span
                  className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-cyan-400 text-slate-950 text-[7px] uppercase leading-none whitespace-nowrap border border-slate-950"
                  style={{ fontFamily: "var(--font-pixel)" }}
                >
                  {lang === "nl" ? "JIJ" : "YOU"}
                </span>
              )}
            </div>

            {/* Nickname */}
            <div
              className={`w-full px-1 flex items-center justify-center gap-1 mb-1 ${
                compact ? "mt-0.5" : "mt-0.5"
              }`}
            >
              <span
                className={`truncate max-w-full font-bold text-white leading-tight ${
                  compact
                    ? isGold
                      ? "text-xs"
                      : "text-[11px]"
                    : isGold
                    ? "text-sm sm:text-base"
                    : "text-xs sm:text-sm"
                }`}
              >
                {player.displayName}
              </span>
              {player.isVerified && (
                <span
                  className="inline-flex items-center justify-center bg-sky-500 text-white w-3.5 h-3.5 text-[9px] font-black shrink-0 border border-slate-950"
                  title={lang === "nl" ? "Geverifieerde speler" : "Verified player"}
                >
                  ✓
                </span>
              )}
            </div>

            {/* Score badge */}
            <div
              className={`mb-2 px-1.5 py-0.5 bg-slate-950/90 border border-slate-700/80 ${rankTextColor} tabular-nums leading-tight ${
                compact ? "text-[9px]" : "text-[10px] sm:text-xs"
              }`}
              style={{ fontFamily: "var(--font-pixel)" }}
            >
              {player.score.toLocaleString("nl-NL")}
            </div>

            {/* Pixel Pedestal Block */}
            <div
              className={`w-full ${heightClass} ${pedestalColor} relative flex flex-col items-center justify-start pt-2.5 sm:pt-3 animate-pixel-pedestal`}
            >
              {/* Top pixel sheen bricks */}
              <div className="absolute top-1 left-1.5 right-1.5 h-1 bg-white/30" aria-hidden="true" />
              <span
                className={`leading-none ${
                  compact
                    ? isGold
                      ? "text-2xl"
                      : "text-xl"
                    : isGold
                    ? "text-3xl sm:text-4xl"
                    : "text-2xl sm:text-3xl"
                }`}
                style={{ fontFamily: "var(--font-pixel)" }}
              >
                {rank}
              </span>
              {!compact && player.streak && player.streak > 1 ? (
                <span className="mt-auto mb-2 inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-slate-950/75 text-orange-300 text-[9px] font-bold font-mono border border-slate-950/60">
                  <Flame className="w-2.5 h-2.5 text-amber-300" />
                  {player.streak}
                </span>
              ) : (
                <span
                  className={`mt-auto mb-2 opacity-75 uppercase tracking-wider ${
                    compact ? "text-[7px]" : "text-[8px] sm:text-[9px]"
                  }`}
                  style={{ fontFamily: "var(--font-pixel)" }}
                >
                  {isGold ? (lang === "nl" ? "1e" : "1st") : isSilver ? (lang === "nl" ? "2e" : "2nd") : (lang === "nl" ? "3e" : "3rd")}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      ref={stageRef}
      className={`relative overflow-hidden rounded-2xl bg-[#090e22] pixel-stage-frame ${
        compact ? "p-3.5 sm:p-4" : "p-4 sm:p-6"
      }`}
    >
      {/* Subtle scrolling pixel grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-8 pixel-grid-bg opacity-55 animate-pixel-grid-scroll"
      />
      {/* Soft CRT scanlines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 pixel-scanlines opacity-55"
      />
      {/* Flash when #1 slams in */}
      {flashKey > 0 && stage === "rank1" && (
        <div
          key={flashKey}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-amber-100 animate-pixel-flash z-30"
        />
      )}

      {/* Decorative pixel corner rivets */}
      <span aria-hidden="true" className="absolute top-2 left-2 w-1.5 h-1.5 bg-indigo-400/70" />
      <span aria-hidden="true" className="absolute top-2 right-2 w-1.5 h-1.5 bg-indigo-400/70" />
      <span aria-hidden="true" className="absolute bottom-2 left-2 w-1.5 h-1.5 bg-indigo-400/70" />
      <span aria-hidden="true" className="absolute bottom-2 right-2 w-1.5 h-1.5 bg-indigo-400/70" />

      {/* Header bar */}
      <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <PixelTrophyMini className={compact ? "w-4 h-4 shrink-0" : "w-5 h-5 shrink-0"} />
          <div className="min-w-0">
            <h2
              className={`text-amber-300 pixel-text-shadow leading-none truncate ${
                compact ? "text-xs" : "text-sm sm:text-base"
              }`}
              style={{ fontFamily: "var(--font-pixel)" }}
            >
              TOP 3
            </h2>
            {questionNumber !== undefined && totalQuestions !== undefined && (
              <p className="text-[10px] font-mono text-indigo-300/90 mt-1 leading-none">
                {lang === "nl"
                  ? `Na vraag ${questionNumber}/${totalQuestions}`
                  : `After Q${questionNumber}/${totalQuestions}`}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isAnimating ? (
            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border-2 border-slate-700 text-slate-200 text-[9px] uppercase tracking-wider whitespace-nowrap cursor-pointer transition-colors"
              style={{ fontFamily: "var(--font-pixel)" }}
            >
              <FastForward className="w-3 h-3" />
              {lang === "nl" ? "Skip" : "Skip"}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-950 hover:bg-indigo-900 border-2 border-indigo-500/70 text-indigo-200 text-[9px] uppercase tracking-wider whitespace-nowrap cursor-pointer transition-colors"
              style={{ fontFamily: "var(--font-pixel)" }}
              title={lang === "nl" ? "Speel animatie opnieuw af" : "Replay animation"}
            >
              <RotateCcw className="w-3 h-3" />
              {lang === "nl" ? "Opnieuw" : "Replay"}
            </button>
          )}
        </div>
      </div>

      {/* Intro loading bar */}
      {stage === "intro" && (
        <div
          className={`relative z-10 flex flex-col items-center justify-center ${
            compact ? "min-h-[13.5rem]" : "min-h-[16rem] sm:min-h-[18.5rem]"
          }`}
        >
          <p
            className="text-cyan-300 text-xs sm:text-sm pixel-text-shadow animate-pixel-blink mb-4"
            style={{ fontFamily: "var(--font-pixel)" }}
          >
            {lang === "nl" ? "RANKING..." : "RANKING..."}
          </p>
          <div className="w-44 sm:w-56 h-3.5 bg-slate-950 border-2 border-indigo-400 p-0.5">
            <div className="w-full h-full bg-gradient-to-r from-cyan-400 via-indigo-400 to-amber-300 animate-pixel-bar-fill" />
          </div>
        </div>
      )}

      {/* Podium Stage: 2nd (left) | 1st (center) | 3rd (right) */}
      {stage !== "intro" && (
        <div
          className={`relative z-10 flex items-end justify-center gap-2 sm:gap-3 pt-3 ${
            compact ? "min-h-[13.5rem]" : "min-h-[16rem] sm:min-h-[18.5rem]"
          }`}
        >
          {renderSlot(second, 2, showRank2)}
          {renderSlot(first, 1, showRank1)}
          {renderSlot(third, 3, showRank3)}
        </div>
      )}

      {/* Crisp pixel floor line */}
      <div
        aria-hidden="true"
        className="relative z-10 h-2 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6 mt-1 bg-gradient-to-r from-indigo-950 via-indigo-600/80 to-indigo-950 border-t-2 border-slate-950"
      />
    </section>
  );
}
