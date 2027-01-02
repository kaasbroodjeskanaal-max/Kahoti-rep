import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Bell,
  Download,
  FolderOpen,
  Keyboard,
  Maximize2,
  Minimize2,
  Monitor,
  RefreshCw,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import {
  DesktopAppInfo,
  DesktopUpdateInfo,
  checkDesktopUpdate,
  getDesktopInfo,
  installDesktopUpdate,
  openBeamerWindow,
  openVaultFolder,
  sendNativeNotification,
  toggleDesktopFullscreen,
} from "../lib/desktopBridge";
import { toast } from "./Toast";

interface DesktopControlModalProps {
  lang?: "nl" | "en";
  isOffline: boolean;
  onClose: () => void;
}

export default function DesktopControlModal({
  lang = "nl",
  isOffline,
  onClose,
}: DesktopControlModalProps) {
  const isNl = lang === "nl";
  const [info, setInfo] = useState<DesktopAppInfo | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<DesktopUpdateInfo>({ available: false });
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [installingUpdate, setInstallingUpdate] = useState(false);

  useEffect(() => {
    void getDesktopInfo().then((res) => {
      if (res) {
        setInfo(res);
        setIsFullscreen(res.isFullscreen);
      }
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (typeof document === "undefined") return null;

  const handleToggleFullscreen = async () => {
    const next = await toggleDesktopFullscreen();
    setIsFullscreen(next);
  };

  const handleOpenBeamer = async () => {
    const ok = await openBeamerWindow();
    if (ok) {
      toast.success(isNl ? "Beamer-venster geopend!" : "Beamer window opened!");
    } else {
      toast.info(
        isNl
          ? "Tweede scherm is beschikbaar in de desktop-app."
          : "Second screen is available in the desktop app."
      );
    }
  };

  const handleTestNotification = async () => {
    const ok = await sendNativeNotification(
      "Kahoti Desktop",
      isNl
        ? "Native meldingen werken! Klaar voor de volgende quiz."
        : "Native notifications work! Ready for the next quiz."
    );
    if (!ok) {
      toast.info(
        isNl
          ? "Sta meldingen toe in je besturingssysteem-instellingen."
          : "Allow notifications in your OS settings."
      );
    }
  };

  const handleOpenVault = async () => {
    const ok = await openVaultFolder();
    if (!ok) {
      toast.info(isNl ? "Kon de recap-map niet openen." : "Could not open recap folder.");
    }
  };

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    const res = await checkDesktopUpdate();
    setUpdateInfo(res);
    setCheckingUpdate(false);
    if (!res.available) {
      toast.success(isNl ? "Je gebruikt de nieuwste versie!" : "You are on the latest version!");
    }
  };

  const handleInstallUpdate = async () => {
    setInstallingUpdate(true);
    const ok = await installDesktopUpdate();
    setInstallingUpdate(false);
    if (!ok) {
      toast.error(isNl ? "Update installeren mislukt." : "Update installation failed.");
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isNl ? "Desktop-instellingen" : "Desktop settings"}
      className="fixed inset-0 z-[235] h-[100dvh] bg-slate-950/80 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90dvh] bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Monitor className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold font-display text-slate-900 dark:text-white leading-tight">
                {isNl ? "Kahoti Desktop" : "Kahoti Desktop"}
              </h2>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {info ? `v${info.version} · ${info.os} (${info.arch})` : "Rust + Tauri v2"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isNl ? "Sluiten" : "Close"}
            className="w-9 h-9 rounded-xl bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Connection status */}
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-2xl border text-sm font-bold ${
              isOffline
                ? "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200"
                : "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200"
            }`}
          >
            {isOffline ? <WifiOff className="w-4 h-4 shrink-0" /> : <Wifi className="w-4 h-4 shrink-0" />}
            <span>
              {isOffline
                ? isNl
                  ? "Offline — uitleg & eerdere recaps blijven beschikbaar."
                  : "Offline — guide & past recaps remain available."
                : isNl
                ? "Online — live verbonden voor multiplayer quizzen."
                : "Online — connected for live multiplayer quizzes."}
            </span>
          </div>

          {/* Native Quick Actions */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="flex flex-col items-start gap-1.5 p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-slate-200 dark:border-slate-700 text-left cursor-pointer transition-colors"
            >
              {isFullscreen ? (
                <Minimize2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              ) : (
                <Maximize2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              )}
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                {isFullscreen
                  ? isNl ? "Venster-modus" : "Window mode"
                  : isNl ? "Volledig scherm" : "Fullscreen"}
              </span>
              <span className="text-[10px] font-mono text-slate-500">F11</span>
            </button>

            <button
              type="button"
              onClick={handleOpenBeamer}
              className="flex flex-col items-start gap-1.5 p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-slate-200 dark:border-slate-700 text-left cursor-pointer transition-colors"
            >
              <Monitor className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                {isNl ? "Beamer-venster" : "Beamer window"}
              </span>
              <span className="text-[10px] font-mono text-slate-500">
                {isNl ? "2e scherm" : "2nd screen"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleOpenVault}
              className="flex flex-col items-start gap-1.5 p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 text-left cursor-pointer transition-colors"
            >
              <FolderOpen className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                {isNl ? "Recap-kluis" : "Recap vault"}
              </span>
              <span className="text-[10px] font-mono text-slate-500">
                {isNl ? "Open map" : "Open folder"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleTestNotification}
              className="flex flex-col items-start gap-1.5 p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-slate-200 dark:border-slate-700 text-left cursor-pointer transition-colors"
            >
              <Bell className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                {isNl ? "Test melding" : "Test alert"}
              </span>
              <span className="text-[10px] font-mono text-slate-500">
                {isNl ? "OS notificatie" : "OS notify"}
              </span>
            </button>
          </div>

          {/* GitHub Releases Auto-Updater */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                {isNl ? "Updates (GitHub Releases)" : "Updates (GitHub Releases)"}
              </span>
              <button
                type="button"
                onClick={handleCheckUpdate}
                disabled={checkingUpdate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? "animate-spin" : ""}`} />
                <span>{isNl ? "Controleren" : "Check"}</span>
              </button>
            </div>
            {updateInfo.available && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {isNl ? `Nieuwe versie v${updateInfo.version} klaar!` : `New version v${updateInfo.version} ready!`}
                </span>
                <button
                  type="button"
                  onClick={handleInstallUpdate}
                  disabled={installingUpdate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{installingUpdate ? "..." : isNl ? "Installeren" : "Install"}</span>
                </button>
              </div>
            )}
          </div>

          {/* Shortcut cheat sheet */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <Keyboard className="w-3.5 h-3.5" />
              <span>{isNl ? "Sneltoetsen" : "Shortcuts"}</span>
            </div>
            <div className="grid grid-cols-2 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-mono font-bold">F11</span>
              <span>{isNl ? "Volledig scherm" : "Fullscreen"}</span>
              <span className="font-mono font-bold">M</span>
              <span>{isNl ? "Geluid aan/uit" : "Mute toggle"}</span>
              <span className="font-mono font-bold">Ctrl/Cmd+Shift+K</span>
              <span>{isNl ? "App naar voren" : "Focus app"}</span>
              <span className="font-mono font-bold">Spatie / ← →</span>
              <span>{isNl ? "Recap pauze/nav" : "Recap pause/nav"}</span>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
