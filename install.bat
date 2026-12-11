@echo off
rem Cai dat ENOVA tren Windows Server (khong dung Docker, khong anh huong cac du an khac tren may).
rem Bam dup file nay, hoac chay trong cmd. Co the them tham so, vi du: install.bat -Expose
chcp 65001 >nul
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0deploy\windows\install.ps1" %*
set "RC=%ERRORLEVEL%"
endlocal & exit /b %RC%
