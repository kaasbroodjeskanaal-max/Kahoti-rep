import { useState, useEffect } from "react";
import { subscribeToThreatIntel } from "./supabase";
import QuizJoin from "./components/QuizJoin";
import QuizManager from "./components/QuizManager";
import GameHost from "./components/GameHost";
import GamePlayer from "./components/GamePlayer";
import IntroPresentation from "./components/IntroPresentation";
import KahotiV2Cinematic from "./components/KahotiV2Cinematic";
import KahotiLogo from "./components/KahotiLogo";
import ErrorScreen from "./components/ErrorScreen";
import SeniorTutorial from "./components/SeniorTutorial";
import LandingGuideSection from "./components/LandingGuideSection";
import RecapHistoryModal from "./components/RecapHistoryModal";
import DesktopControlModal from "./components/DesktopControlModal";
import { hydrateRecapsFromVault, listSavedRecaps } from "./recapStorage";
import {
  checkDesktopUpdate,
  extractPinFromDeepLink,
  isDesktop,
  listenDesktopEvent,
  sendNativeNotification,
  toggleDesktopFullscreen,
} from "./lib/desktopBridge";
import { Quiz } from "./types";
import {
  Award,
  Circle,
  Database,
  Diamond,
  Gamepad2,
  HelpCircle,
  History,
  Monitor,
  Moon,
  Play,
  ShieldAlert,
  Square,
  Sun,
  Triangle,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { translations } from "./translations";
import { sfx } from "./soundManager";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
import { ToastProvider, toast } from "./components/Toast";

const smoothEase = [0.16, 1, 0.3, 1] as const;

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </MotionConfig>
  );
}

function AppContent() {
  // Threat Intel & Anti-DDoS Circuit Breaker State
  const [threatState, setThreatState] = useState<any>(null);
  const [blockedCountdown, setBlockedCountdown] = useState(0);

  useEffect(() => {
    const unsubscribe = subscribeToThreatIntel((stats) => {
      setThreatState(stats);
      if (stats.isBlocked) {
        const remaining = Math.ceil((stats.blockedUntil - Date.now()) / 1000);
        setBlockedCountdown(remaining > 0 ? remaining : 0);
      } else {
        setBlockedCountdown(0);
      }
    });
    return unsubscribe;
  }, []);

  // Decrement seconds on countdown thread
  useEffect(() => {
    if (blockedCountdown <= 0) return;
    const timer = setInterval(() => {
      setBlockedCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [blockedCountdown]);

  // Language state (nl or en)
  const [lang, setLang] = useState<"nl" | "en">(() => {
    return (localStorage.getItem("kahoti_rep_lang") as "nl" | "en") || "nl";
  });

  const t = translations[lang];

  const [mode, setMode] = useState<null | "join" | "manage" | "playing" | "hosting">(null);

  // Active Session Details
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [activeSessionId, setActiveSessionId] = useState("");
  const [playerNickname, setPlayerNickname] = useState("");

  // Light-first theme state (defaults to light unless saved as dark)
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem("quiz_dark_mode") === "true";
  });

  // Sound Effects State
  const [sfxEnabled, setSfxEnabled] = useState(() => {
    return sfx.isEnabled();
  });

  const [activeModal, setActiveModal] = useState<"rules" | "privacy" | "terms" | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showRecapHistory, setShowRecapHistory] = useState(false);
  const [showDesktopModal, setShowDesktopModal] = useState(false);
  const [desktopMode] = useState<boolean>(() => isDesktop());
  const [savedRecapCount, setSavedRecapCount] = useState<number>(() => listSavedRecaps().length);

  // URL PIN / Code detection for direct quick join links
  const [initialPin, setInitialPin] = useState<string>("");

  // Preview presentation animation state
  const [showIntro, setShowIntro] = useState<boolean>(false);

  // One-time visual Kahoti melt -> freeze -> V2 cinematic (skipped on direct ?pin= links)
  const [showV2Intro, setShowV2Intro] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      const params = new URLSearchParams(window.location.search);
      const pinParam = params.get("pin") || params.get("code") || params.get("game");
      if (pinParam && /^\d{1,8}$/.test(pinParam)) return false;
      return localStorage.getItem("kahoti_v2_intro_seen") !== "true";
    } catch {
      return false;
    }
  });

  const handleFinishV2Intro = () => {
    try {
      localStorage.setItem("kahoti_v2_intro_seen", "true");
    } catch {
      // ignore storage errors
    }
    setShowV2Intro(false);
  };

  // Offline connection detection
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );

  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => setIsOffline(false);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  // Desktop-only (Tauri v2): hydrate offline recap vault, deep-links, tray actions & update check
  useEffect(() => {
    if (!desktopMode) return;

    void hydrateRecapsFromVault().then((restored) => {
      if (restored > 0) {
        setSavedRecapCount(listSavedRecaps().length);
      }
    });

    void checkDesktopUpdate().then((res) => {
      if (res.available && res.version) {
        void sendNativeNotification(
          "Kahoti Desktop update",
          lang === "nl"
            ? `Versie v${res.version} is beschikbaar op GitHub!`
            : `Version v${res.version} is available on GitHub!`
        );
      }
    });

    let unlistenDeepLink = () => {};
    let unlistenTray = () => {};

    void listenDesktopEvent<string>("desktop-deep-link", (rawUrl) => {
      const pin = extractPinFromDeepLink(String(rawUrl || ""));
      if (pin) {
        setShowV2Intro(false);
        setInitialPin(pin);
        setMode("join");
      }
    }).then((fn) => {
      unlistenDeepLink = fn;
    });

    void listenDesktopEvent<string>("desktop-tray-action", (action) => {
      if (action === "join") {
        setShowV2Intro(false);
        setMode("join");
      } else if (action === "manage") {
        setShowV2Intro(false);
        setMode("manage");
      } else if (action === "tutorial") {
        setShowTutorial(true);
      } else if (action === "settings") {
        setShowDesktopModal(true);
      } else if (action === "mute") {
        const next = !sfx.isEnabled();
        sfx.setEnabled(next);
        setSfxEnabled(next);
      }
    }).then((fn) => {
      unlistenTray = fn;
    });

    return () => {
      unlistenDeepLink();
      unlistenTray();
    };
  }, [desktopMode, lang]);

  // Global keyboard shortcuts (F11 fullscreen, M mute toggle when not typing)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F11") {
        e.preventDefault();
        void toggleDesktopFullscreen();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      const isTyping = tag === "input" || tag === "textarea" || (e.target as HTMLElement | null)?.isContentEditable;
      if (!isTyping && (e.key === "m" || e.key === "M") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const next = !sfx.isEnabled();
        sfx.setEnabled(next);
        setSfxEnabled(next);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const pinParam = params.get("pin") || params.get("code") || params.get("game");
      if (pinParam && /^\d{1,8}$/.test(pinParam)) {
        setInitialPin(pinParam.length <= 6 ? pinParam.padStart(6, "0") : pinParam);
        setMode("join");
      }
    } catch (e) {
      console.warn("Failed to parse URL pin parameter", e);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("quiz_dark_mode", String(isDark));
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  // Offline Screen
  if (isOffline) {
    return (
      <ErrorScreen
        variant="offline"
        lang={lang}
        onPrimary={() => setIsOffline(!navigator.onLine)}
        onSecondary={() => {
          setIsOffline(false);
          setMode(null);
        }}
      />
    );
  }

  // Threat / Rate-limit Blocked Screen
  if (threatState?.isBlocked && blockedCountdown > 0) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 text-center select-none relative z-[99999] transition-colors">
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.35, ease: smoothEase }}
          className="w-20 h-20 rounded-2xl bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 flex items-center justify-center mb-6 shadow-sm"
        >
          <ShieldAlert className="w-10 h-10 text-red-600 dark:text-red-400" />
        </motion.div>

        <div className="max-w-md space-y-4">
          <span className="text-red-600 dark:text-red-400 font-mono text-xs font-semibold block">
            {t.shieldActive}
          </span>
          <h1 className="text-3xl font-bold font-display text-slate-900 dark:text-white tracking-tight">
            {t.rateLimitExceeded}
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed font-sans">
            {threatState.blockedReason
              ? lang === "nl"
                ? threatState.blockedReason
                : "Anti-DDoS alert: Access is temporarily locked to protect server telemetry."
              : t.blockedReason}
          </p>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-2xl flex flex-col items-center justify-center gap-1.5 mt-6 shadow-sm">
            <motion.span
              key={blockedCountdown}
              initial={{ scale: 1.12, opacity: 0.7 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="text-5xl font-bold font-mono tabular-nums tracking-tight text-red-600 dark:text-red-400"
            >
              {blockedCountdown}s
            </motion.span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {t.cooldownPeriod}
            </span>
          </div>

          <p className="text-slate-400 dark:text-slate-600 text-xs pt-2">
            {t.securityTitle}
          </p>
        </div>
      </div>
    );
  }

  // Render Screens based on active Mode with crisp transitions
  if (mode === "join") {
    return (
      <div
        key="mode-join"
        className="min-h-screen min-h-[100dvh] bg-gradient-to-br from-indigo-50/70 via-white to-sky-50/70 dark:from-slate-950 dark:via-slate-950 dark:to-indigo-950/50"
      >
        <QuizJoin
          lang={lang}
          initialCode={initialPin}
          onJoined={(sessionId, nick) => {
            setActiveSessionId(sessionId);
            setPlayerNickname(nick);
            setMode("playing");
          }}
          onBack={() => {
            setInitialPin("");
            setMode(null);
          }}
        />
      </div>
    );
  }

  if (mode === "playing") {
    return (
      <div key="mode-playing" className="min-h-screen min-h-[100dvh]">
        <GamePlayer
          lang={lang}
          sessionId={activeSessionId}
          nickname={playerNickname}
          onJoinAnother={() => {
            setActiveSessionId("");
            setPlayerNickname("");
            setInitialPin("");
            setMode("join");
          }}
          onExit={() => {
            setMode(null);
            setActiveSessionId("");
            setPlayerNickname("");
          }}
        />
      </div>
    );
  }

  if (mode === "manage") {
    return (
      <div key="mode-manage" className="min-h-screen min-h-[100dvh]">
        <QuizManager
          lang={lang}
          onHostGame={(quiz) => {
            if (quiz.id === "general_trivia_2026") {
              toast.info(
                lang === "nl"
                  ? "De standaard voorbeeldquiz kan niet worden gehost."
                  : "The default sample quiz cannot be hosted."
              );
              return;
            }
            const lastExit = localStorage.getItem("last_session_exit_timestamp");
            const lastStart = localStorage.getItem("last_session_start_timestamp");
            const now = Date.now();
            if (lastExit && now - Number(lastExit) < 10000) {
              const secondsLeft = Math.ceil((10000 - (now - Number(lastExit))) / 1000);
              toast.warning(t.waitExit.replace("{seconds}", String(secondsLeft)));
              return;
            }
            if (lastStart && now - Number(lastStart) < 15000) {
              const secondsLeft = Math.ceil((15000 - (now - Number(lastStart))) / 1000);
              toast.warning(t.waitStart.replace("{seconds}", String(secondsLeft)));
              return;
            }
            localStorage.setItem("last_session_start_timestamp", String(now));
            setActiveQuiz(quiz);
            setMode("hosting");
          }}
          onBack={() => setMode(null)}
        />
      </div>
    );
  }

  if (mode === "hosting" && activeQuiz) {
    return (
      <div key="mode-hosting" className="min-h-screen min-h-[100dvh]">
        <GameHost
          lang={lang}
          quiz={activeQuiz}
          onExit={() => {
            localStorage.setItem("last_session_exit_timestamp", String(Date.now()));
            setMode("manage");
            setActiveQuiz(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen min-h-[100dvh] bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col font-sans selection:bg-indigo-600 selection:text-white relative overflow-x-clip">
      {/* Visual Kahoti Melt -> Freeze -> V2 Reveal Cinematic */}
      {showV2Intro && (
        <KahotiV2Cinematic lang={lang} onFinish={handleFinishV2Intro} />
      )}

      {/* Preview Kahoti-Rep Presentation Slide Animation */}
      <AnimatePresence>
        {showIntro && (
          <IntroPresentation lang={lang} onFinish={() => setShowIntro(false)} />
        )}
      </AnimatePresence>

      {/* Step-by-step visual tutorial */}
      {showTutorial && (
        <SeniorTutorial
          lang={lang}
          onClose={() => setShowTutorial(false)}
          onStartJoin={() => {
            sfx.playSelectAnswer();
            setMode("join");
          }}
        />
      )}

      {showRecapHistory && (
        <RecapHistoryModal
          lang={lang}
          onClose={() => {
            setShowRecapHistory(false);
            setSavedRecapCount(listSavedRecaps().length);
          }}
          onChanged={() => setSavedRecapCount(listSavedRecaps().length)}
        />
      )}

      {showDesktopModal && (
        <DesktopControlModal
          lang={lang}
          isOffline={isOffline}
          onClose={() => setShowDesktopModal(false)}
        />
      )}

      {/* Clean Light Header */}
      <motion.header
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: smoothEase }}
        className="px-6 md:px-12 py-4 w-full flex items-center justify-between gap-4 z-50 sticky top-0 bg-white dark:bg-slate-950 border-b border-slate-200/80 dark:border-slate-800/80"
      >
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="flex items-center shrink-0 cursor-default"
        >
          <KahotiLogo size="md" theme="auto" />
        </motion.div>

        <div className="flex items-center gap-1.5 p-1 rounded-full bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-xs shrink-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              setLang("nl");
              localStorage.setItem("kahoti_rep_lang", "nl");
            }}
            className={`w-8 h-8 rounded-full text-xs font-bold transition-colors flex items-center justify-center cursor-pointer ${
              lang === "nl"
                ? "bg-indigo-600 shadow-xs text-white"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
            title="Nederlands"
          >
            NL
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              setLang("en");
              localStorage.setItem("kahoti_rep_lang", "en");
            }}
            className={`w-8 h-8 rounded-full text-xs font-bold transition-colors flex items-center justify-center cursor-pointer ${
              lang === "en"
                ? "bg-indigo-600 shadow-xs text-white"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
            title="English"
          >
            EN
          </motion.button>
          <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-0.5" />
          <motion.button
            type="button"
            whileHover={{ rotate: 18 }}
            whileTap={{ scale: 0.88 }}
            onClick={() => setIsDark(!isDark)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title={isDark ? t.lightMode : t.darkMode}
            aria-label={isDark ? t.lightMode : t.darkMode}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            onClick={() => {
              const next = !sfxEnabled;
              sfx.setEnabled(next);
              setSfxEnabled(next);
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-emerald-400 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title={sfxEnabled ? t.soundOn : t.soundOff}
            aria-label={sfxEnabled ? t.soundOn : t.soundOff}
          >
            {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </motion.button>
          {desktopMode && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={() => setShowDesktopModal(true)}
              className="w-8 h-8 rounded-full flex items-center justify-center text-indigo-600 dark:text-sky-300 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Kahoti Desktop"
              aria-label="Kahoti Desktop"
            >
              <Monitor className="w-4 h-4" />
            </motion.button>
          )}
        </div>
      </motion.header>

      <main className="flex-1 w-full relative z-10 flex flex-col">
        {/* Bright & Airy Centered Hero Section */}
        <section className="relative w-full pt-16 pb-28 md:pt-24 md:pb-36 flex flex-col items-center justify-center text-center overflow-hidden">
          {/* Bright Daylight Background (or soft deep indigo in dark mode) */}
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-50 via-white to-sky-50 dark:from-indigo-950/70 dark:via-slate-950 dark:to-purple-950/60 z-0" />
          <div className="hero-glow-indigo absolute -top-10 left-[15%] w-[32rem] h-[32rem] rounded-full pointer-events-none z-0" />
          <div className="hero-glow-sky absolute -bottom-10 right-[15%] w-[32rem] h-[32rem] rounded-full pointer-events-none z-0" />

          {/* Subtle Floating Quiz Shape Accents */}
          <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
            <div className="animate-float-slow absolute top-[18%] left-[7%] md:left-[11%] text-indigo-400/25 dark:text-indigo-400/20">
              <Triangle className="w-10 h-10 md:w-12 md:h-12 fill-current rotate-12" />
            </div>
            <div
              className="animate-float-drift absolute top-[26%] right-[8%] md:right-[12%] text-sky-400/25 dark:text-sky-400/20"
              style={{ animationDelay: "1.2s" }}
            >
              <Diamond className="w-9 h-9 md:w-11 md:h-11 fill-current -rotate-12" />
            </div>
            <div
              className="animate-float-drift absolute bottom-[26%] left-[12%] md:left-[16%] text-amber-400/25 dark:text-amber-400/15"
              style={{ animationDelay: "2.4s" }}
            >
              <Circle className="w-8 h-8 md:w-10 md:h-10 fill-current" />
            </div>
            <div
              className="animate-float-slow absolute bottom-[28%] right-[12%] md:right-[16%] text-emerald-400/25 dark:text-emerald-400/15"
              style={{ animationDelay: "0.8s" }}
            >
              <Square className="w-8 h-8 md:w-10 md:h-10 fill-current rotate-12" />
            </div>
          </div>

          <div className="relative z-10 w-full max-w-5xl mx-auto px-6 md:px-12 flex flex-col items-center">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.04, ease: smoothEase }}
              className="text-xs sm:text-sm font-semibold text-indigo-600 dark:text-indigo-400 mb-4"
            >
              {t.heroKicker}
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: smoothEase }}
              className="text-4xl sm:text-5xl md:text-6xl lg:text-[4.5rem] font-extrabold font-display tracking-tight leading-[1.06] mb-5 text-slate-900 dark:text-white [text-wrap:balance] max-w-4xl"
            >
              {t.subtitle}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.2, ease: smoothEase }}
              className="text-base sm:text-lg md:text-xl text-slate-600 dark:text-slate-300 font-medium leading-relaxed max-w-2xl mb-10"
            >
              {t.tagline}
            </motion.p>

            {/* Primary Action Buttons with Spring Physics & Subtle Shimmer */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.3, ease: smoothEase }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-4 sm:gap-5 w-full max-w-2xl"
            >
              <motion.button
                type="button"
                whileHover={{ y: -3, scale: 1.02 }}
                whileTap={{ y: 0, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 360, damping: 22 }}
                onClick={() => {
                  sfx.playSelectAnswer();
                  setMode("join");
                }}
                className="btn-shimmer group flex-1 flex items-center gap-4 pl-3.5 pr-7 py-3.5 rounded-full bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 text-white shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/35 transition-shadow duration-200 cursor-pointer border border-indigo-400/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
              >
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center text-white shrink-0 group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-200">
                  <Gamepad2 className="w-6 h-6 text-white" />
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-lg font-extrabold tracking-tight leading-tight whitespace-nowrap">
                    {t.joinGame}
                  </span>
                  <span className="text-xs font-medium text-indigo-100 leading-snug">
                    {t.joinGameDesc}
                  </span>
                </div>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -3, scale: 1.02 }}
                whileTap={{ y: 0, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 360, damping: 22 }}
                onClick={() => {
                  sfx.playSelectAnswer();
                  setMode("manage");
                }}
                className="group flex-1 flex items-center gap-4 px-6 py-4 rounded-full bg-white dark:bg-slate-900/90 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-500/50 text-slate-900 dark:text-slate-100 shadow-sm hover:shadow-md transition-shadow duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
              >
                <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-950/80 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-200">
                  <Database className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-lg font-bold tracking-tight leading-tight whitespace-nowrap">
                    {t.manageQuizzes}
                  </span>
                  <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-300 group-hover:translate-x-0.5 transition-transform duration-200">
                    {t.hostBtn}
                  </span>
                </div>
              </motion.button>
            </motion.div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <motion.button
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.34, ease: smoothEase }}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  sfx.playSelectAnswer();
                  setShowTutorial(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 text-white text-sm sm:text-base font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>{lang === "nl" ? "Hoe werkt het? (Uitleg)" : "How does it work? (Guide)"}</span>
              </motion.button>

              <motion.button
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.38, ease: smoothEase }}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setShowV2Intro(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full bg-white/80 dark:bg-slate-900/80 hover:bg-indigo-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-sky-300/25 text-slate-700 dark:text-sky-200 text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current text-indigo-600 dark:text-sky-300" />
                <span>{lang === "nl" ? "V2 intro afspelen" : "Play V2 intro"}</span>
              </motion.button>

              {savedRecapCount > 0 && (
                <motion.button
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.42, ease: smoothEase }}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    sfx.playSelectAnswer();
                    setShowRecapHistory(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-300/80 dark:border-amber-400/40 text-amber-800 dark:text-amber-200 text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>{lang === "nl" ? `Eerdere recaps (${savedRecapCount})` : `Past recaps (${savedRecapCount})`}</span>
                </motion.button>
              )}
            </div>
          </div>

          {/* Smooth Wave Divider */}
          <div className="absolute bottom-[-1px] left-0 w-full overflow-hidden leading-none z-10 pointer-events-none">
            <svg
              className="block w-full h-[52px] md:h-[96px]"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 1200 120"
              preserveAspectRatio="none"
            >
              <path
                d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0V95.8C59.71,118.08,130.83,121.32,196.36,108.68,239.37,100.41,280.93,76.54,321.39,56.44Z"
                className="fill-slate-50 dark:fill-slate-950 transition-colors duration-200"
              />
            </svg>
          </div>
        </section>

        {/* Visible Step-by-Step Visual Guide Directly on Landing Page */}
        <LandingGuideSection
          lang={lang}
          onOpenModalTutorial={() => {
            sfx.playSelectAnswer();
            setShowTutorial(true);
          }}
          onStartJoin={() => {
            sfx.playSelectAnswer();
            setMode("join");
          }}
        />

        {/* Main Content Cards with Scroll-Triggered Staggered Reveals */}
        <section className="py-12 md:py-16 px-6 md:px-12 w-full max-w-6xl mx-auto space-y-8 relative z-10">
          <div className="grid md:grid-cols-2 gap-6 lg:gap-10">
            <motion.div
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.5, ease: smoothEase }}
              whileHover={{ y: -4 }}
              className="group bg-white dark:bg-slate-900/70 rounded-3xl p-8 md:p-10 border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-lg transition-shadow duration-200"
            >
              <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-100 dark:border-indigo-800/50 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mb-5 group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-200">
                <Award className="w-7 h-7" />
              </div>
              <h2 className="text-2xl font-bold font-display tracking-tight mb-2.5 text-slate-900 dark:text-white">
                {t.ourGoal}
              </h2>
              <p className="text-slate-600 dark:text-slate-300 text-base leading-relaxed font-medium">
                {t.ourGoalDesc}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.5, delay: 0.1, ease: smoothEase }}
              whileHover={{ y: -4 }}
              className="group bg-white dark:bg-slate-900/70 rounded-3xl p-8 md:p-10 border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-lg transition-shadow duration-200"
            >
              <div className="w-14 h-14 bg-violet-50 dark:bg-purple-950/70 border border-violet-100 dark:border-purple-800/50 text-violet-600 dark:text-purple-400 rounded-2xl flex items-center justify-center mb-5 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-200">
                <Users className="w-7 h-7" />
              </div>
              <h2 className="text-2xl font-bold font-display tracking-tight mb-2.5 text-slate-900 dark:text-white">
                {t.whoWeAre}
              </h2>
              <p className="text-slate-600 dark:text-slate-300 text-base leading-relaxed font-medium">
                {t.whoWeAreDesc}
              </p>
            </motion.div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 pt-2">
            {[
              {
                Icon: Zap,
                title: t.realtimeSync,
                desc: t.realtimeSyncDesc,
                bg: "bg-sky-50 dark:bg-sky-950/60 border-sky-100 dark:border-sky-800/50 text-sky-600 dark:text-sky-400",
                delay: 0.04,
              },
              {
                Icon: Trophy,
                title: t.leaderboard,
                desc: t.leaderboardDesc,
                bg: "bg-amber-50 dark:bg-amber-950/60 border-amber-100 dark:border-amber-800/50 text-amber-600 dark:text-amber-400",
                delay: 0.12,
              },
              {
                Icon: Database,
                title: t.database,
                desc: t.databaseDesc,
                bg: "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-100 dark:border-emerald-800/50 text-emerald-600 dark:text-emerald-400",
                delay: 0.2,
              },
            ].map(({ Icon, title, desc, bg, delay }) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.45, delay, ease: smoothEase }}
                whileHover={{ y: -3 }}
                className="group bg-white/85 dark:bg-slate-900/55 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800/80 hover:border-indigo-200 dark:hover:border-slate-700 hover:shadow-md transition-shadow duration-200 flex items-start gap-3.5"
              >
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-200 ${bg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                    {title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                    {desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      </main>

      {/* Clean Light Footer */}
      <footer className="w-full bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-10 px-6 transition-colors">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-sm font-semibold text-slate-500 dark:text-slate-400 text-center md:text-left">
            © {new Date().getFullYear()} {t.footer}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-sm font-semibold text-slate-600 dark:text-slate-400">
            <button
              type="button"
              onClick={() => setShowTutorial(true)}
              className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{lang === "nl" ? "Uitleg" : "Guide"}</span>
            </button>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              ·
            </span>
            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setShowV2Intro(true)}
              className="hover:text-indigo-600 dark:hover:text-sky-300 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{lang === "nl" ? "V2 intro afspelen" : "Replay V2 intro"}</span>
            </motion.button>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              ·
            </span>
            <button
              type="button"
              onClick={() => setActiveModal("rules")}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.rules}
            </button>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              ·
            </span>
            <button
              type="button"
              onClick={() => setActiveModal("privacy")}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.privacy}
            </button>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              ·
            </span>
            <button
              type="button"
              onClick={() => setActiveModal("terms")}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.terms}
            </button>
          </div>
        </div>
      </footer>

      {/* Rules / Privacy / Terms Modal */}
      <AnimatePresence>
        {activeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60"
            onClick={() => setActiveModal(null)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 18 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 14 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-7 sm:p-8">
                <h3 className="text-2xl font-bold font-display text-slate-900 dark:text-white mb-4">
                  {activeModal === "rules" && t.rulesTitle}
                  {activeModal === "privacy" && t.privacyTitle}
                  {activeModal === "terms" && t.termsTitle}
                </h3>
                <div className="text-slate-600 dark:text-slate-300 font-medium whitespace-pre-wrap leading-relaxed">
                  {activeModal === "rules" && t.rulesDesc}
                  {activeModal === "privacy" && t.privacyDesc}
                  {activeModal === "terms" && t.termsDesc}
                </div>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveModal(null)}
                  className="w-full py-3.5 rounded-xl font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors text-sm cursor-pointer"
                >
                  {lang === "nl" ? "Begrepen" : "Understood"}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}