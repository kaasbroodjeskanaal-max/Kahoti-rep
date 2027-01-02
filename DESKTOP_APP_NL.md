# Kahoti Desktop App (Rust + Tauri v2) — Handleiding

Deze map bevat de complete **native Rust desktop-app** voor **macOS, Windows en Linux** (met Tauri v2), klaar om automatisch via **GitHub Actions** te worden gebouwd en uitgebracht op **GitHub Releases**.

## Wat zit erin?
- **Zelfde app voor spelers & quizmasters** met hardware-versneld native webview (klein bestand, snel opstarten).
- **Directe live verbinding** met Supabase (geen lokale Express-server nodig op desktop).
- **Offline recap-kluis & uitleg**: eerdere recaps worden automatisch veilig in de lokale app-map van het besturingssysteem opgeslagen.
- **Native desktop-extra’s**: systeemvak-icoon (tray), tweede **Beamer-venster**, volledig scherm (`F11`), geluid dempen (`M`), snel naar voren halen (`Ctrl/Cmd+Shift+K`), native opslagvenster voor CSV-scores, OS-meldingen, single-instance en deep links (`kahoti://join?pin=123456`).
- **Automatische GitHub Releases** voor:
  - macOS Apple Silicon (M1/M2/M3/M4) — `.dmg` / `.app`
  - macOS Intel — `.dmg` / `.app`
  - Windows — `.msi` / `.exe`
  - Linux — `.AppImage` / `.deb`

## Eerste versie bouwen via GitHub
1. Push deze repository naar GitHub.
2. Maak een versietag aan en push die (of start de workflow handmatig via **Actions → Build Kahoti Desktop → Run workflow**):
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```
3. Na ongeveer 5–10 minuten staan alle kant-en-klare installers voor macOS, Windows en Linux onder **Releases** op je GitHub-pagina!

## Eerste keer openen (zonder betaald certificaat)
- **macOS:** Klik met rechtermuisknop op *Kahoti.app* → **Open** (eenmalig), of via *Systeeminstellingen → Privacy en beveiliging → Open toch*.
- **Windows:** Klik bij SmartScreen op **Meer informatie → Toch uitvoeren**.
- **Linux:** Maak de `.AppImage` uitvoerbaar (`chmod +x *.AppImage`) en start hem, of installeer de `.deb`.

## Optioneel: automatische updates activeren
1. Genereer een gratis Tauri-sleutelpaar: `npx @tauri-apps/cli@2 signer generate -w ~/.tauri/kahoti.key`
2. Zet `TAURI_SIGNING_PRIVATE_KEY` (inhoud van de private key) en `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` in je GitHub **Repository Secrets**.
3. Voeg in `src-tauri/tauri.conf.json` onder `plugins.updater` je GitHub-URL en publieke sleutel toe (`https://github.com/JOUW_NAAM/JOUW_REPO/releases/latest/download/latest.json`).
