using System.Diagnostics;
using System.Text.Json;

if (!OperatingSystem.IsWindows())
{
    Console.Error.WriteLine("Este agente deve ser executado no Windows.");
    return 2;
}

var command = args.Length == 1
    ? args[0].Trim().ToLowerInvariant()
    : null;

if (args.Length > 1 ||
    (args.Length == 1 && command != "inventory" && command != "version"))
{
    Console.Error.WriteLine("Comando permitido: inventory | version");
    return 64;
}

if (command != "inventory")
{
    Console.WriteLine("NetoInfo Agent 0.1.0 (foundation)");
    return 0;
}

const string script = @"
$ErrorActionPreference = 'Stop'
$os = Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, BuildNumber, OSArchitecture
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1 Name, NumberOfCores, NumberOfLogicalProcessors
$ram = Get-CimInstance Win32_ComputerSystem | Select-Object TotalPhysicalMemory
$board = Get-CimInstance Win32_BaseBoard | Select-Object Manufacturer, Product
$disks = Get-CimInstance Win32_DiskDrive | Select-Object Model, MediaType, Size, InterfaceType
[pscustomobject]@{ collectedAtUtc=(Get-Date).ToUniversalTime().ToString('o'); operatingSystem=$os; processor=$cpu; memory=$ram; baseBoard=$board; disks=@($disks) } | ConvertTo-Json -Depth 5
";

var psi = new ProcessStartInfo { FileName = "powershell.exe", UseShellExecute = false, RedirectStandardOutput = true, RedirectStandardError = true, CreateNoWindow = true };
psi.ArgumentList.Add("-NoLogo");
psi.ArgumentList.Add("-NoProfile");
psi.ArgumentList.Add("-NonInteractive");
psi.ArgumentList.Add("-ExecutionPolicy");
psi.ArgumentList.Add("RemoteSigned");
psi.ArgumentList.Add("-Command");
psi.ArgumentList.Add(script);

using var process = new Process { StartInfo = psi };
try
{
    process.Start();
    using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(30));
    var stdoutTask = process.StandardOutput.ReadToEndAsync(cts.Token);
    var stderrTask = process.StandardError.ReadToEndAsync(cts.Token);
    await process.WaitForExitAsync(cts.Token);
    var stdout = await stdoutTask;
    var stderr = await stderrTask;
    if (process.ExitCode != 0)
    {
        Console.Error.WriteLine(string.IsNullOrWhiteSpace(stderr) ? "Falha no inventário." : stderr);
        return process.ExitCode;
    }
    using var document = JsonDocument.Parse(stdout);
    Console.WriteLine(JsonSerializer.Serialize(document.RootElement, new JsonSerializerOptions { WriteIndented = true }));
    return 0;
}
catch (OperationCanceledException)
{
    try { if (!process.HasExited) process.Kill(entireProcessTree: true); } catch { }
    Console.Error.WriteLine("Inventário excedeu 30 segundos e foi cancelado.");
    return 124;
}
catch (Exception ex)
{
    Console.Error.WriteLine($"{ex.GetType().Name}: {ex.Message}");
    return 1;
}
