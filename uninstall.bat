@echo off
rem Go ENOVA khoi may chu. Mac dinh giu lai du lieu; them -RemoveData de xoa het.
chcp 65001 >nul
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0deploy\windows\uninstall.ps1" %*
set "RC=%ERRORLEVEL%"
endlocal & exit /b %RC%
