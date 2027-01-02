use serde::Serialize;
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
use tauri_plugin_notification::NotificationExt;
use tauri_plugin_opener::OpenerExt;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DesktopAppInfo {
    app_name: String,
    version: String,
    os: String,
    arch: String,
    vault_path: String,
    is_fullscreen: bool,
}

fn sanitize_key(raw: &str) -> Option<String> {
    let cleaned: String = raw
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-')
        .collect();
    if cleaned.is_empty() || cleaned.len() > 160 {
        None
    } else {
        Some(cleaned)
    }
}

fn recap_vault_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let base = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Could not resolve app data dir: {e}"))?;
    let vault = base.join("recap_vault");
    if !vault.exists() {
        fs::create_dir_all(&vault)
            .map_err(|e| format!("Could not create recap vault dir: {e}"))?;
    }
    Ok(vault)
}

fn focus_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

#[tauri::command]
fn get_app_info(app: AppHandle) -> Result<DesktopAppInfo, String> {
    let vault = recap_vault_dir(&app)?;
    let is_fullscreen = app
        .get_webview_window("main")
        .and_then(|w| w.is_fullscreen().ok())
        .unwrap_or(false);

    Ok(DesktopAppInfo {
        app_name: "Kahoti".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        os: std::env::consts::OS.to_string(),
        arch: std::env::consts::ARCH.to_string(),
        vault_path: vault.to_string_lossy().to_string(),
        is_fullscreen,
    })
}

#[tauri::command]
fn toggle_fullscreen(app: AppHandle) -> Result<bool, String> {
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| "Main window not found".to_string())?;
    let current = window.is_fullscreen().unwrap_or(false);
    let next = !current;
    window
        .set_fullscreen(next)
        .map_err(|e| format!("Fullscreen error: {e}"))?;
    Ok(next)
}

#[tauri::command]
fn open_beamer_window(app: AppHandle, pin: Option<String>) -> Result<bool, String> {
    if let Some(existing) = app.get_webview_window("beamer") {
        let _ = existing.show();
        let _ = existing.unminimize();
        let _ = existing.set_focus();
        return Ok(true);
    }

    let query = match pin {
        Some(p) if !p.trim().is_empty() => format!("index.html?beamer=1&pin={}", p.trim()),
        _ => "index.html?beamer=1".to_string(),
    };

    WebviewWindowBuilder::new(&app, "beamer", WebviewUrl::App(query.into()))
        .title("Kahoti — Beamer Scherm")
        .inner_size(1280.0, 720.0)
        .min_inner_size(640.0, 480.0)
        .resizable(true)
        .center()
        .build()
        .map_err(|e| format!("Could not open beamer window: {e}"))?;

    Ok(true)
}

#[tauri::command]
fn save_recap_vault(app: AppHandle, key: String, data: String) -> Result<bool, String> {
    let safe_key = sanitize_key(&key).ok_or_else(|| "Invalid recap key".to_string())?;
    let vault = recap_vault_dir(&app)?;
    let path = vault.join(format!("{safe_key}.json"));
    fs::write(path, data.as_bytes()).map_err(|e| format!("Failed saving recap: {e}"))?;
    Ok(true)
}

#[tauri::command]
fn delete_recap_vault(app: AppHandle, key: String) -> Result<bool, String> {
    let safe_key = sanitize_key(&key).ok_or_else(|| "Invalid recap key".to_string())?;
    let vault = recap_vault_dir(&app)?;
    let path = vault.join(format!("{safe_key}.json"));
    if path.exists() {
        fs::remove_file(path).map_err(|e| format!("Failed deleting recap: {e}"))?;
    }
    Ok(true)
}

#[tauri::command]
fn load_recap_vault(app: AppHandle) -> Result<HashMap<String, String>, String> {
    let vault = recap_vault_dir(&app)?;
    let mut result = HashMap::new();
    let entries = fs::read_dir(vault).map_err(|e| format!("Failed reading recap vault: {e}"))?;
    for entry in entries.flatten() {
        let path = entry.path();
        if path.extension().and_then(|e| e.to_str()) != Some("json") {
            continue;
        }
        if let Some(stem) = path.file_stem().and_then(|s| s.to_str()) {
            if let Ok(content) = fs::read_to_string(&path) {
                result.insert(stem.to_string(), content);
            }
        }
    }
    Ok(result)
}

#[tauri::command]
fn open_vault_folder(app: AppHandle) -> Result<bool, String> {
    let vault = recap_vault_dir(&app)?;
    app.opener()
        .open_path(vault.to_string_lossy().to_string(), None::<&str>)
        .map_err(|e| format!("Failed opening vault folder: {e}"))?;
    Ok(true)
}

#[tauri::command]
fn export_text_file(app: AppHandle, default_name: String, content: String) -> Result<bool, String> {
    let safe_name: String = default_name
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-' || *c == '.')
        .collect();
    let file_name = if safe_name.is_empty() {
        "kahoti_export.txt".to_string()
    } else {
        safe_name
    };

    let selected = app
        .dialog()
        .file()
        .set_file_name(&file_name)
        .blocking_save_file();

    if let Some(file_path) = selected {
        let path_buf = file_path
            .into_path()
            .map_err(|e| format!("Invalid save path: {e}"))?;
        fs::write(path_buf, content.as_bytes())
            .map_err(|e| format!("Failed writing export file: {e}"))?;
        return Ok(true);
    }

    Ok(false)
}

#[tauri::command]
fn send_os_notification(app: AppHandle, title: String, body: String) -> Result<bool, String> {
    app.notification()
        .builder()
        .title(&title)
        .body(&body)
        .show()
        .map_err(|e| format!("Notification failed: {e}"))?;
    Ok(true)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            focus_main_window(app);
            for arg in args {
                if arg.starts_with("kahoti://") {
                    let _ = app.emit("desktop-deep-link", arg);
                }
            }
        }))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_window_state::Builder::default().build())
        // Enable tauri_plugin_updater only after adding plugins.updater (endpoints + pubkey) to tauri.conf.json
        // .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        #[cfg(target_os = "macos")]
                        let matched = shortcut.matches(Modifiers::SUPER | Modifiers::SHIFT, Code::KeyK);
                        #[cfg(not(target_os = "macos"))]
                        let matched = shortcut.matches(Modifiers::CONTROL | Modifiers::SHIFT, Code::KeyK);
                        if matched {
                            focus_main_window(app);
                        }
                    }
                })
                .build(),
        )
        .setup(|app| {
            // Register global shortcut Ctrl/Cmd + Shift + K (best effort)
            #[cfg(target_os = "macos")]
            let focus_shortcut = Shortcut::new(Some(Modifiers::SUPER | Modifiers::SHIFT), Code::KeyK);
            #[cfg(not(target_os = "macos"))]
            let focus_shortcut = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyK);
            let _ = app.global_shortcut().register(focus_shortcut);

            // Build native System Tray menu safely (each separator MUST be a unique NSMenuItem on macOS!)
            let app_handle = app.handle().clone();
            let _ = (|| -> Result<(), Box<dyn std::error::Error>> {
                let open_i = MenuItem::with_id(&app_handle, "open", "Open Kahoti", true, None::<&str>)?;
                let join_i = MenuItem::with_id(&app_handle, "join", "Snel meedoen", true, None::<&str>)?;
                let manage_i = MenuItem::with_id(&app_handle, "manage", "Quizzen beheren", true, None::<&str>)?;
                let tutorial_i = MenuItem::with_id(&app_handle, "tutorial", "Uitleg openen", true, None::<&str>)?;
                let mute_i = MenuItem::with_id(&app_handle, "mute", "Geluid aan/uit", true, None::<&str>)?;
                let settings_i = MenuItem::with_id(&app_handle, "settings", "Desktop-instellingen", true, None::<&str>)?;
                let sep1 = PredefinedMenuItem::separator(&app_handle)?;
                let sep2 = PredefinedMenuItem::separator(&app_handle)?;
                let quit_i = MenuItem::with_id(&app_handle, "quit", "Afsluiten", true, None::<&str>)?;

                let menu = Menu::with_items(
                    &app_handle,
                    &[&open_i, &sep1, &join_i, &manage_i, &tutorial_i, &mute_i, &settings_i, &sep2, &quit_i],
                )?;

                if let Some(icon) = app_handle.default_window_icon().cloned() {
                    let _ = TrayIconBuilder::new()
                        .icon(icon)
                        .menu(&menu)
                        .tooltip("Kahoti Desktop")
                        .on_menu_event(|app, event| match event.id.as_ref() {
                            "open" => focus_main_window(app),
                            "join" => {
                                focus_main_window(app);
                                let _ = app.emit("desktop-tray-action", "join");
                            }
                            "manage" => {
                                focus_main_window(app);
                                let _ = app.emit("desktop-tray-action", "manage");
                            }
                            "tutorial" => {
                                focus_main_window(app);
                                let _ = app.emit("desktop-tray-action", "tutorial");
                            }
                            "mute" => {
                                let _ = app.emit("desktop-tray-action", "mute");
                            }
                            "settings" => {
                                focus_main_window(app);
                                let _ = app.emit("desktop-tray-action", "settings");
                            }
                            "quit" => app.exit(0),
                            _ => {}
                        })
                        .on_tray_icon_event(|tray, event| {
                            if let TrayIconEvent::Click {
                                button: MouseButton::Left,
                                button_state: MouseButtonState::Up,
                                ..
                            } = event
                            {
                                focus_main_window(tray.app_handle());
                            }
                        })
                        .build(&app_handle);
                }
                Ok(())
            })();

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_app_info,
            toggle_fullscreen,
            open_beamer_window,
            save_recap_vault,
            delete_recap_vault,
            load_recap_vault,
            open_vault_folder,
            export_text_file,
            send_os_notification,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Kahoti desktop application");
}
