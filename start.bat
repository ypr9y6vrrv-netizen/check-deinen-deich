@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo Weltfahrt-Server wird gestartet ...
echo.

where node >nul 2>nul
if errorlevel 1 goto nonode

if exist node_modules goto build
echo Erster Start: Pakete werden installiert, das dauert einen Moment ...
call npm install
if errorlevel 1 goto fail

:build
echo Spiel wird gebaut ...
call npm run build
if errorlevel 1 goto fail

echo.
echo Server laeuft. Den Link, der gleich erscheint, an deine Freunde schicken.
echo Zum Beenden dieses Fenster schliessen oder Strg+C druecken.
echo.
node server\battle-server.mjs --funnel %*
goto end

:nonode
echo Node.js fehlt. Bitte von https://nodejs.org installieren (Version 18 oder neuer) und danach dieses Fenster neu oeffnen.
goto end

:fail
echo.
echo Es ist ein Fehler aufgetreten (siehe Meldung oben).

:end
pause
