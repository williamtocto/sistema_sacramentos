$ErrorActionPreference = "Stop"

$ScriptDir = $PSScriptRoot
$ProjectRoot = Split-Path -Parent $ScriptDir
$HealthUrl = "http://localhost:8080/api/configuracion/parroquia"
$AppUrl = "http://localhost:8080"

$dockerBinDir = Join-Path $env:ProgramFiles "Docker\Docker\resources\bin"
if ((Test-Path $dockerBinDir) -and ($env:Path -notlike "*$dockerBinDir*")) {
    $env:Path = "$dockerBinDir;$env:Path"
}

Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "  INSTALACION Y DESPLIEGUE - SISTEMA AUTOMATIZADO DE LOS SACRAMENTOS" -ForegroundColor Cyan
Write-Host "  Parroquia Eclesiástica San Pedro de Sayausí" -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host ""

# Aviso practico si el proyecto esta dentro de OneDrive
if ($ProjectRoot -match "OneDrive") {
    Write-Host "[RECOMENDACION] El proyecto está dentro de una carpeta de OneDrive:" -ForegroundColor Yellow
    Write-Host "  $ProjectRoot" -ForegroundColor Yellow
    Write-Host "  Para el equipo definitivo de la parroquia se recomienda copiarlo a" -ForegroundColor Yellow
    Write-Host "  una ruta local (ej. C:\sistema_sacramentos) para evitar bloqueos de sincronización." -ForegroundColor Yellow
    Write-Host ""
}

# 1. Verificar Docker CLI
$dockerCmd = Get-Command docker -ErrorAction SilentlyContinue
if (-not $dockerCmd) {
    Write-Host "[ERROR] Docker Desktop no está instalado en este equipo." -ForegroundColor Red
    Write-Host ""
    $resp = Read-Host "¿Desea intentar instalar Docker Desktop ahora con winget? (S/N)"
    if ($resp -match "^[sS]") {
        Write-Host "Ejecutando: winget install -e --id Docker.DockerDesktop" -ForegroundColor Cyan
        winget install -e --id Docker.DockerDesktop
        Write-Host ""
        Write-Host "Cuando finalice la instalación, reinicie Windows si se solicita y vuelva a ejecutar este instalador." -ForegroundColor Yellow
    } else {
        Write-Host "Descárguelo desde: https://www.docker.com/products/docker-desktop/" -ForegroundColor Yellow
        Start-Process "https://www.docker.com/products/docker-desktop/"
    }
    exit 1
}

# 2. Verificar que el motor Docker este activo (o iniciarlo automaticamente)
Write-Host "[1/5] Verificando motor de Docker Desktop..." -ForegroundColor Cyan
docker info > $null 2>&1
if ($LASTEXITCODE -ne 0) {
    $candidates = @(
        (Join-Path $env:ProgramFiles "Docker\Docker\Docker Desktop.exe"),
        (Join-Path ${env:ProgramFiles(x86)} "Docker\Docker\Docker Desktop.exe"),
        (Join-Path $env:LOCALAPPDATA "Docker\Docker Desktop.exe")
    )
    $dockerExe = $null
    foreach ($c in $candidates) {
        if ($c -and (Test-Path $c)) {
            $dockerExe = $c
            break
        }
    }

    if ($dockerExe) {
        Write-Host "      Iniciando Docker Desktop..." -ForegroundColor Yellow
        Start-Process -FilePath $dockerExe
    }

    Write-Host "      Esperando a que Docker Desktop esté listo (puede tomar 30-90 segundos)..." -ForegroundColor Yellow
    $ready = $false
    for ($i = 0; $i -lt 60; $i++) {
        Start-Sleep -Seconds 3
        docker info > $null 2>&1
        if ($LASTEXITCODE -eq 0) {
            $ready = $true
            break
        }
    }
    if (-not $ready) {
        Write-Host "[ERROR] Docker Desktop no respondió a tiempo. Ábralo manualmente y vuelva a ejecutar este instalador." -ForegroundColor Red
        exit 1
    }
}
Write-Host "      Docker Desktop listo." -ForegroundColor Green

# 3. Construir y levantar contenedores (PostgreSQL + Backend + Frontend Nginx)
Write-Host ""
Write-Host "[2/5] Construyendo y desplegando contenedores (primera vez tarda unos minutos)..." -ForegroundColor Cyan
Push-Location $ProjectRoot
try {
    docker compose up -d --build
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] Falló 'docker compose up -d --build'. Revise los mensajes anteriores." -ForegroundColor Red
        exit 1
    }
} finally {
    Pop-Location
}

# 4. Esperar a que Backend (migraciones + seed) y Frontend respondan HTTP 200
Write-Host ""
Write-Host "[3/5] Esperando migraciones de base de datos y arranque de servicios..." -ForegroundColor Cyan
$appOk = $false
for ($i = 0; $i -lt 60; $i++) {
    try {
        $r = Invoke-WebRequest -Uri $HealthUrl -UseBasicParsing -TimeoutSec 3
        if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 400) {
            $appOk = $true
            break
        }
    } catch {}
    Start-Sleep -Seconds 2
}

if (-not $appOk) {
    Write-Host "[ERROR] El sistema no respondió en $HealthUrl." -ForegroundColor Red
    Write-Host "        Puede revisar logs con: docker compose logs -f" -ForegroundColor Yellow
    exit 1
}
Write-Host "      Base de datos, Backend API y Frontend operativos." -ForegroundColor Green

# 5. Importacion opcional del archivo historico Excel (idempotente)
Write-Host ""
$excelPath = Join-Path $ProjectRoot "Sacramentos_Exportacion.xlsx"
if (Test-Path $excelPath) {
    Write-Host "[4/5] Se detectó el archivo histórico Sacramentos_Exportacion.xlsx." -ForegroundColor Cyan
    $imp = Read-Host "      ¿Desea importar/sincronizar los registros históricos de FoxPro ahora? (S/N)"
    if ($imp -match "^[sS]") {
        Write-Host "      Copiando Excel al contenedor e importando registros (no duplica existentes)..." -ForegroundColor Yellow
        docker cp "$excelPath" "sacramentos_backend:/tmp/Sacramentos_Exportacion.xlsx"
        docker exec sacramentos_backend node dist/prisma/import-excel.js /tmp/Sacramentos_Exportacion.xlsx
        docker exec sacramentos_backend rm -f /tmp/Sacramentos_Exportacion.xlsx > $null 2>&1
    } else {
        Write-Host "      Importación histórica omitida (puede ejecutarla luego si lo desea)." -ForegroundColor Gray
    }
} else {
    Write-Host "[4/5] No se encontró Sacramentos_Exportacion.xlsx en la raíz; continuando." -ForegroundColor Gray
}

# 6. Configurar arranque automatico de Windows + acceso directo en Escritorio
Write-Host ""
Write-Host "[5/5] Configurando arranque automático al encender Windows y acceso directo..." -ForegroundColor Cyan
& (Join-Path $ScriptDir "2_CONFIGURAR_AUTOARRANQUE.ps1")

# Mostrar IP local por si desean acceder desde otra computadora en la misma red
$lanIp = $null
try {
    $lanIp = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
        Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" -and $_.InterfaceAlias -notmatch "vEthernet|WSL|Docker|Loopback" } |
        Select-Object -First 1 -ExpandProperty IPAddress)
} catch {}

Write-Host "======================================================================" -ForegroundColor Green
Write-Host "  DESPLIEGUE COMPLETADO EXITOSAMENTE" -ForegroundColor Green
Write-Host "======================================================================" -ForegroundColor Green
Write-Host "  Acceso local:  $AppUrl" -ForegroundColor White
if ($lanIp) {
    Write-Host "  Red parroquial: http://${lanIp}:8080" -ForegroundColor White
}
Write-Host "  API Backend:   http://localhost:3000/api" -ForegroundColor Gray
Write-Host ""
Write-Host "  A partir de ahora, al apagar y volver a encender la PC, el sistema" -ForegroundColor White
Write-Host "  se levantará y abrirá automáticamente." -ForegroundColor White
Write-Host "======================================================================" -ForegroundColor Green
Write-Host ""

Start-Process $AppUrl
