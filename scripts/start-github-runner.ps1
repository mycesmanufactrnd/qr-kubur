# Starts the already-configured GitHub Actions self-hosted runner on the production server, so the
# "Deploy" workflow (.github/workflows/main.yml, push to "live") can run. Run it ON THE SERVER:
#
#   powershell -ExecutionPolicy Bypass -File .\scripts\start-github-runner.ps1
#   powershell -ExecutionPolicy Bypass -File .\scripts\start-github-runner.ps1 -RunnerDir D:\actions-runner
#
# - Runner installed as a Windows service -> sets it to start automatically and starts it
#   (needs PowerShell "Run as administrator").
# - No service (configured without "run as service") -> starts run.cmd in $RunnerDir. That runs
#   only while the window stays open.
param(
    # folder where the runner was configured (it contains run.cmd and config.cmd)
    [string]$RunnerDir = "C:\actions-runner"
)

$service = Get-Service -Name "actions.runner.*" -ErrorAction SilentlyContinue | Select-Object -First 1

if ($service) {
    $isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
        [Security.Principal.WindowsBuiltInRole]::Administrator)
    if (-not $isAdmin) {
        Write-Host "Found runner service $($service.Name) - open PowerShell as Administrator to start it." -ForegroundColor Red
        exit 1
    }
    Set-Service -Name $service.Name -StartupType Automatic
    if ($service.Status -ne "Running") { Start-Service -Name $service.Name }
    Start-Sleep -Seconds 3
    $status = (Get-Service -Name $service.Name).Status
    Write-Host "Runner service $($service.Name): $status (starts automatically after reboot)." -ForegroundColor Green
    Write-Host "GitHub -> Settings -> Actions -> Runners should show it as Idle within a minute."
    exit 0
}

$runCmd = Join-Path $RunnerDir "run.cmd"
if (-not (Test-Path $runCmd)) {
    Write-Host "No runner service and no $runCmd. Pass the folder you configured it in, e.g. -RunnerDir D:\actions-runner" -ForegroundColor Red
    exit 1
}

Write-Host "No runner service installed - starting $runCmd (keep this window open; Ctrl+C stops it)." -ForegroundColor Yellow
Write-Host "To have it start by itself after reboots, configure it as a service: in $RunnerDir run" -ForegroundColor Yellow
Write-Host "  .\config.cmd remove   then   .\config.cmd   and answer Y to 'run the runner as service'." -ForegroundColor Yellow
Set-Location $RunnerDir
& $runCmd
