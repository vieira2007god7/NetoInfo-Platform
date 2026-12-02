param()

$ErrorActionPreference = 'Stop'
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent

$api = Join-Path $root 'services\api\NetoInfo.Api'
$tests = Join-Path $root 'tests\NetoInfo.Api.UnitTests'

$rules = [ordered]@{
    IsActive = 'IsActive'
    CookieValidation = 'OnValidatePrincipal|CookieAuthenticationEvents|ValidatePrincipal'
    SessionRevocation = 'RejectPrincipal|SignOutAsync|SignInAsync'
    SecurityStamp = 'SecurityStamp|SecurityStampValidator'
    UserLookup = 'GetUserAsync|FindByIdAsync|UserManager'
    Antiforgery = 'Antiforgery|CSRF|X-CSRF-TOKEN'
    TestAuthentication = 'TestAuthHandler|WebApplicationFactory|ConfigureTestServices'
}

$files = @(
    Get-ChildItem $api -Filter '*.cs' -Recurse -File |
        Where-Object { $_.FullName -notmatch '\\(bin|obj)\\' }
    Get-ChildItem $tests -Filter '*.cs' -Recurse -File |
        Where-Object { $_.FullName -notmatch '\\(bin|obj)\\' }
)

$findings = New-Object 'System.Collections.Generic.List[object]'

foreach ($file in $files) {
    $isTest = $file.FullName.StartsWith($tests, [StringComparison]::OrdinalIgnoreCase)
    $relative = $file.FullName.Substring($root.Length).TrimStart('\')

    $content = Get-Content -LiteralPath $file.FullName

    for ($i = 0; $i -lt $content.Count; $i++) {
        foreach ($category in $rules.Keys) {
            if ($content[$i] -match $rules[$category]) {
                $findings.Add([PSCustomObject]@{
                    File = $relative
                    Line = $i + 1
                    Category = $category
                    Type = if ($isTest) { 'TEST' } else { 'PRODUCTION' }
                    Text = $content[$i].Trim()
                })
            }
        }
    }
}

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$reportDir = Join-Path $env:LOCALAPPDATA "NetoInfo\security-audits\session-audit-$stamp"
New-Item -ItemType Directory -Path $reportDir -Force | Out-Null

$summary = foreach ($category in $rules.Keys) {
    [PSCustomObject]@{
        Category = $category
        Production = @($findings | Where-Object { $_.Category -eq $category -and $_.Type -eq 'PRODUCTION' }).Count
        Tests = @($findings | Where-Object { $_.Category -eq $category -and $_.Type -eq 'TEST' }).Count
    }
}

$result = [PSCustomObject]@{
    GeneratedAt = (Get-Date).ToString('o')
    Branch = (& git branch --show-current).Trim()
    Commit = (& git rev-parse --short HEAD).Trim()
    FilesInspected = $files.Count
    Occurrences = $findings.Count
    Summary = @($summary)
    Findings = $findings.ToArray()
}

$result | ConvertTo-Json -Depth 6 |
    Set-Content (Join-Path $reportDir 'session-audit.json') -Encoding UTF8

$lines = New-Object 'System.Collections.Generic.List[string]'
$lines.Add('NETOINFO - AUDITORIA DE SESSOES')
$lines.Add("Branch: $($result.Branch)")
$lines.Add("Commit: $($result.Commit)")
$lines.Add("Arquivos inspecionados: $($result.FilesInspected)")
$lines.Add("Ocorrencias: $($result.Occurrences)")
$lines.Add('')
$lines.Add('===== RESUMO POR CATEGORIA =====')

foreach ($item in $summary) {
    $lines.Add("$($item.Category): producao=$($item.Production); testes=$($item.Tests)")
}

$lines.Add('')
$lines.Add('===== OCORRENCIAS =====')

foreach ($item in $findings) {
    $lines.Add("$($item.Type) | $($item.Category) | $($item.File):$($item.Line) | $($item.Text)")
}

[System.IO.File]::WriteAllLines(
    (Join-Path $reportDir 'session-audit.txt'),
    $lines.ToArray(),
    (New-Object System.Text.UTF8Encoding($false))
)

Write-Host 'AUDITORIA CONCLUIDA'
Write-Host "Arquivos: $($result.FilesInspected)"
Write-Host "Ocorrencias: $($result.Occurrences)"
Write-Host "Relatorios: $reportDir"