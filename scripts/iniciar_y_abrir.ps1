param(
    [string]$AppUrl = "http://localhost:8080",
    [string]$HealthUrl = "http://localhost:8080/api/configuracion/parroquia",
    [int]$DockerTimeoutSec = 180,
    [int]$AppTimeoutSec = 120
)

$ErrorActionPreference = "SilentlyContinue"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$LogFile = Join-Path $PSScriptRoot "inicio.log"

$dockerBinDir = Join-Path $env:ProgramFiles "Docker\Docker\resources\bin"
if ((Test-Path $dockerBinDir) -and ($env:Path -notlike "*$dockerBinDir*")) {
    $env:Path = "$dockerBinDir;$env:Path"
}

function Write-Log {
    param([string]$Mensaje)
    $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Add-Content -Path $LogFile -Value "[$ts] $Mensaje" -Encoding UTF8
}

function Test-AppReady {
    param([string]$Url, [int]$Timeout = 2)
    try {
        $resp = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec $Timeout
        return ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 400)
    } catch {
        return $false
    }
}

function Test-DockerEngine {
    try {
        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = "docker"
        $psi.Arguments = "info"
        $psi.RedirectStandardOutput = $true
        $psi.RedirectStandardError = $true
        $psi.UseShellExecute = $false
        $psi.CreateNoWindow = $true
        $proc = [System.Diagnostics.Process]::Start($psi)
        $finished = $proc.WaitForExit(5000)
        if (-not $finished) {
            try { $proc.Kill() } catch {}
            return $false
        }
        return ($proc.ExitCode -eq 0)
    } catch {
        return $false
    }
}

function Find-DockerDesktopExe {
    $candidates = @(
        (Join-Path $env:ProgramFiles "Docker\Docker\Docker Desktop.exe"),
        (Join-Path ${env:ProgramFiles(x86)} "Docker\Docker\Docker Desktop.exe"),
        (Join-Path $env:LOCALAPPDATA "Docker\Docker Desktop.exe")
    )
    foreach ($p in $candidates) {
        if ($p -and (Test-Path $p)) {
            return $p
        }
    }
    return $null
}

Write-Log "=== Inicio de lanzador automatico ==="

# 1. Ruta rapida: si el sistema ya esta respondiendo, abrir inmediatamente el navegador
if (Test-AppReady -Url $HealthUrl -Timeout 2) {
    Write-Log "Sistema ya disponible. Abriendo $AppUrl"
    Start-Process $AppUrl
    exit 0
}

# 2. Mostrar ventana de estado amigable (sin consola negra)
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

$form = New-Object System.Windows.Forms.Form
$form.Text = "Sistema de Sacramentos - Sayausí"
$form.Size = New-Object System.Drawing.Size(440, 170)
$form.StartPosition = "CenterScreen"
$form.FormBorderStyle = "FixedDialog"
$form.MaximizeBox = $false
$form.MinimizeBox = $false
$form.ControlBox = $false
$form.TopMost = $true
$form.BackColor = [System.Drawing.Color]::White

$lblTitle = New-Object System.Windows.Forms.Label
$lblTitle.Text = "Parroquia San Pedro de Sayausí"
$lblTitle.Font = New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Bold)
$lblTitle.ForeColor = [System.Drawing.Color]::FromArgb(30, 58, 95)
$lblTitle.AutoSize = $false
$lblTitle.Size = New-Object System.Drawing.Size(400, 28)
$lblTitle.Location = New-Object System.Drawing.Point(20, 16)
$form.Controls.Add($lblTitle)

$lblStatus = New-Object System.Windows.Forms.Label
$lblStatus.Text = "Iniciando Sistema de Sacramentos, por favor espere..."
$lblStatus.Font = New-Object System.Drawing.Font("Segoe UI", 9.5)
$lblStatus.ForeColor = [System.Drawing.Color]::FromArgb(71, 85, 105)
$lblStatus.AutoSize = $false
$lblStatus.Size = New-Object System.Drawing.Size(400, 36)
$lblStatus.Location = New-Object System.Drawing.Point(20, 48)
$form.Controls.Add($lblStatus)

$progress = New-Object System.Windows.Forms.ProgressBar
$progress.Style = "Marquee"
$progress.MarqueeAnimationSpeed = 30
$progress.Size = New-Object System.Drawing.Size(390, 18)
$progress.Location = New-Object System.Drawing.Point(20, 96)
$form.Controls.Add($progress)

function Update-Splash {
    param([string]$Text)
    $lblStatus.Text = $Text
    [System.Windows.Forms.Application]::DoEvents()
}

function Wait-WithEvents {
    param([int]$Seconds)
    $end = (Get-Date).AddSeconds($Seconds)
    while ((Get-Date) -lt $end) {
        [System.Windows.Forms.Application]::DoEvents()
        Start-Sleep -Milliseconds 150
    }
}

$form.Show()
[System.Windows.Forms.Application]::DoEvents()

try {
    # 3. Asegurar que Docker Desktop este ejecutandose
    if (-not (Test-DockerEngine)) {
        $dockerExe = Find-DockerDesktopExe
        if (-not $dockerExe) {
            $form.Close()
            Write-Log "ERROR: Docker Desktop no encontrado."
            [System.Windows.Forms.MessageBox]::Show(
                "No se encontró Docker Desktop instalado en este equipo.`n`nPor favor instale Docker Desktop y ejecute primero 1_INSTALAR_Y_DESPLEGAR.bat.",
                "Sistema de Sacramentos",
                [System.Windows.Forms.MessageBoxButtons]::OK,
                [System.Windows.Forms.MessageBoxIcon]::Error
            ) | Out-Null
            exit 1
        }

        $dockerProc = Get-Process -Name "Docker Desktop" -ErrorAction SilentlyContinue
        if (-not $dockerProc) {
            Update-Splash "Iniciando Docker Desktop (esto puede tardar unos segundos)..."
            Write-Log "Lanzando Docker Desktop: $dockerExe"
            Start-Process -FilePath $dockerExe
        } else {
            Update-Splash "Esperando a que Docker Desktop termine de iniciar..."
        }

        $deadline = (Get-Date).AddSeconds($DockerTimeoutSec)
        while (-not (Test-DockerEngine)) {
            if ((Get-Date) -gt $deadline) {
                $form.Close()
                Write-Log "ERROR: Timeout esperando motor Docker."
                [System.Windows.Forms.MessageBox]::Show(
                    "Docker Desktop tardó demasiado en iniciar.`n`nEspere un momento a que el icono de Docker aparezca listo en la barra de tareas y vuelva a abrir 'Sistema de Sacramentos'.",
                    "Sistema de Sacramentos",
                    [System.Windows.Forms.MessageBoxButtons]::OK,
                    [System.Windows.Forms.MessageBoxIcon]::Warning
                ) | Out-Null
                exit 1
            }
            Update-Splash "Preparando el motor de base de datos y servicios (Docker)..."
            Wait-WithEvents -Seconds 2
        }
        Write-Log "Motor Docker listo."
    }

    # 4. Asegurar que los contenedores esten levantados
    if (-not (Test-AppReady -Url $HealthUrl -Timeout 2)) {
        Update-Splash "Levantando base de datos, servidor y aplicación web..."
        Write-Log "Ejecutando docker compose up -d en $ProjectRoot"

        $psiUp = New-Object System.Diagnostics.ProcessStartInfo
        $psiUp.FileName = "docker"
        $psiUp.Arguments = "compose up -d"
        $psiUp.WorkingDirectory = $ProjectRoot
        $psiUp.RedirectStandardOutput = $true
        $psiUp.RedirectStandardError = $true
        $psiUp.UseShellExecute = $false
        $psiUp.CreateNoWindow = $true

        $procUp = [System.Diagnostics.Process]::Start($psiUp)
        while (-not $procUp.HasExited) {
            [System.Windows.Forms.Application]::DoEvents()
            Start-Sleep -Milliseconds 200
        }
        $upErr = $procUp.StandardError.ReadToEnd()
        Write-Log "docker compose up -d finalizo con codigo $($procUp.ExitCode)"
        if ($procUp.ExitCode -ne 0) {
            Write-Log "Error compose: $upErr"
        }
    }

    # 5. Esperar hasta que la API y el frontend respondan HTTP 200
    Update-Splash "Verificando conexión con el Sistema de Sacramentos..."
    $appDeadline = (Get-Date).AddSeconds($AppTimeoutSec)
    while (-not (Test-AppReady -Url $HealthUrl -Timeout 3)) {
        if ((Get-Date) -gt $appDeadline) {
            $form.Close()
            Write-Log "ERROR: Timeout esperando respuesta HTTP en $HealthUrl"
            [System.Windows.Forms.MessageBox]::Show(
                "Los servicios están iniciando pero aún no responden en $AppUrl.`n`nPuede revisar el archivo scripts\inicio.log o intentar abrir nuevamente en unos segundos.",
                "Sistema de Sacramentos",
                [System.Windows.Forms.MessageBoxButtons]::OK,
                [System.Windows.Forms.MessageBoxIcon]::Warning
            ) | Out-Null
            exit 1
        }
        Wait-WithEvents -Seconds 2
    }

    Write-Log "Sistema operativo. Abriendo navegador en $AppUrl"
    $form.Close()
    Start-Process $AppUrl
    exit 0
} catch {
    $form.Close()
    Write-Log "EXCEPCION: $($_.Exception.Message)"
    [System.Windows.Forms.MessageBox]::Show(
        "Ocurrió un error al iniciar el sistema:`n$($_.Exception.Message)",
        "Sistema de Sacramentos",
        [System.Windows.Forms.MessageBoxButtons]::OK,
        [System.Windows.Forms.MessageBoxIcon]::Error
    ) | Out-Null
    exit 1
}
