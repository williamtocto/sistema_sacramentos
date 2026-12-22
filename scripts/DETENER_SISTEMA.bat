@echo off
title Detener Sistema de Sacramentos
if exist "%ProgramFiles%\Docker\Docker\resources\bin" set "PATH=%ProgramFiles%\Docker\Docker\resources\bin;%PATH%"
cd /d "%~dp0.."
echo Deteniendo contenedores del Sistema de Sacramentos...
docker compose stop
echo.
echo [OK] Sistema detenido. Para volver a iniciarlo use el icono "Sistema de Sacramentos" en el Escritorio.
echo.
pause
