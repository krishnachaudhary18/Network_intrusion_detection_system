<#
.SYNOPSIS
    Stops all local Polaris NIDS services by closing processes on ports 8000, 3001, and 5173.
#>

Write-Host "Stopping Polaris NIDS services on ports 8000, 3001, and 5173..." -ForegroundColor Yellow

$ports = @(8000, 3001, 5173)

foreach ($port in $ports) {
    $processes = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($pidNum in $processes) {
        if ($pidNum -and $pidNum -ne 0) {
            try {
                Stop-Process -Id $pidNum -Force -ErrorAction SilentlyContinue
                Write-Host "  Terminated process $pidNum on port $port" -ForegroundColor Green
            } catch {
                Write-Host "  Could not stop process $pidNum: $_" -ForegroundColor Red
            }
        }
    }
}

Write-Host "All Polaris NIDS services stopped." -ForegroundColor Green
