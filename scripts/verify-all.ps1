param(
  [switch]$SkipAgent,
  [switch]$SkipMobile,
  [string]$TestConnectionString = ""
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

function Assert-TestDbOnly([string]$connStr) {
  if ([string]::IsNullOrWhiteSpace($connStr)) {
    throw "Seguranca: string de conexao de teste vazia."
  }
  if ($connStr -notmatch "(?i)(Database|Initial Catalog)\s*=\s*netoinfo_test\b") {
    throw "Seguranca: testes devem usar exclusivamente o banco netoinfo_test."
  }
  if ($connStr -match "(?i)(Database|Initial Catalog)\s*=\s*netoinfo\b") {
    throw "Seguranca: proibido usar o banco de producao 'netoinfo' em testes."
  }
  if ($connStr -notmatch "(?i)(Host|Server)\s*=\s*localhost\b" -or $connStr -notmatch "(?i)\bPort\s*=\s*5432\b") {
    throw "Seguranca: testes exigem Host=localhost;Port=5432."
  }
  if ($connStr -notmatch "(?i)(Username|User Id)\s*=\s*netoinfo_test_app\b") {
    throw "Seguranca: testes exigem Username=netoinfo_test_app."
  }
}

function Invoke-CheckedNative([string]$StepLabel, [scriptblock]$Command) {
  & $Command
  if ($LASTEXITCODE -ne 0) {
    throw "$StepLabel falhou com codigo de saida $LASTEXITCODE."
  }
}

if (-not [string]::IsNullOrWhiteSpace($TestConnectionString)) {
  $env:NETOINFO_TEST_CONNECTION = $TestConnectionString
}
elseif ([string]::IsNullOrWhiteSpace($env:NETOINFO_TEST_CONNECTION)) {
  $env:NETOINFO_TEST_CONNECTION = "Host=localhost;Port=5432;Database=netoinfo_test;Username=netoinfo_test_app;Password=netoinfo_test_app"
}

Assert-TestDbOnly $env:NETOINFO_TEST_CONNECTION

Push-Location -LiteralPath $RepoRoot
try {
  $branch = ((git rev-parse --abbrev-ref HEAD) | Out-String).Trim()
  if ($branch -ne "develop") {
    throw "Branch atual e '$branch'; esperado 'develop'."
  }

  Write-Host "[1/5] Rodando testes da API (NetoInfo.Api.Tests) em netoinfo_test..."
  Invoke-CheckedNative "NetoInfo.Api.Tests" {
    dotnet test $apiTestsProj -c Release --no-restore --nologo --verbosity minimal
  }

  Write-Host "[2/5] Rodando testes unitarios e integracao (NetoInfo.Api.UnitTests) em netoinfo_test..."
  Invoke-CheckedNative "NetoInfo.Api.UnitTests" {
    dotnet test $unitTestsProj -c Release --no-restore --nologo --verbosity minimal
  }

  if (-not $SkipAgent) {
    Write-Host "[3/5] Compilando NetoInfo.Agent em Release..."
    Invoke-CheckedNative "NetoInfo.Agent" {
      dotnet build $agentProj -c Release --no-restore --nologo --verbosity minimal
    }
  }

  Write-Host "[4/5] Buildando @netoinfo/web (tsc -b && vite build)..."
  Invoke-CheckedNative "@netoinfo/web build" {
    & npm.cmd --prefix $webDir run build
  }

  if (-not $SkipMobile) {
    Write-Host "[5/5] Verificando tipos do apps/mobile (tsc --noEmit)..."
    Invoke-CheckedNative "apps/mobile typecheck" {
      if (Test-Path -LiteralPath $tscExe) {
        & $tscExe -p (Join-Path $mobileDir "tsconfig.json") --noEmit
      }
      else {
        & npm.cmd --prefix $mobileDir exec tsc -- --noEmit
      }
    }
  }

  Write-Host "[OK] Todas as verificacoes passaram na branch 'develop' (banco netoinfo intacto)."
}
finally {
  Pop-Location
}