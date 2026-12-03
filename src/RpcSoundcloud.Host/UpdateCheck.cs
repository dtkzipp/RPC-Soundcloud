using System.Diagnostics;
using System.Net.Http;
using System.Reflection;
using System.Text.Json;

namespace RpcSoundcloud.Host;

internal static class UpdateCheck
{
    private static readonly TimeSpan Interval = TimeSpan.FromHours(1);

    internal static async Task RunAsync(CancellationToken cancellationToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(1));
        try
        {
            do
            {
                await CheckOnceAsync(cancellationToken);
            }
            while (await timer.WaitForNextTickAsync(cancellationToken));
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested) { }
    }

    private static async Task CheckOnceAsync(CancellationToken cancellationToken)
    {
        try
        {
            var folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "RPC-Soundcloud");
            var setup = Path.Combine(folder, "RPC-SoundCloud-Setup.exe");
            if (!File.Exists(setup)) return;
            var state = Path.Combine(folder, "update-check.json");
            var current = Assembly.GetExecutingAssembly().GetName().Version ?? new Version(0, 0, 0, 0);
            using var gate = new FileStream(Path.Combine(folder, "update-check.lock"), FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None);
            DateTimeOffset last = DateTimeOffset.MinValue;
            string? notified = null;
            if (File.Exists(state))
            {
                try
                {
                using var previous = JsonDocument.Parse(await File.ReadAllTextAsync(state, cancellationToken));
                if (previous.RootElement.TryGetProperty("checkedAt", out var date)) date.TryGetDateTimeOffset(out last);
                if (previous.RootElement.TryGetProperty("notified", out var tag)) notified = tag.GetString();
                }
                catch (JsonException) { }
                catch (InvalidOperationException) { }
            }
            if (last <= DateTimeOffset.UtcNow && DateTimeOffset.UtcNow - last < Interval) return;
            // Persist the attempt before networking to limit retries across host instances.
            await WriteStateAsync(state, DateTimeOffset.UtcNow, notified, cancellationToken);
            using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(10) };
            http.DefaultRequestHeaders.UserAgent.ParseAdd("RPC-SoundCloud-Host/1.0");
            using var response = await http.GetAsync("https://api.github.com/repos/dtkzipp/RPC-Soundcloud/releases?per_page=30", cancellationToken);
            response.EnsureSuccessStatusCode();
            using var data = JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
            Version? newest = null;
            foreach (var release in data.RootElement.EnumerateArray())
            {
                if (release.GetProperty("draft").GetBoolean() || release.GetProperty("prerelease").GetBoolean()) continue;
                var tag = release.GetProperty("tag_name").GetString();
                if (tag is null || !tag.StartsWith("windows-v", StringComparison.Ordinal)) continue;
                if (!Version.TryParse(tag[9..], out var v) || v.Build < 0 || v.Revision != -1) continue;
                v = new Version(v.Major, v.Minor, v.Build, 0);
                if (v <= current || (newest is not null && v <= newest)) continue;
                var assets = release.GetProperty("assets").EnumerateArray().Select(a => a.GetProperty("name").GetString()).ToArray();
                if (assets.Contains("RPC-SoundCloud-Setup.exe") && assets.Contains("RPC-SoundCloud-Setup.exe.sha256")) newest = v;
            }
            if (newest is not null && newest.ToString(3) != notified)
            {
                var start = new ProcessStartInfo(setup) { UseShellExecute = false, CreateNoWindow = true };
                start.ArgumentList.Add("--notify-update");
                using var process = Process.Start(start);
                if (process is not null)
                {
                    await process.WaitForExitAsync(cancellationToken);
                    if (process.ExitCode == 0) notified = newest.ToString(3);
                }
            }
            await WriteStateAsync(state, DateTimeOffset.UtcNow, notified, cancellationToken);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested) { }
        catch (IOException) { /* Another host may own the shared check lock. */ }
        catch (Exception ex)
        {
            Console.Error.WriteLine("Update check: " + ex.Message);
        }
    }

    private static async Task WriteStateAsync(string path, DateTimeOffset checkedAt, string? notified, CancellationToken cancellationToken)
    {
        var temp = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            await File.WriteAllTextAsync(temp, JsonSerializer.Serialize(new { checkedAt, notified }), cancellationToken);
            File.Move(temp, path, true);
        }
        finally
        {
            if (File.Exists(temp)) File.Delete(temp);
        }
    }
}
