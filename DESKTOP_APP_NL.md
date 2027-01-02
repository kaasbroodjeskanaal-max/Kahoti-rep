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

## Eerste keer openen (zonder betaald Apple-certificaat)
- **macOS:**
  - Nieuwe builds zijn volledig **ad-hoc ondertekend** (`signingIdentity: "-"`, `hardenedRuntime: false`). Daardoor krijg je de normale melding **"Apple kan niet controleren of Kahoti vrij is van malware"** (die je wél kunt negeren) in plaats van *"beschadigd"*.
  - Openen: sleep **Kahoti.app** naar **Programma's**, probeer hem te openen, ga naar **Systeeminstellingen → Privacy en beveiliging** en klik op **Open toch**.
  - Heb je nog een oudere download waarbij macOS wel *"beschadigd"* zegt? Voer dan eenmalig in Terminal uit:
    ```bash
    xattr -cr /Applications/Kahoti.app
    ```
- **Windows:** Klik bij SmartScreen op **Meer informatie → Toch uitvoeren**.
- **Linux:** Maak de `.AppImage` uitvoerbaar (`chmod +x *.AppImage`) en start hem, of installeer de `.deb`.

## Optioneel: macOS-waarschuwing volledig verwijderen (Apple Developer ID)
Om ook de malware-melding voor iedereen te laten verdwijnen heb je een betaald Apple Developer-account ($99/jaar) nodig. Zet dan `"hardenedRuntime": true` in `src-tauri/tauri.conf.json`, haal de `#`-commentaarregels bij `APPLE_*` weg in `.github/workflows/release-desktop.yml` (en verwijder de regel `APPLE_SIGNING_IDENTITY: "-"`), en vul deze GitHub **Repository Secrets** in:
- `APPLE_CERTIFICATE` (base64 van je `.p12` Developer ID Application-certificaat)
- `APPLE_CERTIFICATE_PASSWORD` (wachtwoord van de `.p12`)
- `APPLE_SIGNING_IDENTITY` (bijv. `Developer ID Application: Jouw Naam (TEAMID)`)
- `APPLE_ID` (je Apple ID e-mailadres)
- `APPLE_PASSWORD` (app-specifiek wachtwoord van Apple)
- `APPLE_TEAM_ID` (je 10-tekens Apple Team ID)

## Optioneel: automatische updates activeren
1. Genereer een gratis Tauri-sleutelpaar: `npx @tauri-apps/cli@2 signer generate -w ~/.tauri/kahoti.key`
2. Zet `TAURI_SIGNING_PRIVATE_KEY` (inhoud van de private key) en `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` in je GitHub **Repository Secrets**.
3. Voeg in `src-tauri/tauri.conf.json` onder `plugins.updater` je GitHub-URL en publieke sleutel toe (`https://github.com/JOUW_NAAM/JOUW_REPO/releases/latest/download/latest.json`).
