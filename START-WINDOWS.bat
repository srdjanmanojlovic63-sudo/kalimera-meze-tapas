@echo off
chcp 65001 >nul
title RAZZIA - spelserver
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto saknas
node spel\server.mjs --open
echo.
echo   Servern har stannat.
pause
exit /b

:saknas
echo.
echo   Node.js saknas på datorn. Det behövs för att spela med andra.
echo.
echo   1. Sidan för nedladdning öppnas nu. Välj Windows och installera.
echo   2. Dubbelklicka på START-WINDOWS igen när det är klart.
echo.
echo   Vill du bara spela själv? Dubbelklicka på RAZZIA.html i stället.
echo.
start "" https://nodejs.org/en/download
pause
exit /b 1
