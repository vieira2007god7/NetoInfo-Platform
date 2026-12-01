[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$Root
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path -LiteralPath $Root -PathType Container)) {
    throw 'Diretorio do projeto nao encontrado.'
}

$apiRoot = Join-Path $Root 'services\api\NetoInfo.Api'
$testRoot = Join-Path $Root 'tests\NetoInfo.Api.UnitTests'

if (-not (Test-Path -LiteralPath $apiRoot)) {
    throw 'Diretorio da API nao encontrado.'
}

if (-not (Test-Path -LiteralPath $testRoot)) {
    throw 'Diretorio de testes nao encontrado.'
}

$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$outDir = Join-Path $env:LOCALAPPDATA "NetoInfo\security-audits\$timestamp"
New-Item -ItemType Directory -Path $outDir -Force | Out-Null

$apiFiles = @(Get-ChildItem -LiteralPath $apiRoot -Filter '*.cs' -File -Recurse)
$testFiles = @(Get-ChildItem -LiteralPath $testRoot -Filter '*.cs' -File -Recurse)
$allFiles = @($apiFiles) + @($testFiles)

$patterns = [ordered]@{
    'Identity e autenticacao' = 'AddIdentity|AddAuthentication|PasswordSignInAsync|SignInAsync|SignOutAsync|RequireUniqueEmail'
    'Politica de senhas e bloqueio' = 'PasswordOptions|RequiredLength|RequireDigit|RequireUppercase|RequireLowercase|RequireNonAlphanumeric|Lockout|MaxFailedAccessAttempts'
    'Cookies e sessao' = 'Cookie|SameSite|HttpOnly|SecurePolicy|ExpireTimeSpan|SlidingExpiration|SecurityStamp|ValidatePrincipal'
    'CSRF e antiforgery' = 'Antiforgery|ValidateRequestAsync|GetAndStoreTokens|X-CSRF-TOKEN|RequireAntiforgery'
    'Autorizacao e papeis' = 'Authorize|AllowAnonymous|RequireAuthorization|AdminOnly|IdentityRole|IsInRole|ClaimsPrincipal'
    'Estado e bloqueio de usuarios' = 'IsActive|EmailConfirmed|LastLoginAtUtc|AccessFailed|LockoutEnd'
    'Exposicao de entidades e DTOs' = 'Results\.Ok|TypedResults\.Ok|return .*Client|return .*Equipment|return .*WorkOrder|InternalNotes|CancellationReason|StatusHistory|record .*Response|class .*Dto'
    'Validacao de entrada' = 'Validate|Validation|AddEndpointFilter|ProblemDetails|DataAnnotations|Required|StringLength|MaxLength'
    'Testes de autenticacao' = 'Login|Logout|PasswordSignIn|Authenticated|Unauthenticated|Cookie'
    'Testes de autorizacao' = 'AdminOnly|Unauthorized|Forbidden|RequireAuthorization|Admin'
    'Testes CSRF' = 'Antiforgery|CSRF|X-CSRF-TOKEN|ValidateRequestAsync'
    'Testes de sessao e usuarios' = 'IsActive|SecurityStamp|Lockout|SignOut|Session|Cookie'
    'Testes de contrato e validacao' = 'ProblemDetails|BadRequest|Validation|StatusCode|NotFound|Conflict'
}

$results = New-Object 'System.Collections.Generic.List[object]'
$report = New-Object 'System.Collections.Generic.List[string]'

$report.Add('# NetoInfo - Auditoria automatizada de seguranca')
$report.Add('')
$report.Add(('- Data: {0}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')))
$report.Add(('- Projeto: {0}' -f $Root))
$report.Add(('- Arquivos da API examinados: {0}' -f $apiFiles.Count))
$report.Add(('- Arquivos de testes examinados: {0}' -f $testFiles.Count))
$report.Add('')
$report.Add('Auditoria estatica por evidencias. Ocorrencias nao comprovam vulnerabilidades.')
$report.Add('')

foreach ($category in $patterns.Keys) {
    $pattern = $patterns[$category]
    $report.Add(('## {0}' -f $category))
    $categoryMatches = @()

    foreach ($file in $allFiles) {
        $found = @(Select-String -LiteralPath $file.FullName -Pattern $pattern -ErrorAction SilentlyContinue)

        foreach ($item in $found) {
            $relative = $file.FullName.Substring($Root.TrimEnd('\').Length).TrimStart('\')

            $entry = [PSCustomObject]@{
                Category = $category
                File = $relative
                Line = $item.LineNumber
                Evidence = $item.Line.Trim()
            }

            $results.Add($entry)
            $categoryMatches += $entry
        }
    }

    if ($categoryMatches.Count -eq 0) {
        $report.Add('- Nenhuma ocorrencia encontrada.')
    }
    else {
        $report.Add(('- Ocorrencias encontradas: {0}' -f $categoryMatches.Count))

        foreach ($entry in ($categoryMatches | Select-Object -First 60)) {
            $report.Add(('- {0}:{1} - {2}' -f $entry.File, $entry.Line, $entry.Evidence))
        }

        if ($categoryMatches.Count -gt 60) {
            $report.Add(('- Exibidas 60 de {0} ocorrencias.' -f $categoryMatches.Count))
        }
    }

    $report.Add('')
}

$report.Add('## Inventario dos testes')
$report.Add('')

foreach ($file in $testFiles) {
    $relative = $file.FullName.Substring($Root.TrimEnd('\').Length).TrimStart('\')
    $hash = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash
    $report.Add(('- {0} | SHA256: {1}' -f $relative, $hash))
}

$report.Add('')
$report.Add('## Projetos encontrados')
$report.Add('')

$projects = @(
    Get-ChildItem -LiteralPath $apiRoot -Filter '*.csproj' -File -Recurse
    Get-ChildItem -LiteralPath $testRoot -Filter '*.csproj' -File -Recurse
)

foreach ($project in $projects) {
    $relative = $project.FullName.Substring($Root.TrimEnd('\').Length).TrimStart('\')
    $report.Add(('- {0}' -f $relative))
}

$report.Add('')
$report.Add('## Limites e observacoes')
$report.Add('- Auditoria estatica; nao substitui testes de integracao ou revisao contextual.')
$report.Add('- Nenhum banco de dados ou segredo foi acessado.')
$report.Add('- Nenhum codigo funcional foi alterado.')
$report.Add('- Nenhum provisionamento administrativo foi executado.')

$mdPath = Join-Path $outDir 'security-audit.md'
$jsonPath = Join-Path $outDir 'security-audit.json'

[System.IO.File]::WriteAllText(
    $mdPath,
    ($report -join [Environment]::NewLine),
    [System.Text.UTF8Encoding]::new($false)
)

$projectPaths = New-Object 'System.Collections.Generic.List[string]'
$rootPrefix = ([string]$Root).TrimEnd([char[]](92))

foreach ($project in $projects) {
    $fullName = [string]$project.FullName

    if ($fullName.StartsWith(
        $rootPrefix,
        [System.StringComparison]::OrdinalIgnoreCase
    )) {
        $relativePath = $fullName.Substring($rootPrefix.Length)
        $relativePath = $relativePath.TrimStart([char[]](92))
        [void]$projectPaths.Add($relativePath)
    }
    else {
        [void]$projectPaths.Add($fullName)
    }
}
$payload = [PSCustomObject]@{
    GeneratedAt = (Get-Date).ToString('o')
    ProjectRoot = $Root
    ApiFilesCount = $apiFiles.Count
    TestFilesCount = $testFiles.Count
    Projects = $projectPaths.ToArray()
    Findings = $results.ToArray()
}

$json = ConvertTo-Json -InputObject $payload -Depth 6

[System.IO.File]::WriteAllText(
    $jsonPath,
    $json,
    [System.Text.UTF8Encoding]::new($false)
)

Write-Host ''
Write-Host '===== AUDITORIA CONCLUIDA =====' -ForegroundColor Green
Write-Host ('Arquivos API: {0}' -f $apiFiles.Count)
Write-Host ('Arquivos de testes: {0}' -f $testFiles.Count)
Write-Host ('Ocorrencias catalogadas: {0}' -f $results.Count)
Write-Host ('Relatorio Markdown: {0}' -f $mdPath)
Write-Host ('Relatorio JSON: {0}' -f $jsonPath)