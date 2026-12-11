Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$RepoRoot   = "C:\NetoInfo_Plataforma_Fundacao_v0.1.0\NetoInfo_Plataforma"
$StatusDoc  = Join-Path $RepoRoot "docs\PROJECT-STATUS.md"
$NextDoc    = Join-Path $RepoRoot "docs\NEXT-STEPS.md"
$utf8NoBom  = [System.Text.UTF8Encoding]::new($false)

$branch = (git -C $RepoRoot rev-parse --abbrev-ref HEAD).Trim()
$head   = (git -C $RepoRoot rev-parse --short HEAD).Trim()

Write-Host "Branch/HEAD: $branch @ $head | PROD_DB_TOUCHED=False" -ForegroundColor Cyan
git -C $RepoRoot status -s
git -C $RepoRoot log -n 3 --oneline

if (Test-Path -LiteralPath $StatusDoc) {
    Write-Host "`n--- PROJECT-STATUS (ultimas 12 linhas) ---" -ForegroundColor Cyan
    ([System.IO.File]::ReadAllText($StatusDoc, $utf8NoBom) -split "`r?`n") | Select-Object -Last 12
}

if (Test-Path -LiteralPath $NextDoc) {
    Write-Host "`n--- NEXT-STEPS (ultimas 12 linhas) ---" -ForegroundColor Cyan
    ([System.IO.File]::ReadAllText($NextDoc, $utf8NoBom) -split "`r?`n") | Select-Object -Last 12
}