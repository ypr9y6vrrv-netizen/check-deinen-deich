@echo off
rem Weltfahrt-Server starten: einfach doppelklicken. Am Ende steht EIN Link – den schickst du deinen Freunden.
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>&1 || (echo Node.js fehlt. Bitte von https://nodejs.org installieren ^(Version 18 oder neuer^) und neu starten. & pause & exit /b 1)
if not exist node_modules call npm install || (echo Installation fehlgeschlagen. & pause & exit /b 1)
call npm run build || (echo Der Build ist fehlgeschlagen. & pause & exit /b 1)
node server\battle-server.mjs %*
pause
