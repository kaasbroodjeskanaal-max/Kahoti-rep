/**
 * Zero-dependency runtime bridge for the Rust/Tauri v2 desktop app.
 * Uses Tauri v2's built-in __TAURI_INTERNALS__ IPC when running on desktop
 * and falls back safely to no-ops / browser APIs on web.
 */

export interface DesktopAppInfo {
  appName: string;
  version: string;
  os: string;
  arch: string;
  vaultPath: string;
  isFullscreen: boolean;
}

export interface DesktopUpdateInfo {
  available: boolean;
  version?: string;
  notes?: string;
}

interface TauriInternals {
  invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  transformCallback?: (cb: (payload: unknown) => void, once?: boolean) => number;
}

interface TauriWindowGlobal {
  __TAURI_INTERNALS__?: TauriInternals;
  __TAURI__?: {
    event?: {
      listen: <T = unknown>(
        event: string,
        handler: (event: { payload: T }) => void
      ) => Promise<() => void>;
    };
    updater?: {
      check?: () => Promise<{
        version: string;
        body?: string;
        downloadAndInstall: () => Promise<void>;
      } | null>;
    };
  };
}

function getTauriGlobal(): TauriWindowGlobal | null {
  if (typeof window === "undefined") return null;
  return window as unknown as TauriWindowGlobal;
}

export function isDesktop(): boolean {
  const g = getTauriGlobal();
  if (!g) return false;
  if (g.__TAURI_INTERNALS__ && typeof g.__TAURI_INTERNALS__.invoke === "function") {
    return true;
  }
  const proto = window.location.protocol;
  const host = window.location.hostname;
  return proto === "tauri:" || host === "tauri.localhost";
}

async function invoke<T = unknown>(cmd: string, args?: Record<string, unknown>): Promise<T | null> {
  const g = getTauriGlobal();
  if (!g?.__TAURI_INTERNALS__?.invoke) return null;
  try {
    return await g.__TAURI_INTERNALS__.invoke<T>(cmd, args);
  } catch (err) {
    console.warn(`[DesktopBridge] invoke("${cmd}") failed:`, err);
    return null;
  }
}

export async function listenDesktopEvent<T = unknown>(
  event: string,
  handler: (payload: T) => void
): Promise<() => void> {
  const g = getTauriGlobal();
  if (!g?.__TAURI__?.event?.listen) {
    return () => {};
  }
  try {
    return await g.__TAURI__.event.listen<T>(event, (ev) => handler(ev.payload));
  } catch {
    return () => {};
  }
}

export async function getDesktopInfo(): Promise<DesktopAppInfo | null> {
  if (!isDesktop()) return null;
  return invoke<DesktopAppInfo>("get_app_info");
}

export async function toggleDesktopFullscreen(): Promise<boolean> {
  if (isDesktop()) {
    const res = await invoke<boolean>("toggle_fullscreen");
    if (typeof res === "boolean") return res;
  }
  // Safe web fallback
  if (typeof document !== "undefined") {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        return true;
      }
      await document.exitFullscreen();
      return false;
    } catch {
      return Boolean(document.fullscreenElement);
    }
  }
  return false;
}

export async function openBeamerWindow(pinCode?: string): Promise<boolean> {
  if (!isDesktop()) return false;
  const res = await invoke<boolean>("open_beamer_window", {
    pin: pinCode || "",
  });
  return Boolean(res);
}

export async function openVaultFolder(): Promise<boolean> {
  if (!isDesktop()) return false;
  const res = await invoke<boolean>("open_vault_folder");
  return Boolean(res);
}

export async function sendNativeNotification(title: string, body: string): Promise<boolean> {
  if (isDesktop()) {
    const res = await invoke<boolean>("send_os_notification", { title, body });
    if (res) return true;
  }
  if (typeof window !== "undefined" && "Notification" in window) {
    try {
      if (Notification.permission === "granted") {
        new Notification(title, { body });
        return true;
      }
    } catch {
      // ignore notification errors
    }
  }
  return false;
}

export async function saveRecapToVault(key: string, jsonPayload: string): Promise<void> {
  if (!isDesktop()) return;
  await invoke("save_recap_vault", { key, data: jsonPayload });
}

export async function deleteRecapFromVault(key: string): Promise<void> {
  if (!isDesktop()) return;
  await invoke("delete_recap_vault", { key });
}

export async function loadRecapsFromVault(): Promise<Record<string, string> | null> {
  if (!isDesktop()) return null;
  return invoke<Record<string, string>>("load_recap_vault");
}

export async function exportTextFileNative(defaultName: string, content: string): Promise<boolean> {
  if (!isDesktop()) return false;
  const res = await invoke<boolean>("export_text_file", {
    defaultName,
    content,
  });
  return Boolean(res);
}

let pendingUpdate: { version: string; body?: string; downloadAndInstall: () => Promise<void> } | null = null;

export async function checkDesktopUpdate(): Promise<DesktopUpdateInfo> {
  const g = getTauriGlobal();
  if (!isDesktop() || !g?.__TAURI__?.updater?.check) {
    return { available: false };
  }
  try {
    const update = await g.__TAURI__.updater.check();
    if (update) {
      pendingUpdate = update;
      return { available: true, version: update.version, notes: update.body };
    }
  } catch (err) {
    console.warn("[DesktopBridge] Update check failed:", err);
  }
  return { available: false };
}

export async function installDesktopUpdate(): Promise<boolean> {
  if (!pendingUpdate) return false;
  try {
    await pendingUpdate.downloadAndInstall();
    pendingUpdate = null;
    return true;
  } catch (err) {
    console.warn("[DesktopBridge] Update install failed:", err);
    return false;
  }
}

export function extractPinFromDeepLink(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const pinParam =
      parsed.searchParams.get("pin") ||
      parsed.searchParams.get("code") ||
      parsed.searchParams.get("game");
    if (pinParam && /^\d{1,8}$/.test(pinParam)) {
      return pinParam.length <= 6 ? pinParam.padStart(6, "0") : pinParam;
    }
    const digitsMatch = parsed.pathname.match(/(\d{4,8})/);
    if (digitsMatch) {
      return digitsMatch[1].length <= 6 ? digitsMatch[1].padStart(6, "0") : digitsMatch[1];
    }
  } catch {
    const fallback = rawUrl.match(/(\d{4,8})/);
    if (fallback) {
      return fallback[1].length <= 6 ? fallback[1].padStart(6, "0") : fallback[1];
    }
  }
  return null;
}
