[CmdletBinding()]
param()

$ErrorActionPreference = 'Continue'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path

Write-Host '===== NETOINFO - AMBIENTE LOCAL =====' -ForegroundColor Cyan
Write-Host "Projeto: $projectRoot"
Write-Host "Data: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"

$commands = @('git','dotnet','node','npm.cmd','psql')
foreach ($name in $commands) {
    $command = Get-Command $name -ErrorAction SilentlyContinue
    if ($command) {
        $version = switch ($name) {
            'git' { & git --version }
            'dotnet' { & dotnet --version }
            'node' { & node --version }
            'npm.cmd' { & npm.cmd --version }
            'psql' { & psql --version }
        }
        Write-Host ("{0}: {1}" -f $name,$version)
    } else {
        Write-Host ("{0}: nao encontrado" -f $name) -ForegroundColor Yellow
    }
}

Write-Host "`n===== POSTGRESQL =====" -ForegroundColor Cyan
Get-Service -Name 'postgresql-x64-17' -ErrorAction SilentlyContinue |
    Select-Object Name,Status,StartType | Format-Table -AutoSize

Write-Host "`n===== ARMAZENAMENTO =====" -ForegroundColor Cyan
Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' |
    Select-Object DeviceID,
        @{Name='TotalGB';Expression={[math]::Round($_.Size / 1GB,1)}},
        @{Name='LivreGB';Expression={[math]::Round($_.FreeSpace / 1GB,1)}} |
    Format-Table -AutoSize

Write-Host "`n===== GIT =====" -ForegroundColor Cyan
Push-Location $projectRoot
try { git status --short --branch } finally { Pop-Location }

Write-Host "`nNenhum segredo, User Secret ou connection string foi consultado."
