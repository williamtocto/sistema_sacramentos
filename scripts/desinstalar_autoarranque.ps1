$ErrorActionPreference = "SilentlyContinue"

$startupShortcut = Join-Path ([Environment]::GetFolderPath("Startup")) "Sistema de Sacramentos.lnk"
$desktopShortcut = Join-Path ([Environment]::GetFolderPath("Desktop")) "Sistema de Sacramentos.lnk"

if (Test-Path $startupShortcut) {
    Remove-Item -Path $startupShortcut -Force
    Write-Host "[OK] Auto-arranque de Windows eliminado: $startupShortcut" -ForegroundColor Green
} else {
    Write-Host "[INFO] No existía acceso directo en Inicio de Windows." -ForegroundColor Gray
}

$delDesk = Read-Host "¿Desea eliminar también el acceso directo del Escritorio? (S/N)"
if ($delDesk -match "^[sS]" -and (Test-Path $desktopShortcut)) {
    Remove-Item -Path $desktopShortcut -Force
    Write-Host "[OK] Acceso directo del Escritorio eliminado." -ForegroundColor Green
}
