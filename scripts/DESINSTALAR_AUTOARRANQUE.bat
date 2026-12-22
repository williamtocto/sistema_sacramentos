@echo off
title Quitar Auto-Arranque - Sistema de Sacramentos
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0desinstalar_autoarranque.ps1"
echo.
pause
