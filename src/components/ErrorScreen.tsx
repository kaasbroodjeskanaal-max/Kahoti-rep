import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  ChevronDown,
  Clock,
  Lock,
  RefreshCw,
  SearchX,
  Users,
  WifiOff,
  Home,
} from "lucide-react";
import { useState } from "react";

export type ErrorScreenVariant =
  | "crash"
  | "offline"
  | "session_ended"
  | "kicked"
  | "not_found"
  | "locked"
  | "full"
  | "ended"
  | "connection";

export interface ErrorScreenProps {
  variant: ErrorScreenVariant;
  lang?: "nl" | "en";
  title?: string;
  message?: string;
  code?: string;
  primaryLabel?: string;
  onPrimary?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  errorDetails?: string;
  fullScreen?: boolean;
}

const VARIANT_CONFIG: Record<
  ErrorScreenVariant,
  {
    accentBar: string;
    iconBg: string;
    iconColor: string;
    badgeBg: string;
    btnBg: string;
    Icon: typeof AlertTriangle;
    badgeLabel: { nl: string; en: string };
    title: { nl: string; en: string };
    message: { nl: string; en: string };
    primaryLabel: { nl: string; en: string };
    secondaryLabel: { nl: string; en: string };
  }
> = {
  crash: {
    accentBar: "from-rose-500 via-red-500 to-orange-500",
    iconBg: "bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30",
    iconColor: "text-rose-600 dark:text-rose-400",
    badgeBg: "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border-rose-200/80 dark:border-rose-500/25",
    btnBg: "bg-rose-600 hover:bg-rose-700 shadow-rose-500/20",
    Icon: AlertTriangle,
    badgeLabel: { nl: "Onverwachte fout", en: "Unexpected error" },
    title: { nl: "Oeps, er ging iets mis", en: "Oops, something went wrong" },
    message: {
      nl: "De pagina liep tegen een onverwachte fout aan. Probeer het opnieuw of herlaad de pagina.",
      en: "The page ran into an unexpected error. Try again or reload the page.",
    },
    primaryLabel: { nl: "Opnieuw proberen", en: "Try again" },
    secondaryLabel: { nl: "Pagina herladen", en: "Reload page" },
  },
  offline: {
    accentBar: "from-amber-400 via-orange-500 to-amber-500",
    iconBg: "bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30",
    iconColor: "text-amber-600 dark:text-amber-400",
    badgeBg: "text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200/80 dark:border-amber-500/25",
    btnBg: "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/20",
    Icon: WifiOff,
    badgeLabel: { nl: "Geen verbinding", en: "No connection" },
    title: { nl: "Je bent offline", en: "You're offline" },
    message: {
      nl: "Er is op dit moment geen internetverbinding. Zodra je weer verbonden bent kun je meteen verder spelen.",
      en: "There is currently no internet connection. As soon as you're back online you can keep playing.",
    },
    primaryLabel: { nl: "Opnieuw controleren", en: "Check again" },
    secondaryLabel: { nl: "Terug naar home", en: "Back to home" },
  },
  session_ended: {
    accentBar: "from-indigo-500 via-violet-500 to-sky-500",
    iconBg: "bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200 dark:border-indigo-500/30",
    iconColor: "text-indigo-600 dark:text-indigo-400",
    badgeBg: "text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200/80 dark:border-indigo-500/25",
    btnBg: "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/20",
    Icon: Clock,
    badgeLabel: { nl: "Sessie gesloten", en: "Session closed" },
    title: { nl: "Deze quiz is afgelopen", en: "This quiz has ended" },
    message: {
      nl: "De host heeft deze quizsessie beëindigd of de sessie bestaat niet meer. Vraag een nieuwe spelcode om opnieuw mee te doen.",
      en: "The host ended this quiz session or it no longer exists. Ask for a new game PIN to join again.",
    },
    primaryLabel: { nl: "Terug naar startpagina", en: "Back to homepage" },
    secondaryLabel: { nl: "Andere code invoeren", en: "Enter another PIN" },
  },
  kicked: {
    accentBar: "from-rose-500 via-red-500 to-rose-600",
    iconBg: "bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30",
    iconColor: "text-rose-600 dark:text-rose-400",
    badgeBg: "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border-rose-200/80 dark:border-rose-500/25",
    btnBg: "bg-rose-600 hover:bg-rose-700 shadow-rose-500/20",
    Icon: Ban,
    badgeLabel: { nl: "Toegang geweigerd", en: "Removed" },
    title: { nl: "Je bent verwijderd", en: "You were removed" },
    message: {
      nl: "De host heeft je uit deze quizlobby gehaald. Dit kan komen door een ongepaste naam, onsportief gedrag of omdat de lobby opnieuw is gestart.",
      en: "The host removed you from this lobby. This can happen due to an inappropriate name, unsportsmanlike behavior, or a lobby restart.",
    },
    primaryLabel: { nl: "Terug naar startpagina", en: "Back to homepage" },
    secondaryLabel: { nl: "Opnieuw meedoen", en: "Join again" },
  },
  not_found: {
    accentBar: "from-slate-500 via-indigo-500 to-slate-500",
    iconBg: "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700",
    iconColor: "text-slate-600 dark:text-slate-300",
    badgeBg: "text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700",
    btnBg: "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/20",
    Icon: SearchX,
    badgeLabel: { nl: "Code niet gevonden", en: "Code not found" },
    title: { nl: "Lobby niet gevonden", en: "Lobby not found" },
    message: {
      nl: "We konden geen actieve quiz vinden met deze spelcode. Controleer de 6 cijfers op het scherm van de host en probeer het opnieuw.",
      en: "We couldn't find an active quiz with this game PIN. Check the 6 digits on the host's screen and try again.",
    },
    primaryLabel: { nl: "Andere code proberen", en: "Try another code" },
    secondaryLabel: { nl: "Terug naar home", en: "Back to home" },
  },
  locked: {
    accentBar: "from-amber-500 via-orange-500 to-rose-500",
    iconBg: "bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30",
    iconColor: "text-amber-600 dark:text-amber-400",
    badgeBg: "text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200/80 dark:border-amber-500/25",
    btnBg: "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/20",
    Icon: Lock,
    badgeLabel: { nl: "Lobby gesloten", en: "Lobby locked" },
    title: { nl: "Deze lobby is vergrendeld", en: "This lobby is locked" },
    message: {
      nl: "De host heeft de toegang voor nieuwe spelers gesloten. Vraag de host om de lobby te openen of wacht op de volgende ronde.",
      en: "The host has locked entry for new players. Ask the host to reopen the lobby or wait for the next round.",
    },
    primaryLabel: { nl: "Andere code proberen", en: "Try another code" },
    secondaryLabel: { nl: "Terug naar home", en: "Back to home" },
  },
  full: {
    accentBar: "from-violet-500 via-purple-500 to-indigo-500",
    iconBg: "bg-violet-50 dark:bg-violet-500/15 border-violet-200 dark:border-violet-500/30",
    iconColor: "text-violet-600 dark:text-violet-400",
    badgeBg: "text-violet-700 dark:text-violet-400 bg-violet-50 dark:bg-violet-500/10 border-violet-200/80 dark:border-violet-500/25",
    btnBg: "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/20",
    Icon: Users,
    badgeLabel: { nl: "Maximaal bereikt", en: "Capacity full" },
    title: { nl: "Deze lobby is vol", en: "This lobby is full" },
    message: {
      nl: "Het maximum van 60 spelers is bereikt voor deze quiz. Probeer het later opnieuw of doe mee met een andere sessie.",
      en: "The maximum of 60 players has been reached for this quiz. Try again later or join a different session.",
    },
    primaryLabel: { nl: "Andere code proberen", en: "Try another code" },
    secondaryLabel: { nl: "Terug naar home", en: "Back to home" },
  },
  ended: {
    accentBar: "from-indigo-500 via-slate-500 to-indigo-500",
    iconBg: "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700",
    iconColor: "text-slate-600 dark:text-slate-300",
    badgeBg: "text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700",
    btnBg: "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/20",
    Icon: Clock,
    badgeLabel: { nl: "Afgelopen", en: "Ended" },
    title: { nl: "Quiz is al voorbij", en: "Quiz has already ended" },
    message: {
      nl: "Deze quizsessie is inmiddels afgelopen en accepteert geen nieuwe spelers meer.",
      en: "This quiz session has already finished and is no longer accepting new players.",
    },
    primaryLabel: { nl: "Andere code proberen", en: "Try another code" },
    secondaryLabel: { nl: "Terug naar home", en: "Back to home" },
  },
  connection: {
    accentBar: "from-sky-500 via-indigo-500 to-violet-500",
    iconBg: "bg-sky-50 dark:bg-sky-500/15 border-sky-200 dark:border-sky-500/30",
    iconColor: "text-sky-600 dark:text-sky-400",
    badgeBg: "text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-500/10 border-sky-200/80 dark:border-sky-500/25",
    btnBg: "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/20",
    Icon: WifiOff,
    badgeLabel: { nl: "Verbindingsfout", en: "Connection error" },
    title: { nl: "Verbinden mislukt", en: "Could not connect" },
    message: {
      nl: "We konden geen verbinding maken met de server. Controleer je internetverbinding en probeer het zo opnieuw.",
      en: "We couldn't reach the server. Check your internet connection and try again shortly.",
    },
    primaryLabel: { nl: "Opnieuw proberen", en: "Try again" },
    secondaryLabel: { nl: "Terug naar home", en: "Back to home" },
  },
};

export default function ErrorScreen({
  variant,
  lang = "nl",
  title,
  message,
  code,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
  errorDetails,
  fullScreen = true,
}: ErrorScreenProps) {
  const [showDetails, setShowDetails] = useState(false);
  const cfg = VARIANT_CONFIG[variant];
  const Icon = cfg.Icon;

  const resolvedTitle = title || cfg.title[lang];
  const resolvedMessage = message || cfg.message[lang];
  const resolvedPrimary = primaryLabel || cfg.primaryLabel[lang];
  const resolvedSecondary = secondaryLabel || cfg.secondaryLabel[lang];

  const isShakeVariant = variant === "crash" || variant === "kicked" || variant === "locked";
  const isRadarVariant = variant === "offline" || variant === "connection";

  const card = (
    <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-900/5 dark:shadow-black/40 overflow-hidden relative animate-error-card">
      <div className={`animate-error-bar h-1.5 w-full bg-gradient-to-r ${cfg.accentBar}`} />

      <div className="p-7 sm:p-9 text-center space-y-5">
        <div className="flex flex-col items-center gap-3.5">
          <div className="relative flex items-center justify-center">
            {isRadarVariant && (
              <>
                <span
                  aria-hidden="true"
                  className={`animate-error-radar absolute inset-0 rounded-2xl border-2 pointer-events-none ${
                    variant === "offline" ? "border-amber-400/70" : "border-sky-400/70"
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`animate-error-radar absolute inset-0 rounded-2xl border-2 pointer-events-none ${
                    variant === "offline" ? "border-amber-400/50" : "border-indigo-400/50"
                  }`}
                  style={{ animationDelay: "0.75s" }}
                />
              </>
            )}
            <div
              className={`relative z-10 w-16 h-16 rounded-2xl border flex items-center justify-center ${cfg.iconBg} ${
                isShakeVariant
                  ? "animate-error-shake"
                  : !isRadarVariant
                  ? "animate-error-float"
                  : ""
              }`}
            >
              <Icon className={`w-8 h-8 ${cfg.iconColor}`} />
            </div>
          </div>
          <span
            className={`animate-cinema-rise inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${cfg.badgeBg}`}
            style={{ animationDelay: "90ms" }}
          >
            {cfg.badgeLabel[lang]}
          </span>
        </div>

        <div
          className="animate-cinema-rise space-y-2"
          style={{ animationDelay: "150ms" }}
        >
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-slate-900 dark:text-white leading-tight">
            {resolvedTitle}
          </h1>
          <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            {resolvedMessage}
          </p>
        </div>

        {code && (
          <div
            className="animate-cinema-rise inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 font-mono text-sm font-bold text-slate-700 dark:text-slate-200 tracking-wider"
            style={{ animationDelay: "210ms" }}
          >
            <span className="text-[11px] font-sans font-semibold uppercase tracking-wider text-slate-400">
              {variant === "crash" ? "Ref" : "PIN"}
            </span>
            <span>{code}</span>
          </div>
        )}

        {errorDetails && (
          <div className="animate-cinema-rise text-left" style={{ animationDelay: "240ms" }}>
            <button
              type="button"
              onClick={() => setShowDetails((v) => !v)}
              className="mx-auto flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors cursor-pointer"
            >
              <span>{lang === "nl" ? "Technische details" : "Technical details"}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${showDetails ? "rotate-180" : ""}`}
              />
            </button>
            {showDetails && (
              <pre className="mt-2 p-3 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-600 dark:text-slate-400 overflow-x-auto max-h-32 whitespace-pre-wrap break-words animate-pin-pop">
                {errorDetails}
              </pre>
            )}
          </div>
        )}

        <div
          className="animate-cinema-rise flex flex-col gap-2.5 pt-2"
          style={{ animationDelay: "260ms" }}
        >
          {onPrimary && (
            <button
              type="button"
              onClick={onPrimary}
              className={`w-full min-h-[48px] px-5 py-3.5 rounded-2xl text-white font-bold text-sm shadow-lg transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97] inline-flex items-center justify-center gap-2 cursor-pointer ${cfg.btnBg}`}
            >
              {variant === "crash" || variant === "offline" || variant === "connection" ? (
                <RefreshCw className="w-4 h-4" />
              ) : variant === "session_ended" || variant === "kicked" ? (
                <Home className="w-4 h-4" />
              ) : (
                <ArrowLeft className="w-4 h-4" />
              )}
              <span>{resolvedPrimary}</span>
            </button>
          )}
          {onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              className="w-full min-h-[46px] px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 font-semibold text-sm transition-all duration-150 active:scale-[0.98] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{resolvedSecondary}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (!fullScreen) {
    return <div className="w-full flex items-center justify-center py-6 px-4">{card}</div>;
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 via-white to-indigo-50/60 dark:from-slate-950 dark:via-slate-950 dark:to-indigo-950/40 flex flex-col items-center justify-center p-5 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="animate-cinema-rays absolute w-[130vmax] h-[130vmax] pointer-events-none opacity-[0.07] dark:opacity-[0.14]"
        style={{
          background:
            "conic-gradient(from 0deg, transparent 0deg 26deg, rgba(99,102,241,0.5) 26deg 42deg, transparent 42deg 120deg, rgba(244,63,94,0.4) 120deg 136deg, transparent 136deg 230deg, rgba(56,189,248,0.45) 230deg 246deg, transparent 246deg 360deg)",
        }}
      />
      <div className="hero-glow-indigo animate-float-slow absolute -top-24 left-[15%] w-[28rem] h-[28rem] rounded-full pointer-events-none opacity-60" />
      <div
        className="hero-glow-sky animate-float-drift absolute -bottom-24 right-[15%] w-[28rem] h-[28rem] rounded-full pointer-events-none opacity-60"
        style={{ animationDelay: "1.2s" }}
      />
      <div className="relative z-10 w-full flex flex-col items-center">{card}</div>
    </div>
  );
}
