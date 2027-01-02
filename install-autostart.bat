@echo off
chcp 65001 >nul
echo Der Weltfahrt-Server startet jetzt automatisch, sobald du dich bei Windows anmeldest.
echo Er laeuft dann im Hintergrund und hat immer dieselbe Adresse (Tailscale Funnel).
echo.
schtasks /create /tn "Weltfahrt-Server" /tr "\"%~dp0start.bat\"" /sc onlogon /rl limited /f
if errorlevel 1 goto fail
echo.
echo Fertig. Zum Testen einmal abmelden und wieder anmelden, oder start.bat jetzt doppelklicken.
goto end
:fail
echo.
echo Das hat nicht geklappt. Rechtsklick auf diese Datei, "Als Administrator ausfuehren" versuchen.
:end
pause
