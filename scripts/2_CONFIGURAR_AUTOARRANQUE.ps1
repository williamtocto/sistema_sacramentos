$ErrorActionPreference = "Stop"

$ScriptDir = $PSScriptRoot
$ProjectRoot = Split-Path -Parent $ScriptDir
$VbsPath = Join-Path $ScriptDir "ABRIR_SISTEMA.vbs"

if (-not (Test-Path $VbsPath)) {
    Write-Host "ERROR: No se encontró $VbsPath" -ForegroundColor Red
    exit 1
}

$wsh = New-Object -ComObject WScript.Shell

# 1. Acceso directo en Inicio de Windows (se ejecuta automaticamente al encender e iniciar sesion)
$startupFolder = [Environment]::GetFolderPath("Startup")
$startupShortcutPath = Join-Path $startupFolder "Sistema de Sacramentos.lnk"
$scStartup = $wsh.CreateShortcut($startupShortcutPath)
$scStartup.TargetPath = "$env:SystemRoot\System32\wscript.exe"
$scStartup.Arguments = "`"$VbsPath`""
$scStartup.WorkingDirectory = $ProjectRoot
$scStartup.Description = "Inicia y abre automáticamente el Sistema de Sacramentos (Parroquia San Pedro de Sayausí)"
$scStartup.IconLocation = "$env:SystemRoot\System32\SHELL32.dll,14"
$scStartup.Save()

# 2. Acceso directo en el Escritorio para el usuario final
$desktopFolder = [Environment]::GetFolderPath("Desktop")
$desktopShortcutPath = Join-Path $desktopFolder "Sistema de Sacramentos.lnk"
$scDesktop = $wsh.CreateShortcut($desktopShortcutPath)
$scDesktop.TargetPath = "$env:SystemRoot\System32\wscript.exe"
$scDesktop.Arguments = "`"$VbsPath`""
$scDesktop.WorkingDirectory = $ProjectRoot
$scDesktop.Description = "Abrir Sistema Automatizado de los Sacramentos"
$scDesktop.IconLocation = "$env:SystemRoot\System32\SHELL32.dll,14"
$scDesktop.Save()

# 3. Intentar activar auto-inicio de Docker Desktop en su archivo de configuracion si existe
$dockerSettingsCandidates = @(
    (Join-Path $env:APPDATA "Docker\settings-store.json"),
    (Join-Path $env:APPDATA "Docker\settings.json")
)
$dockerAutoStartConfigured = $false
foreach ($cfgPath in $dockerSettingsCandidates) {
    if (Test-Path $cfgPath) {
        try {
            $jsonRaw = Get-Content -Path $cfgPath -Raw -Encoding UTF8
            $cfg = $jsonRaw | ConvertFrom-Json
            if ($null -ne $cfg.PSObject.Properties["AutoStart"]) {
                $cfg.AutoStart = $true
                $cfg | ConvertTo-Json -Depth 10 | Set-Content -Path $cfgPath -Encoding UTF8
                $dockerAutoStartConfigured = $true
            } elseif ($null -ne $cfg.PSObject.Properties["autoStart"]) {
                $cfg.autoStart = $true
                $cfg | ConvertTo-Json -Depth 10 | Set-Content -Path $cfgPath -Encoding UTF8
                $dockerAutoStartConfigured = $true
            }
        } catch {
            # Si Docker tiene bloqueado el archivo, iniciar_y_abrir.ps1 igualmente arranca Docker Desktop
        }
    }
}

Write-Host ""
Write-Host "[OK] Auto-arranque configurado en Windows:" -ForegroundColor Green
Write-Host "     $startupShortcutPath"
Write-Host "[OK] Acceso directo creado en el Escritorio:" -ForegroundColor Green
Write-Host "     $desktopShortcutPath"
if ($dockerAutoStartConfigured) {
    Write-Host "[OK] Inicio automático de Docker Desktop habilitado." -ForegroundColor Green
} else {
    Write-Host "[INFO] Verifique en Docker Desktop -> Settings -> General la opción:" -ForegroundColor Yellow
    Write-Host "       'Start Docker Desktop when you sign in to your computer'" -ForegroundColor Yellow
    Write-Host "       (Igualmente, el script de arranque iniciará Docker Desktop automáticamente)." -ForegroundColor Gray
}
Write-Host ""
