# herramientas/programar-bot.ps1 — Deja programado el arranque del bot (pedido del director el 04/12/2026):
# al iniciar sesión en este PC, 1 minuto después corre iniciar-bot.ps1 (Evolution + n8n + estado de WhatsApp).
#
#   Clic derecho → "Ejecutar con PowerShell" (pide permiso de administrador una vez).
#   Para quitarlo: Unregister-ScheduledTask -TaskName 'DC Tecnology - Iniciar bot'

$esAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $esAdmin) {
    Start-Process powershell -Verb RunAs -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-NoExit', '-File', "`"$PSCommandPath`""
    exit
}
$script = Join-Path $PSScriptRoot 'iniciar-bot.ps1'
$accion = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Minimized -File `"$script`""
$disparador = New-ScheduledTaskTrigger -AtLogOn
$disparador.Delay = 'PT1M'
$quien = New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Highest
$ajustes = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero)
Register-ScheduledTask -TaskName 'DC Tecnology - Iniciar bot' -Action $accion -Trigger $disparador -Principal $quien -Settings $ajustes -Force | Out-Null
Write-Host "`n  ✔ Listo: cada vez que entres a Windows, el bot se enciende solo (1 minuto después)." -ForegroundColor Green
Write-Host "    Tarea: 'DC Tecnology - Iniciar bot' · usuario: $([Security.Principal.WindowsIdentity]::GetCurrent().Name)`n"
