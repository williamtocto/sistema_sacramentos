@echo off
setlocal
title Respaldo de Base de Datos - Sistema de Sacramentos
if exist "%ProgramFiles%\Docker\Docker\resources\bin" set "PATH=%ProgramFiles%\Docker\Docker\resources\bin;%PATH%"

cd /d "%~dp0.."
if not exist "backups" mkdir "backups"

for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd_HHmmss"') do set FECHA=%%i
set ARCHIVO=backups\sacramentos_%FECHA%.sql

echo Generando respaldo de PostgreSQL en %ARCHIVO% ...
docker exec sacramentos_db pg_dump -U postgres -d sacramentos_db --clean --if-exists > "%ARCHIVO%"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo [OK] Respaldo creado correctamente:
    echo      %CD%\%ARCHIVO%
    echo.
    echo Consejo: copie este archivo periodicamente a una memoria USB o OneDrive.
) else (
    echo.
    echo [ERROR] No se pudo generar el respaldo. Verifique que Docker y la BD esten activos.
    if exist "%ARCHIVO%" del "%ARCHIVO%"
)
echo.
pause
