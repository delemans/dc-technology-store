# herramientas/arreglar-estados.ps1 — Un clic (09/12/2026, pedido del director):
#   1) reinicia Evolution para cargar el parche «PARCHE DC: borrar estados»
#   2) borra TODOS los estados de las últimas 24 h (pruebas y repetidos)
#   3) vuelve a publicar UNA vez lo que va del día (paquete diario)
# Clic derecho → "Ejecutar con PowerShell".

$ErrorActionPreference = 'Continue'
$raiz = Split-Path $PSScriptRoot -Parent
Set-Location $raiz
$clave = ((Get-Content (Join-Path $raiz '.env')) | Where-Object { $_ -match '^EVOLUTION_API_KEY=' } | Select-Object -First 1) -replace '^EVOLUTION_API_KEY=', ''

Write-Host "`n1) Reiniciando Evolution (WhatsApp)…" -ForegroundColor Cyan
$c = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue
if ($c) { Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue; Start-Sleep -Seconds 4 }
Start-Process powershell -ArgumentList '-NoExit', '-Command', "`$env:NODE_OPTIONS='--use-system-ca'; `$env:NODE_EXTRA_CA_CERTS='C:\evolution-api\kaspersky-ca.pem'; `$host.UI.RawUI.WindowTitle='Evolution API (no cerrar)'; Set-Location 'C:\evolution-api\evolution-api-main'; npm run start"
$estado = ''
for ($i = 0; $i -lt 60; $i++) {
    try { $estado = (Invoke-RestMethod 'http://localhost:8080/instance/connectionState/dc-bot' -Headers @{ apikey = $clave } -TimeoutSec 5).instance.state } catch { $estado = '' }
    if ($estado -eq 'open') { break }; Start-Sleep -Seconds 5
}
if ($estado -ne 'open') { Write-Host "  ✘ WhatsApp no quedó conectado ($estado). Avísale a Claude." -ForegroundColor Red; exit 1 }
Write-Host '  ✔ WhatsApp conectado' -ForegroundColor Green
Start-Sleep -Seconds 20

Write-Host "`n2) Borrando los estados de hoy (pruebas y repetidos)…" -ForegroundColor Cyan
node --use-system-ca herramientas/borrar-estados.mjs --todos

Write-Host "`n3) Publicando UNA vez lo que va del día…" -ForegroundColor Cyan
Set-Content -Path (Join-Path $raiz 'herramientas\salida\paquete-publicado.json') -Value '[]' -Encoding utf8
node --use-system-ca herramientas/paquete-diario.mjs --publicar --con-bot

Write-Host "`nListo. Desde ahora sale un estado por publicación, a su hora. Puedes cerrar esta ventana (NO la de Evolution).`n" -ForegroundColor Green
