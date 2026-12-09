param(
  [switch]$SkipAgent,
  [switch]$SkipMobile
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$RepoRoot      = "C:\NetoInfo_Plataforma_Fundacao_v0.1.0\NetoInfo_Plataforma"
$webDir        = Join-Path $RepoRoot "apps\web"
$mobileDir     = Join-Path $RepoRoot "apps\mobile"
$tscExe        = Join-Path $mobileDir "node_modules\.bin\tsc.cmd"
$apiTestsProj  = Join-Path $RepoRoot "services\api\NetoInfo.Api.Tests\NetoInfo.Api.Tests.csproj"
$unitTestsProj = Join-Path $RepoRoot "tests\NetoInfo.Api.UnitTests\NetoInfo.Api.UnitTests.csproj"
$agentProj     = Join-Path $RepoRoot "agents\windows\NetoInfo.Agent\NetoInfo.Agent.csproj"

if (-not [string]::IsNullOrWhiteSpace($env:NETOINFO_TEST_CONNECTION)) {
  if ($env:NETOINFO_TEST_CONNECTION -notmatch "(?i)Database=netoinfo_test" -or
      $env:NETOINFO_TEST_CONNECTION -match "(?i)Database=netoinfo\b") {
    throw "Seguranca: NETOINFO_TEST_CONNECTION deve apontar exclusivamente para Database=netoinfo_test."
  }
}

Push-Location -LiteralPath $RepoRoot
try {
  $branch = ((git rev-parse --abbrev-ref HEAD) | Out-String).Trim()
  if ($branch -ne "develop") {
    throw "Branch atual e '$branch'; esperado 'develop'."
  }

  Write-Host "[1/5] Rodando testes da API (NetoInfo.Api.Tests)..."
  dotnet test $apiTestsProj -c Release --no-restore --nologo --verbosity minimal

  Write-Host "[2/5] Rodando testes unitarios (NetoInfo.Api.UnitTests)..."
  dotnet test $unitTestsProj -c Release --no-restore --nologo --verbosity minimal

  if (-not $SkipAgent) {
    Write-Host "[3/5] Compilando NetoInfo.Agent em Release..."
    dotnet build $agentProj -c Release --no-restore --nologo --verbosity minimal
  }

  Write-Host "[4/5] Buildando @netoinfo/web (tsc -b && vite build)..."
  & npm.cmd --prefix $webDir run build

  if (-not $SkipMobile) {
    Write-Host "[5/5] Verificando tipos do apps/mobile (tsc --noEmit)..."
    if (Test-Path -LiteralPath $tscExe) {
      & $tscExe -p (Join-Path $mobileDir "tsconfig.json") --noEmit
    }
    else {
      & npm.cmd --prefix $mobileDir exec tsc -- --noEmit
    }
  }

  Write-Host "[OK] Todas as verificacoes passaram na branch 'develop'."
}
finally {
  Pop-Location
}