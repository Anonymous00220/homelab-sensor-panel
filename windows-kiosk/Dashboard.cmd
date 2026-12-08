@echo off
rem Put this file in your Startup folder:
rem   %APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup
rem It runs start-dashboard.ps1 (saved in your user folder) at every login.
start "" /min powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "%USERPROFILE%\start-dashboard.ps1"
