[CmdletBinding()]
param(
    [ValidateSet('Release','Debug')][string]$Configuration = 'Release',
    [switch]$SkipWeb,
    [switch]$SkipMobile,
    [switch]$SkipAgent,
    [switch]$SkipGitChecks
)
$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$runDirectory = Join-Path $env:LOCALAPPDATA "NetoInfo\quality-reports\$timestamp"
New-Item -ItemType Directory -Path $runDirectory -Force | Out-Null
$script:results = New-Object 'System.Collections.Generic.List[object]'

function Invoke-QualityStep {
    param(
        [string]$Name,
        [string]$Command,
        [string[]]$Arguments,
        [string]$WorkingDirectory,
        [int]$TimeoutSeconds = 900
    )
    $safeName = $Name -replace '[^a-zA-Z0-9_-]','-'
    $logPath = Join-Path $runDirectory "$safeName.log"
    $outPath = Join-Path $runDirectory "$safeName.stdout.tmp"
    $errPath = Join-Path $runDirectory "$safeName.stderr.tmp"
    $started = Get-Date
    $exitCode = 1
    $message = ''
    $process = $null
    Write-Host "`n===== $Name =====" -ForegroundColor Cyan
    try {
        $resolved = Get-Command $Command -ErrorAction Stop
        $quotedArgs = @($Arguments | ForEach-Object { '"' + ($_ -replace '"','\"') + '"' }) -join ' '
        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.UseShellExecute = $false
        $psi.CreateNoWindow = $true
        $psi.EnvironmentVariables['CI'] = '1'
        $psi.EnvironmentVariables['npm_config_yes'] = 'true'
        $psi.EnvironmentVariables['npm_config_audit'] = 'false'
        $psi.EnvironmentVariables['npm_config_fund'] = 'false'
        $psi.WorkingDirectory = $WorkingDirectory
        $psi.RedirectStandardOutput = $true
        $psi.RedirectStandardError = $true
        if ($resolved.Source -match '\.(cmd|bat)$') {
            $psi.FileName = $env:ComSpec
            $psi.Arguments = '/d /s /c ""' + $resolved.Source + '" ' + $quotedArgs + '"'
        } else {
            $psi.FileName = $resolved.Source
            $psi.Arguments = $quotedArgs
        }
        $process = New-Object System.Diagnostics.Process
        $process.StartInfo = $psi
        if (-not $process.Start()) { throw 'Nao foi possivel iniciar o processo.' }
        $stdoutTask = $process.StandardOutput.ReadToEndAsync()
        $stderrTask = $process.StandardError.ReadToEndAsync()
        $timer = [Diagnostics.Stopwatch]::StartNew()
        while (-not $process.WaitForExit(1000)) {
            if ($timer.Elapsed.TotalSeconds -ge $TimeoutSeconds) {
                & taskkill.exe /PID $process.Id /T /F 2>$null | Out-Null
                $process.WaitForExit()
                $exitCode = 124
                $message = "Tempo limite excedido: $TimeoutSeconds segundos."
                break
            }
            if (($timer.ElapsedMilliseconds % 10000) -lt 1000) {
                Write-Host "Em execucao: $Name - $([int]$timer.Elapsed.TotalSeconds)s" -ForegroundColor DarkGray
            }
        }
        if ($exitCode -ne 124) { $exitCode = $process.ExitCode }
        $stdout = $stdoutTask.Result
        $stderr = $stderrTask.Result
        Set-Content -LiteralPath $outPath -Value $stdout -Encoding UTF8
        Set-Content -LiteralPath $errPath -Value $stderr -Encoding UTF8
        @($stdout.TrimEnd(),$stderr.TrimEnd()) -join "`r`n" | Set-Content -LiteralPath $logPath -Encoding UTF8
        if ($stdout) { Write-Host $stdout.TrimEnd() }
        if ($stderr) { Write-Host $stderr.TrimEnd() }
        if ($exitCode -ne 0 -and -not $message) { $message = "Processo terminou com codigo $exitCode." }
    } catch {
        $exitCode = 1
        $message = $_.Exception.Message
        $message | Set-Content -LiteralPath $logPath -Encoding UTF8
        Write-Host $message -ForegroundColor Red
    } finally {
        if ($process) {
            try { $process.Dispose() } catch {}
            $process = $null
        }
        Remove-Item -LiteralPath @($outPath,$errPath) -Force -ErrorAction SilentlyContinue
    }
    $status = if ($exitCode -eq 0) { 'PASS' } else { 'FAIL' }
    $duration = [math]::Round(((Get-Date)-$started).TotalSeconds,1)
    $script:results.Add([pscustomobject]@{
        Name=$Name; Status=$status; ExitCode=$exitCode
        DurationSeconds=$duration; Log=$logPath; Message=$message
    }) | Out-Null
    if ($status -eq 'PASS') {
        Write-Host "APROVADO: $Name ($duration s)" -ForegroundColor Green
    } else {
        Write-Host "FALHOU: $Name - $message" -ForegroundColor Red
    }
}

function Add-SkippedStep {
    param([string]$Name,[string]$Reason)
    $script:results.Add([pscustomobject]@{
        Name=$Name; Status='SKIPPED'; ExitCode=2
        DurationSeconds=0; Log=''; Message=$Reason
    }) | Out-Null
    Write-Host "IGNORADO: $Name - $Reason" -ForegroundColor Yellow
}

try {
    $api = Join-Path $projectRoot 'services\api\NetoInfo.Api\NetoInfo.Api.csproj'
    $tests = Join-Path $projectRoot 'tests\NetoInfo.Api.UnitTests\NetoInfo.Api.UnitTests.csproj'
    $agent = Join-Path $projectRoot 'agents\windows\NetoInfo.Agent\NetoInfo.Agent.csproj'
    $web = Join-Path $projectRoot 'apps\web'
    $mobile = Join-Path $projectRoot 'apps\mobile'

    Invoke-QualityStep 'API Build' 'dotnet' @('build',$api,'--configuration',$Configuration) $projectRoot
    if (Test-Path $tests) {
        Invoke-QualityStep 'API Unit Tests' 'dotnet' @('test',$tests,'--configuration',$Configuration) $projectRoot
    } else { Add-SkippedStep 'API Unit Tests' "Projeto nao encontrado: $tests" }

    if (-not $SkipAgent) {
        if (Test-Path $agent) {
            Invoke-QualityStep 'Windows Agent Build' 'dotnet' @('build',$agent,'--configuration',$Configuration) $projectRoot
        } else { Add-SkippedStep 'Windows Agent Build' 'Projeto nao encontrado.' }
    } else { Add-SkippedStep 'Windows Agent Build' 'Ignorado por parametro de exclusao.' }

    if (-not $SkipWeb) {
        if (Test-Path (Join-Path $web 'package-lock.json')) {
            Invoke-QualityStep 'Web npm ci' 'npm.cmd' @('ci') $web
            if ($script:results[$script:results.Count-1].Status -eq 'PASS') {
                Invoke-QualityStep 'Web Production Build' 'npm.cmd' @('run','build') $web
            } else { Add-SkippedStep 'Web Production Build' 'npm ci falhou.' }
        } else { Add-SkippedStep 'Web' 'Lockfile nao encontrado.' }
    } else { Add-SkippedStep 'Web' 'Ignorado por parametro de exclusao.' }

    if (-not $SkipMobile) {
        if (Test-Path (Join-Path $mobile 'package-lock.json')) {
            Invoke-QualityStep 'Mobile npm ci' 'npm.cmd' @('ci') $mobile
            if ($script:results[$script:results.Count-1].Status -eq 'PASS') {
                Invoke-QualityStep 'Mobile TypeScript' 'npx.cmd' @('--yes','tsc','--project','tsconfig.json','--noEmit') $mobile 300
                if ($script:results[$script:results.Count-1].Status -eq 'PASS') {
                    Invoke-QualityStep 'Mobile Expo Doctor' 'npx.cmd' @('--yes','expo-doctor@1.21.9') $mobile 300
                    if ($script:results[$script:results.Count-1].Status -eq 'PASS') {
                        $expoOutput = Join-Path $env:TEMP "NetoInfo-Expo-Validation-$timestamp"
                        Invoke-QualityStep 'Mobile Expo Export' 'npx.cmd' @('--yes','expo','export','--platform','all','--output-dir',$expoOutput) $mobile
                    } else {
                        Add-SkippedStep 'Mobile Expo Export' 'Expo Doctor falhou.'
                    }
                } else {
                    Add-SkippedStep 'Mobile Expo Doctor' 'TypeScript falhou.'
                    Add-SkippedStep 'Mobile Expo Export' 'TypeScript falhou.'
                }
            } else {
                Add-SkippedStep 'Mobile TypeScript' 'npm ci falhou.'
                Add-SkippedStep 'Mobile Expo Doctor' 'npm ci falhou.'
                Add-SkippedStep 'Mobile Expo Export' 'npm ci falhou.'
            }
        } else { Add-SkippedStep 'Mobile' 'Lockfile nao encontrado.' }
    } else { Add-SkippedStep 'Mobile' 'Ignorado por parametro de exclusao.' }
    if (-not $SkipGitChecks) {
        Invoke-QualityStep 'Git Diff Check' 'git' @('diff','--check') $projectRoot
    } else { Add-SkippedStep 'Git Diff Check' 'Ignorado por parametro de exclusao.' }
} catch {
    $fatal = $_.Exception.Message
    Write-Host "ERRO INTERNO DO ORQUESTRADOR: $fatal" -ForegroundColor Red
    $script:results.Add([pscustomobject]@{
        Name='Orchestrator'; Status='FAIL'; ExitCode=1
        DurationSeconds=0; Log=''; Message=$fatal
    }) | Out-Null
}

$passed = @($script:results | Where-Object Status -eq 'PASS').Count
$failed = @($script:results | Where-Object Status -eq 'FAIL').Count
$skipped = @($script:results | Where-Object Status -eq 'SKIPPED').Count
$report = [pscustomobject]@{
    Project='NetoInfo Platform'; Timestamp=(Get-Date).ToString('o')
    Configuration=$Configuration; ProjectRoot=$projectRoot
    Passed=$passed; Failed=$failed; Skipped=$skipped
    Results=[object[]]$script:results.ToArray()
}
$jsonPath = Join-Path $runDirectory 'report.json'
$markdownPath = Join-Path $runDirectory 'report.md'
$report | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $jsonPath -Encoding UTF8
$markdown = @(
    '# NetoInfo - Relatorio de Qualidade','',
    "Data: $($report.Timestamp)",
    "Configuracao: $Configuration",
    "Aprovados: $passed | Falhas: $failed | Ignorados: $skipped",'',
    '| Etapa | Resultado | Duracao (s) | Log |',
    '|---|---|---:|---|'
)
foreach ($item in $script:results) {
    $markdown += "| $($item.Name) | $($item.Status) | $($item.DurationSeconds) | $($item.Log) |"
}
$markdown | Set-Content -LiteralPath $markdownPath -Encoding UTF8
Write-Host "`n===== RESULTADO FINAL =====" -ForegroundColor Cyan
Write-Host "Aprovados: $passed | Falhas: $failed | Ignorados: $skipped"
Write-Host "Relatorio: $markdownPath"
Write-Host "JSON: $jsonPath"
if ($failed -gt 0) { exit 1 }
exit 0
