import { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import confetti from "../lib/pixelConfetti";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  Crown,
  Diamond,
  Gamepad2,
  Loader2,
  LogOut,
  Sparkles,
  Square,
  Triangle,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { sfx } from "../soundManager";

interface IntroPresentationProps {
  lang: "nl" | "en";
  onFinish?: () => void;
  loop?: boolean;
  isLobbyWaiting?: boolean;
  isConnecting?: boolean;
  playerName?: string;
  playerAvatarUrl?: string;
  isVerified?: boolean;
  pinCode?: string;
  quizTitle?: string;
  onExit?: () => void;
}

const SLIDE_DURATIONS_MS = [2400, 3200, 2600, 2700];

export default function IntroPresentation({
  lang,
  onFinish,
  loop = false,
  isLobbyWaiting = false,
  isConnecting = false,
  playerName,
  playerAvatarUrl,
  isVerified = false,
  pinCode,
  quizTitle,
  onExit,
}: IntroPresentationProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [answerPicked, setAnswerPicked] = useState(false);
  const [playerCount, setPlayerCount] = useState(4);
  const confettiFiredRef = useRef(false);

  const totalSlides = 4;

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  const goToSlide = useCallback(
    (nextIdx: number) => {
      if (nextIdx >= totalSlides) {
        if (loop) {
          setDirection(1);
          setSlideIndex(0);
        } else {
          onFinish?.();
        }
        return;
      }
      if (nextIdx < 0) {
        if (loop) {
          setDirection(-1);
          setSlideIndex(totalSlides - 1);
        }
        return;
      }
      setDirection(nextIdx >= slideIndex ? 1 : -1);
      setSlideIndex(nextIdx);
    },
    [slideIndex, onFinish, loop]
  );

  // Auto-advance presentation timer
  useEffect(() => {
    if (prefersReducedMotion && !loop) {
      const quickTimer = setTimeout(() => onFinish?.(), 1000);
      return () => clearTimeout(quickTimer);
    }

    const duration = prefersReducedMotion ? 4500 : SLIDE_DURATIONS_MS[slideIndex] ?? 2600;
    const timer = setTimeout(() => {
      if (slideIndex < totalSlides - 1) {
        setDirection(1);
        setSlideIndex((prev) => prev + 1);
      } else if (loop) {
        setDirection(1);
        setSlideIndex(0);
      } else {
        onFinish?.();
      }
    }, duration);

    return () => clearTimeout(timer);
  }, [slideIndex, onFinish, loop, prefersReducedMotion]);

  // Slide-specific internal choreography (Slide 2 answer pick, Slide 3 lobby counter, Slide 4 confetti)
  useEffect(() => {
    setAnswerPicked(false);
    if (slideIndex !== 3) {
      confettiFiredRef.current = false;
    }

    if (slideIndex === 1) {
      const pickTimer = setTimeout(() => {
        setAnswerPicked(true);
      }, 1400);
      return () => clearTimeout(pickTimer);
    }

    if (slideIndex === 2) {
      setPlayerCount(4);
      const t1 = setTimeout(() => setPlayerCount(9), 420);
      const t2 = setTimeout(() => setPlayerCount(16), 840);
      const t3 = setTimeout(() => setPlayerCount(24), 1260);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
      };
    }

    if (slideIndex === 3 && !prefersReducedMotion && !confettiFiredRef.current) {
      confettiFiredRef.current = true;
      const boomTimer = setTimeout(() => {
        try {
          confetti({
            particleCount: 50,
            spread: 72,
            origin: { y: 0.62 },
            zIndex: 140,
            colors: ["#4f46e5", "#7c3aed", "#0ea5e9", "#f59e0b", "#10b981"],
          });
        } catch {
          // ignore confetti errors in headless browsers
        }
      }, 520);
      return () => clearTimeout(boomTimer);
    }
  }, [slideIndex, prefersReducedMotion]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLobbyWaiting) {
        onFinish?.();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goToSlide(slideIndex + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToSlide(slideIndex - 1);
      } else if (e.key === " " && !isLobbyWaiting) {
        e.preventDefault();
        goToSlide(slideIndex + 1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [slideIndex, goToSlide, onFinish, isLobbyWaiting]);

  const slideVariants = {
    enter: (dir: 1 | -1) => ({
      opacity: 0,
      x: dir > 0 ? 80 : -80,
      scale: 0.96,
    }),
    center: {
      opacity: 1,
      x: 0,
      scale: 1,
    },
    exit: (dir: 1 | -1) => ({
      opacity: 0,
      x: dir > 0 ? -80 : 80,
      scale: 0.96,
    }),
  };

  const brandLetters = "Kahoti-Rep".split("");

  const sampleAnswers =
    lang === "nl"
      ? [
          { label: "Venus", Icon: Triangle, bg: "from-rose-500 to-pink-600", correct: false },
          { label: "Mars", Icon: Diamond, bg: "from-indigo-600 to-blue-600", correct: true },
          { label: "Jupiter", Icon: Circle, bg: "from-amber-500 to-orange-500", correct: false },
          { label: "Saturnus", Icon: Square, bg: "from-emerald-500 to-teal-600", correct: false },
        ]
      : [
          { label: "Venus", Icon: Triangle, bg: "from-rose-500 to-pink-600", correct: false },
          { label: "Mars", Icon: Diamond, bg: "from-indigo-600 to-blue-600", correct: true },
          { label: "Jupiter", Icon: Circle, bg: "from-amber-500 to-orange-500", correct: false },
          { label: "Saturn", Icon: Square, bg: "from-emerald-500 to-teal-600", correct: false },
        ];

  const baseLobbyPlayers = [
    { name: "Emma", tag: "E", color: "bg-indigo-600", delay: 0.08, avatar: undefined as string | undefined, isSelf: false },
    { name: "Liam", tag: "L", color: "bg-sky-500", delay: 0.16, avatar: undefined as string | undefined, isSelf: false },
    { name: "Sofie", tag: "S", color: "bg-violet-600", delay: 0.24, avatar: undefined as string | undefined, isSelf: false },
    { name: "Noah", tag: "N", color: "bg-amber-500", delay: 0.32, avatar: undefined as string | undefined, isSelf: false },
    { name: "Mila", tag: "M", color: "bg-emerald-500", delay: 0.4, avatar: undefined as string | undefined, isSelf: false },
    { name: "Daan", tag: "D", color: "bg-rose-500", delay: 0.48, avatar: undefined as string | undefined, isSelf: false },
  ];

  const lobbyPlayers = playerName
    ? [
        {
          name: playerName,
          tag: playerName.charAt(0).toUpperCase(),
          color: "bg-indigo-600",
          delay: 0.05,
          avatar: playerAvatarUrl,
          isSelf: true,
        },
        ...baseLobbyPlayers.slice(0, 5),
      ]
    : baseLobbyPlayers;

  const currentSlideDurationSec =
    (prefersReducedMotion ? 4500 : SLIDE_DURATIONS_MS[slideIndex] ?? 2600) / 1000;

  return (
    <motion.div
      initial={{ opacity: isLobbyWaiting ? 0 : 1, y: 0 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: "-100%" }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[120] bg-gradient-to-br from-white via-slate-50 to-indigo-50/90 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/80 flex flex-col justify-between p-4 sm:p-7 md:p-9 select-none overflow-hidden"
    >
      {/* Lightweight GPU-Friendly Ambient Background Geometry & Quiz Shapes */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div
          className="animate-cinema-rays absolute -inset-[25vmax] opacity-[0.07] dark:opacity-[0.12]"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg 20deg, rgba(99,102,241,0.5) 20deg 34deg, transparent 34deg 95deg, rgba(14,165,233,0.45) 95deg 110deg, transparent 110deg 185deg, rgba(139,92,246,0.45) 185deg 200deg, transparent 200deg 275deg, rgba(16,185,129,0.4) 275deg 290deg, transparent 290deg 360deg)",
          }}
        />
        <div className="hero-glow-indigo animate-float-slow absolute -top-24 left-[12%] w-[36rem] h-[36rem] rounded-full" />
        <div
          className="hero-glow-sky animate-float-drift absolute -bottom-24 right-[12%] w-[36rem] h-[36rem] rounded-full"
          style={{ animationDelay: "1.6s" }}
        />
        <div className="animate-orbit-slow absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[34rem] h-[34rem] sm:w-[44rem] sm:h-[44rem] rounded-full border border-dashed border-indigo-400/15 dark:border-indigo-400/15" />
        <div className="animate-float-slow absolute top-[14%] left-[8%] text-indigo-500/18 dark:text-indigo-400/22">
          <Triangle className="w-16 h-16 sm:w-20 sm:h-20 fill-current" />
        </div>
        <div
          className="animate-float-drift absolute bottom-[16%] left-[12%] text-sky-500/18 dark:text-sky-400/22"
          style={{ animationDelay: "1.4s" }}
        >
          <Circle className="w-14 h-14 sm:w-16 sm:h-16 fill-current" />
        </div>
        <div
          className="animate-float-slow absolute top-[18%] right-[9%] text-violet-500/18 dark:text-violet-400/22"
          style={{ animationDelay: "0.7s" }}
        >
          <Diamond className="w-16 h-16 sm:w-20 sm:h-20 fill-current" />
        </div>
        <div
          className="animate-float-drift absolute bottom-[16%] right-[12%] text-amber-500/18 dark:text-amber-400/18"
          style={{ animationDelay: "2.1s" }}
        >
          <Square className="w-14 h-14 sm:w-16 sm:h-16 fill-current" />
        </div>
        <div
          className="animate-float-slow absolute top-[46%] left-[4%] text-emerald-500/20 dark:text-emerald-400/20"
          style={{ animationDelay: "0.9s" }}
        >
          <Sparkles className="w-7 h-7 sm:w-8 sm:h-8" />
        </div>
        <div
          className="animate-float-drift absolute top-[44%] right-[5%] text-rose-500/20 dark:text-rose-400/20"
          style={{ animationDelay: "1.8s" }}
        >
          <Zap className="w-7 h-7 sm:w-8 sm:h-8 fill-current" />
        </div>
      </div>

      {/* Top Presentation Header */}
      <div className="relative z-10 w-full max-w-6xl mx-auto flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-indigo-500 flex items-center justify-center text-white shadow-sm shrink-0">
            <Gamepad2 className="w-4 h-4" />
          </div>
          <span className="font-display font-extrabold text-lg tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            Kahoti-Rep
          </span>
          {isLobbyWaiting && quizTitle && (
            <span className="hidden md:inline-flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 truncate max-w-[260px]">
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
              <span className="truncate font-medium">{quizTitle}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {isLobbyWaiting ? (
            <>
              {playerName && (
                <div className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 shadow-xs">
                  {playerAvatarUrl ? (
                    <img
                      src={playerAvatarUrl}
                      alt={playerName}
                      className="w-6 h-6 rounded-full object-cover bg-slate-100 dark:bg-slate-800 shrink-0"
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                      {playerName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 max-w-[110px] truncate">
                    {playerName}
                  </span>
                  {isVerified && (
                    <span
                      className="inline-flex items-center justify-center bg-blue-500 text-white rounded-full w-3.5 h-3.5 text-[8px] font-black shrink-0"
                      title={lang === "nl" ? "Geverifieerde speler" : "Verified player"}
                    >
                      ✓
                    </span>
                  )}
                </div>
              )}

              {pinCode && (
                <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50/90 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 font-mono tabular-nums text-xs font-bold">
                  <span className="text-[10px] font-sans uppercase tracking-wider text-indigo-500 dark:text-indigo-400">
                    PIN
                  </span>
                  <span>{pinCode}</span>
                </div>
              )}

              {onExit && (
                <button
                  type="button"
                  onClick={onExit}
                  className="px-3.5 py-2 min-h-[38px] rounded-full bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-700 hover:text-rose-600 dark:hover:text-rose-400 text-slate-600 dark:text-slate-300 text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {lang === "nl" ? "Lobby verlaten" : "Leave lobby"}
                  </span>
                </button>
              )}
            </>
          ) : (
            <>
              <span className="hidden sm:inline font-mono tabular-nums text-xs font-semibold text-slate-400 dark:text-slate-500 mr-1">
                0{slideIndex + 1} / 0{totalSlides}
              </span>
              <button
                type="button"
                onClick={() => {
                  sfx.playSelectAnswer();
                  onFinish?.();
                }}
                className="px-4 py-2 min-h-[40px] rounded-full bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <span>{lang === "nl" ? "Overslaan" : "Skip"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Presentation Stage */}
      <div className="relative z-10 w-full max-w-5xl mx-auto flex-1 flex items-center justify-center py-3 sm:py-4">
        <AnimatePresence mode="wait" custom={direction}>
          {/* SLIDE 1: Kinetic Brand Keynote Reveal */}
          {slideIndex === 0 && (
            <motion.div
              key="slide-0"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="w-full flex flex-col items-center text-center px-2"
            >
              <div className="relative mb-7 flex items-center justify-center">
                <span
                  aria-hidden="true"
                  className="animate-error-radar absolute -inset-3 rounded-[2rem] border-2 border-indigo-500/40 dark:border-indigo-400/40 pointer-events-none"
                />
                <span
                  aria-hidden="true"
                  className="animate-orbit-slow absolute -inset-6 rounded-full border border-dashed border-violet-500/30 dark:border-violet-400/30 pointer-events-none"
                />
                <motion.div
                  initial={{ scale: 0.7, opacity: 0.65 }}
                  animate={{ scale: 1.65, opacity: 0 }}
                  transition={{ duration: 1.1, ease: "easeOut" }}
                  className="absolute inset-0 rounded-3xl border-2 border-indigo-500/45 dark:border-indigo-400/45 pointer-events-none"
                />
                <motion.div
                  initial={{ scale: 0.55, rotate: -14, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 280, damping: 18 }}
                  className="animate-error-float w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-sky-500 flex items-center justify-center text-white shadow-xl shadow-indigo-500/30 relative z-10"
                >
                  <Gamepad2 className="w-10 h-10 sm:w-12 sm:h-12" />
                </motion.div>
              </div>

              <div className="flex items-center justify-center flex-wrap mb-3" aria-label="Kahoti-Rep">
                {brandLetters.map((char, idx) => (
                  <motion.span
                    key={idx}
                    initial={{ opacity: 0, y: 28, scale: 0.85 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: 0.38,
                      delay: 0.14 + idx * 0.035,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`font-display font-extrabold text-5xl sm:text-7xl md:text-[5.25rem] tracking-tight leading-none ${
                      char === "-"
                        ? "text-indigo-500 mx-0.5"
                        : idx >= 7
                        ? "text-indigo-600 dark:text-indigo-400"
                        : "text-slate-900 dark:text-white"
                    }`}
                  >
                    {char}
                  </motion.span>
                ))}
              </div>

              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.55, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: "center" }}
                className="h-1 w-32 sm:w-44 rounded-full bg-gradient-to-r from-indigo-600 via-violet-500 to-sky-500 mb-6"
              />

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.58, ease: [0.16, 1, 0.3, 1] }}
                className="text-lg sm:text-2xl text-slate-600 dark:text-slate-300 font-medium max-w-2xl leading-relaxed"
              >
                {isLobbyWaiting
                  ? lang === "nl"
                    ? "Je bent binnen! Maak je klaar voor de quiz..."
                    : "You're in! Get ready for the quiz..."
                  : lang === "nl"
                  ? "Realtime Quiz Builder & Live Spelplatform"
                  : "Realtime Quiz Builder & Live Game Hub"}
              </motion.p>
            </motion.div>
          )}

          {/* SLIDE 2: Animated Live Question Presentation Slide */}
          {slideIndex === 1 && (
            <motion.div
              key="slide-1"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-3xl flex flex-col items-center"
            >
              <motion.p
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="text-xs sm:text-sm font-semibold text-indigo-600 dark:text-indigo-400 mb-3"
              >
                {lang === "nl" ? "Live Vraag & Antwoord" : "Live Question & Answer"}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 26, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl shadow-indigo-500/10 p-5 sm:p-8"
              >
                <div className="flex items-center justify-between gap-4 mb-5">
                  <span className="font-mono tabular-nums text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lang === "nl" ? "Voorbeeldvraag 1" : "Sample question 1"}
                  </span>

                  <div className="flex items-center gap-2 text-xs font-mono tabular-nums font-bold text-indigo-600 dark:text-indigo-400">
                    <Zap className="w-3.5 h-3.5" />
                    <span>{answerPicked ? "+980 pts" : "00:14"}</span>
                  </div>
                </div>

                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-6">
                  <motion.div
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0.35 }}
                    transition={{ duration: 2.4, ease: "linear" }}
                    style={{ transformOrigin: "left" }}
                    className="h-full w-full bg-gradient-to-r from-indigo-600 to-sky-500"
                  />
                </div>

                <h2 className="font-display font-bold text-xl sm:text-3xl text-slate-900 dark:text-white text-center mb-6 leading-snug [text-wrap:balance]">
                  {lang === "nl"
                    ? "Welke planeet staat bekend als de Rode Planeet?"
                    : "Which planet is known as the Red Planet?"}
                </h2>

                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  {sampleAnswers.map((ans, idx) => {
                    const Icon = ans.Icon;
                    const isHighlighted = answerPicked && ans.correct;
                    const isDimmed = answerPicked && !ans.correct;

                    return (
                      <motion.div
                        key={ans.label}
                        initial={{ opacity: 0, y: 20, scale: 0.92 }}
                        animate={{
                          opacity: isDimmed ? 0.45 : 1,
                          y: 0,
                          scale: isHighlighted ? 1.03 : 1,
                        }}
                        transition={{
                          duration: 0.32,
                          delay: answerPicked ? 0 : 0.12 + idx * 0.09,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className={`relative rounded-2xl p-4 sm:p-5 bg-gradient-to-r ${
                          isHighlighted
                            ? "from-emerald-500 to-teal-600 ring-4 ring-emerald-400/40"
                            : ans.bg
                        } text-white flex items-center justify-between gap-3 shadow-md transition-all`}
                      >
                        <div className="flex items-center gap-3 min-w-0 relative z-10">
                          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4 fill-current" />
                          </div>
                          <span className="font-display font-bold text-base sm:text-lg truncate">
                            {ans.label}
                          </span>
                        </div>

                        {isHighlighted && (
                          <>
                            <motion.div
                              initial={{ x: "-120%", opacity: 0 }}
                              animate={{ x: "220%", opacity: [0, 0.45, 0] }}
                              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                              className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/70 to-transparent skew-x-[-18deg] pointer-events-none"
                            />
                            <motion.span
                              initial={{ opacity: 0, y: 8, scale: 0.7 }}
                              animate={{ opacity: [0, 1, 1, 0], y: -26, scale: 1 }}
                              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                              className="absolute -top-2 right-3 font-mono tabular-nums text-xs font-extrabold px-2 py-0.5 rounded-full bg-emerald-600 text-white shadow-md pointer-events-none"
                            >
                              +980
                            </motion.span>
                            <motion.div
                              initial={{ scale: 0, rotate: -20 }}
                              animate={{ scale: 1, rotate: 0 }}
                              transition={{ type: "spring", stiffness: 360, damping: 18 }}
                              className="w-7 h-7 rounded-full bg-white text-emerald-600 flex items-center justify-center shrink-0 shadow-sm relative z-10"
                            >
                              <Check className="w-4 h-4 stroke-[3]" />
                            </motion.div>
                          </>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>
          )}

          {/* SLIDE 3: Multiplayer Lobby Wave */}
          {slideIndex === 2 && (
            <motion.div
              key="slide-2"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-3xl flex flex-col items-center text-center"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35 }}
                className="inline-flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold text-xs sm:text-sm mb-3"
              >
                <Users className="w-4 h-4" />
                <span>
                  {lang === "nl" ? "Direct samen in de lobby" : "Everyone in one live lobby"}
                </span>
              </motion.div>

              <h2 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-slate-900 dark:text-white mb-3 [text-wrap:balance]">
                {isLobbyWaiting
                  ? lang === "nl"
                    ? "Je staat op het grote scherm!"
                    : "You're on the big screen!"
                  : lang === "nl"
                  ? "Geen accounts. Meteen meedoen."
                  : "No sign-ups. Instant join."}
              </h2>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 font-medium mb-7 max-w-xl">
                {lang === "nl"
                  ? "Hoe sneller je goed antwoordt, hoe hoger je score en streakbonus."
                  : "The faster you answer correctly, the bigger your score and streak bonus."}
              </p>

              <div className="w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl shadow-indigo-500/10 p-5 sm:p-7">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                  <span className="font-display font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                    {lang === "nl" ? "Spelers klaar om te starten" : "Players ready to start"}
                  </span>
                  <motion.span
                    key={playerCount}
                    initial={{ scale: 1.2, opacity: 0.6 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="font-mono tabular-nums font-bold text-sm sm:text-base text-indigo-600 dark:text-indigo-400"
                  >
                    {playerCount} {lang === "nl" ? "verbonden" : "connected"}
                  </motion.span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {lobbyPlayers.map((player) => (
                    <motion.div
                      key={player.name + (player.isSelf ? "-self" : "")}
                      initial={{ opacity: 0, y: 18, scale: 0.88 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 300,
                        damping: 20,
                        delay: player.delay,
                      }}
                      className={`flex items-center gap-3 p-3 rounded-2xl border ${
                        player.isSelf
                          ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 ring-2 ring-indigo-500/20"
                          : "bg-slate-50 dark:bg-slate-800/70 border-slate-200/80 dark:border-slate-700/60"
                      }`}
                    >
                      {player.avatar ? (
                        <img
                          src={player.avatar}
                          alt={player.name}
                          className="w-10 h-10 rounded-xl object-cover bg-white dark:bg-slate-900 shrink-0 shadow-xs"
                        />
                      ) : (
                        <div
                          className={`w-10 h-10 rounded-xl ${player.color} text-white font-display font-bold flex items-center justify-center shrink-0 shadow-xs`}
                        >
                          {player.tag}
                        </div>
                      )}
                      <div className="min-w-0 text-left">
                        <span className="font-display font-semibold text-sm sm:text-base text-slate-900 dark:text-white truncate block">
                          {player.name}
                        </span>
                        {player.isSelf && (
                          <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                            {lang === "nl" ? "Jij" : "You"}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* SLIDE 4: Championship Podium Finale */}
          {slideIndex === 3 && (
            <motion.div
              key="slide-3"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-2xl flex flex-col items-center text-center"
            >
              <div className="flex items-end justify-center gap-3 sm:gap-5 h-44 sm:h-52 w-full max-w-md mb-8 px-4">
                {/* 2nd Place */}
                <motion.div
                  initial={{ scaleY: 0, opacity: 0 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  style={{ transformOrigin: "bottom" }}
                  className="flex-1 h-28 sm:h-32 rounded-t-2xl bg-gradient-to-t from-slate-200 to-slate-100 dark:from-slate-800 dark:to-slate-700 border border-slate-300 dark:border-slate-600 flex flex-col items-center justify-start pt-4 shadow-md"
                >
                  <span className="font-display font-extrabold text-2xl text-slate-700 dark:text-slate-200">
                    2
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">
                    Liam
                  </span>
                </motion.div>

                {/* 1st Place with Radiant Glow */}
                <motion.div
                  initial={{ scaleY: 0, opacity: 0 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{ duration: 0.58, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  style={{ transformOrigin: "bottom" }}
                  className="flex-1 h-40 sm:h-48 rounded-t-2xl bg-gradient-to-t from-indigo-600 via-violet-600 to-indigo-500 text-white flex flex-col items-center justify-start pt-5 shadow-2xl shadow-indigo-500/35 relative"
                >
                  <div
                    className="absolute -top-8 -inset-x-6 h-20 rounded-full pointer-events-none"
                    style={{
                      background:
                        "radial-gradient(circle, rgba(252, 211, 77, 0.32) 0%, rgba(252, 211, 77, 0) 70%)",
                    }}
                  />
                  {/* Floating sparkle dots above #1 */}
                  <span
                    aria-hidden="true"
                    className="animate-sparkle-lift absolute -top-3 left-3 w-2 h-2 rounded-full bg-amber-300 pointer-events-none"
                  />
                  <span
                    aria-hidden="true"
                    className="animate-sparkle-lift absolute -top-4 right-3 w-2 h-2 rounded-full bg-sky-300 pointer-events-none"
                    style={{ animationDelay: "0.6s" }}
                  />
                  <span
                    aria-hidden="true"
                    className="animate-sparkle-lift absolute -top-2 left-1/2 -ml-1 w-1.5 h-1.5 rounded-full bg-emerald-300 pointer-events-none"
                    style={{ animationDelay: "1.1s" }}
                  />
                  <motion.div
                    initial={{ scale: 0, y: -14, rotate: -12 }}
                    animate={{ scale: 1, y: 0, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 320, damping: 16, delay: 0.42 }}
                    className="animate-error-float mb-1.5 relative z-10"
                  >
                    <Crown className="w-7 h-7 text-amber-300 fill-amber-300" />
                  </motion.div>
                  <span className="font-display font-extrabold text-3xl relative z-10">1</span>
                  <span className="text-xs font-semibold text-indigo-100 mt-1 truncate max-w-[90%] px-1 relative z-10">
                    {playerName || "Emma"}
                  </span>
                </motion.div>

                {/* 3rd Place */}
                <motion.div
                  initial={{ scaleY: 0, opacity: 0 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{ duration: 0.45, delay: 0.34, ease: [0.16, 1, 0.3, 1] }}
                  style={{ transformOrigin: "bottom" }}
                  className="flex-1 h-22 sm:h-24 rounded-t-2xl bg-gradient-to-t from-amber-100 to-amber-50 dark:from-amber-950/70 dark:to-amber-900/50 border border-amber-200 dark:border-amber-800/60 flex flex-col items-center justify-start pt-3 shadow-sm"
                >
                  <span className="font-display font-extrabold text-xl text-amber-800 dark:text-amber-300">
                    3
                  </span>
                  <span className="text-xs font-semibold text-amber-700/80 dark:text-amber-400 mt-0.5">
                    Sofie
                  </span>
                </motion.div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.28 }}
                className="space-y-3"
              >
                <div className="inline-flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold text-sm">
                  <Trophy className="w-4 h-4" />
                  <span>
                    {lang === "nl" ? "Strijd om de eerste plaats" : "Compete for first place"}
                  </span>
                </div>
                <h2 className="font-display font-extrabold text-4xl sm:text-5xl tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
                  {isLobbyWaiting
                    ? lang === "nl"
                      ? "Bijna beginnen!"
                      : "Starting soon!"
                    : lang === "nl"
                    ? "Klaar om te spelen?"
                    : "Ready to play?"}
                </h2>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Presentation Controls & Segmented Slide Bar */}
      <div className="relative z-10 w-full max-w-xl mx-auto flex flex-col items-center gap-3.5">
        {isLobbyWaiting && (
          <div className="flex flex-col items-center gap-1.5 text-center">
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 shadow-xs">
              <div className="flex items-end gap-[2px] h-3.5 shrink-0" aria-hidden="true">
                <span className="animate-eq-bar w-[3px] h-full rounded-full bg-indigo-500" style={{ animationDelay: "0s" }} />
                <span className="animate-eq-bar w-[3px] h-full rounded-full bg-violet-500" style={{ animationDelay: "0.22s" }} />
                <span className="animate-eq-bar w-[3px] h-full rounded-full bg-sky-500" style={{ animationDelay: "0.44s" }} />
                <span className="animate-eq-bar w-[3px] h-full rounded-full bg-emerald-500" style={{ animationDelay: "0.14s" }} />
              </div>
              <Loader2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 animate-spin shrink-0" />
              <span>
                {isConnecting
                  ? lang === "nl"
                    ? "Deelnemen aan spel..."
                    : "Joining game..."
                  : lang === "nl"
                  ? "Wachten tot de host het spel start..."
                  : "Waiting for the host to start the game..."}
              </span>
            </div>
            {pinCode && (
              <span className="sm:hidden font-mono tabular-nums text-xs font-bold text-indigo-600 dark:text-indigo-400">
                {lang === "nl" ? "Spelcode" : "Game PIN"}: {pinCode}
              </span>
            )}
          </div>
        )}

        <div className="w-full grid grid-cols-4 gap-2">
          {Array.from({ length: totalSlides }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => goToSlide(idx)}
              aria-label={`Slide ${idx + 1}`}
              className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
            >
              {idx < slideIndex && (
                <div className="h-full w-full bg-indigo-600 dark:bg-indigo-400" />
              )}
              {idx === slideIndex && (
                <motion.div
                  key={`prog-${slideIndex}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: currentSlideDurationSec, ease: "linear" }}
                  style={{ transformOrigin: "left" }}
                  className="h-full w-full bg-indigo-600 dark:bg-indigo-400"
                />
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between w-full text-xs text-slate-500 dark:text-slate-400">
          <button
            type="button"
            disabled={!loop && slideIndex === 0}
            onClick={() => goToSlide(slideIndex - 1)}
            className="inline-flex items-center gap-1 font-semibold px-2.5 py-1.5 rounded-lg hover:text-slate-900 dark:hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{lang === "nl" ? "Vorige" : "Previous"}</span>
          </button>

          {isLobbyWaiting ? (
            <span className="font-mono tabular-nums text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              0{slideIndex + 1} / 0{totalSlides}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                sfx.playSelectAnswer();
                onFinish?.();
              }}
              className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{lang === "nl" ? "Direct naar start" : "Go to start"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => goToSlide(slideIndex + 1)}
            className="inline-flex items-center gap-1 font-semibold px-2.5 py-1.5 rounded-lg hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <span>
              {!loop && slideIndex === totalSlides - 1
                ? lang === "nl"
                  ? "Start"
                  : "Finish"
                : lang === "nl"
                ? "Volgende"
                : "Next"}
            </span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
