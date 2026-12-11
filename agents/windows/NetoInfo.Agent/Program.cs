using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

if (!OperatingSystem.IsWindows())
{
    Console.Error.WriteLine("Este agente deve ser executado no Windows.");
    return 2;
}

var command = args.Length >= 1 ? args[0].Trim().ToLowerInvariant() : null;
if (command is null || (command != "inventory" && command != "summary" && command != "version" && command != "sync"))
{
    Console.Error.WriteLine("Comando permitido: inventory | summary | version | sync");
    return 64;
}

if (command == "version")
{
    Console.WriteLine("NetoInfo Agent 0.2.0");
    return 0;
}

const string script = @"
$ErrorActionPreference = 'Stop'
$os = Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, BuildNumber, OSArchitecture
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1 Name, NumberOfCores, NumberOfLogicalProcessors
$ram = Get-CimInstance Win32_ComputerSystem | Select-Object TotalPhysicalMemory
$board = Get-CimInstance Win32_BaseBoard | Select-Object Manufacturer, Product
$disks = Get-CimInstance Win32_DiskDrive | Select-Object Model, MediaType, Size, InterfaceType
[pscustomobject]@{
  collectedAtUtc  = (Get-Date).ToUniversalTime().ToString('o')
  operatingSystem = $os
  processor       = $cpu
  memory          = $ram
  baseBoard       = $board
  disks           = @($disks)
} | ConvertTo-Json -Depth 5
";

var psi = new ProcessStartInfo
{
    FileName = "powershell.exe",
    UseShellExecute = false,
    RedirectStandardOutput = true,
    RedirectStandardError = true,
    CreateNoWindow = true
};
psi.ArgumentList.Add("-NoLogo");
psi.ArgumentList.Add("-NoProfile");
psi.ArgumentList.Add("-NonInteractive");
psi.ArgumentList.Add("-ExecutionPolicy");
psi.ArgumentList.Add("RemoteSigned");
psi.ArgumentList.Add("-Command");
psi.ArgumentList.Add(script);

using var process = new Process { StartInfo = psi };
string stdout;
try
{
    process.Start();
    using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(30));
    var stdoutTask = process.StandardOutput.ReadToEndAsync(cts.Token);
    var stderrTask = process.StandardError.ReadToEndAsync(cts.Token);
    await process.WaitForExitAsync(cts.Token);
    stdout = await stdoutTask;
    var stderr = await stderrTask;

    if (process.ExitCode != 0)
    {
        Console.Error.WriteLine(string.IsNullOrWhiteSpace(stderr) ? "Falha no inventario." : stderr);
        return process.ExitCode;
    }

    using var _ = JsonDocument.Parse(stdout);
}
catch (OperationCanceledException)
{
    try { if (!process.HasExited) process.Kill(entireProcessTree: true); } catch { }
    Console.Error.WriteLine("Inventario excedeu 30 segundos e foi cancelado.");
    return 124;
}
catch (Exception ex)
{
    Console.Error.WriteLine($"{ex.GetType().Name}: {ex.Message}");
    return 1;
}

if (command == "inventory" || command == "summary")
{
    if (string.IsNullOrWhiteSpace(stdout))
    {
        Console.Error.WriteLine("Coleta de inventario retornou saida vazia.");
        return 1;
    }

    JsonDocument document;
    try
    {
        document = JsonDocument.Parse(stdout);
    }
    catch (JsonException ex)
    {
        Console.Error.WriteLine($"JSON de inventario invalido: {ex.Message}");
        return 1;
    }

    using var _document = document;
    if (command == "inventory")
    {
        Console.WriteLine(JsonSerializer.Serialize(document.RootElement, new JsonSerializerOptions { WriteIndented = true }));
        return 0;
    }

    var root = document.RootElement;
    var osCaption = root.TryGetProperty("operatingSystem", out var osEl) && osEl.ValueKind == JsonValueKind.Object && osEl.TryGetProperty("Caption", out var capEl) ? capEl.GetString() : "-";
    var cpuName = root.TryGetProperty("processor", out var cpuEl) && cpuEl.ValueKind == JsonValueKind.Object && cpuEl.TryGetProperty("Name", out var nameEl) ? nameEl.GetString()?.Trim() : "-";
    var diskCount = root.TryGetProperty("disks", out var disksEl) && disksEl.ValueKind == JsonValueKind.Array ? disksEl.GetArrayLength() : 0;
    Console.WriteLine($"Host: {Environment.MachineName} | SO: {osCaption ?? "-"} | CPU: {cpuName ?? "-"} | Discos: {diskCount}");
    return 0;
}

var apiUrl = Environment.GetEnvironmentVariable("NETOINFO_API_URL")?.TrimEnd('/');
var email = Environment.GetEnvironmentVariable("NETOINFO_API_EMAIL")?.Trim();
var password = Environment.GetEnvironmentVariable("NETOINFO_API_PASSWORD");
var equipmentIdRaw = Environment.GetEnvironmentVariable("NETOINFO_EQUIPMENT_ID")?.Trim();
var workOrderIdRaw = Environment.GetEnvironmentVariable("NETOINFO_WORK_ORDER_ID")?.Trim();

if (string.IsNullOrWhiteSpace(apiUrl) ||
    string.IsNullOrWhiteSpace(email) ||
    string.IsNullOrWhiteSpace(password) ||
    !Guid.TryParse(equipmentIdRaw, out var equipmentId) ||
    equipmentId == Guid.Empty)
{
    Console.Error.WriteLine("Para 'sync', configure NETOINFO_API_URL, NETOINFO_API_EMAIL, NETOINFO_API_PASSWORD e NETOINFO_EQUIPMENT_ID (GUID valido).");
    return 64;
}

Guid? workOrderId = null;
if (!string.IsNullOrWhiteSpace(workOrderIdRaw))
{
    if (!Guid.TryParse(workOrderIdRaw, out var parsedWo) || parsedWo == Guid.Empty)
    {
        Console.Error.WriteLine("NETOINFO_WORK_ORDER_ID invalido.");
        return 64;
    }
    workOrderId = parsedWo;
}

var cookies = new CookieContainer();
using var handler = new HttpClientHandler { CookieContainer = cookies, UseCookies = true };
using var http = new HttpClient(handler) { BaseAddress = new Uri(apiUrl + "/") };

using var csrfResp = await http.GetAsync("api/v1/security/csrf");
csrfResp.EnsureSuccessStatusCode();
var csrfJson = await csrfResp.Content.ReadFromJsonAsync<JsonElement>();
var requestToken = csrfJson.TryGetProperty("requestToken", out var rt) ? rt.GetString() : null;
if (string.IsNullOrWhiteSpace(requestToken))
{
    Console.Error.WriteLine("Nao foi possivel obter requestToken CSRF.");
    return 1;
}

http.DefaultRequestHeaders.Remove("X-CSRF-TOKEN");
http.DefaultRequestHeaders.Add("X-CSRF-TOKEN", requestToken);

using var loginResp = await http.PostAsJsonAsync("api/v1/security/login", new { Email = email, Password = password });
if (!loginResp.IsSuccessStatusCode)
{
    Console.Error.WriteLine($"Falha no login ({(int)loginResp.StatusCode}).");
    return 1;
}

using var postLoginCsrfResp = await http.GetAsync("api/v1/security/csrf");
postLoginCsrfResp.EnsureSuccessStatusCode();
var postLoginCsrfJson = await postLoginCsrfResp.Content.ReadFromJsonAsync<JsonElement>();
var postLoginRequestToken = postLoginCsrfJson.TryGetProperty("requestToken", out var postRt) ? postRt.GetString() : null;
if (string.IsNullOrWhiteSpace(postLoginRequestToken))
{
    Console.Error.WriteLine("Nao foi possivel renovar requestToken CSRF apos o login.");
    return 1;
}

http.DefaultRequestHeaders.Remove("X-CSRF-TOKEN");
http.DefaultRequestHeaders.Add("X-CSRF-TOKEN", postLoginRequestToken);

// [DIAG-GUARD] Valida payload JSON coletado antes de desserializar
if (string.IsNullOrWhiteSpace(stdout))
{
    Console.Error.WriteLine("Coleta de inventario retornou saida vazia.");
    return 1;
}

JsonDocument invDoc;
try
{
    invDoc = JsonDocument.Parse(stdout);
}
catch (JsonException ex)
{
    Console.Error.WriteLine($"JSON de inventario invalido: {ex.Message}");
    return 1;
}

using var _invDoc = invDoc;
DateTime? collectedAtUtc = null;
if (invDoc.RootElement.TryGetProperty("collectedAtUtc", out var colProp) &&
    colProp.ValueKind == JsonValueKind.String &&
    DateTime.TryParse(
        colProp.GetString(),
        System.Globalization.CultureInfo.InvariantCulture,
        System.Globalization.DateTimeStyles.AdjustToUniversal | System.Globalization.DateTimeStyles.AssumeUniversal,
        out var parsedDt))
{
    collectedAtUtc = parsedDt;
}

var payload = new
{
    EquipmentId = equipmentId,
    WorkOrderId = workOrderId,
    HostName = Environment.MachineName,
    CollectedAtUtc = collectedAtUtc,
    Inventory = invDoc.RootElement
};

using var syncResp = await http.PostAsJsonAsync("api/v1/inventories", payload);
var bodyText = await syncResp.Content.ReadAsStringAsync();
if (!syncResp.IsSuccessStatusCode)
{
    Console.Error.WriteLine($"Falha ao enviar inventario ({(int)syncResp.StatusCode}): {bodyText}");
    return 1;
}

Console.WriteLine(bodyText);
return 0;
