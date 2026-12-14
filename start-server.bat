@echo off
rem Startet den Battle-Server (Freunde, Open World, Rennen). Doppelklick genügt.
rem Aufruf mit Modus: start-server.bat 1   (WLAN/Tailscale)  |  2 (Internet, Cloudflare)  |  3 (Internet, Tailscale Funnel)
chcp 65001 >nul
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  echo Node.js fehlt. Bitte von https://nodejs.org installieren ^(Version 18 oder neuer^) und dieses Fenster neu starten.
  pause & exit /b 1
)

if not exist node_modules (
  echo Erster Start: Pakete werden installiert ...
  call npm install || (echo npm install ist fehlgeschlagen. & pause & exit /b 1)
)

echo Spiel wird gebaut ...
call npm run build || (echo Der Build ist fehlgeschlagen. & pause & exit /b 1)

set "MODUS=%~1"
if "%MODUS%"=="" (
  echo.
  echo Wie sollen deine Freunde verbinden?
  echo   1 = im selben WLAN oder ueber Tailscale ^(Standard^)
  echo   2 = ueber das Internet ^(Cloudflare-Tunnel, kein Konto noetig^)
  echo   3 = ueber das Internet ^(Tailscale Funnel, feste Adresse^)
  set /p MODUS=Auswahl [1]: 
)

if "%MODUS%"=="2" (
  node server\battle-server.mjs --tunnel
) else if "%MODUS%"=="3" (
  node server\battle-server.mjs --funnel
) else (
  node server\battle-server.mjs
)
echo.
echo Der Server ist beendet.
pause
