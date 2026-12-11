Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$RepoRoot  = "C:\NetoInfo_Plataforma_Fundacao_v0.1.0\NetoInfo_Plataforma"
$ApiProj   = Join-Path $RepoRoot "services\api\NetoInfo.Api\NetoInfo.Api.csproj"
$AgentProj = Join-Path $RepoRoot "agents\windows\NetoInfo.Agent\NetoInfo.Agent.csproj"
$WebDir    = Join-Path $RepoRoot "apps\web"
$MobileTsc = Join-Path $RepoRoot "apps\mobile\node_modules\.bin\tsc.cmd"
$MobileCfg = Join-Path $RepoRoot "apps\mobile\tsconfig.json"

dotnet build $ApiProj -c Release --no-restore
dotnet build $AgentProj -c Release --no-restore
npm.cmd --prefix $WebDir run build
& $MobileTsc -p $MobileCfg --noEmit
git -C $RepoRoot status -s