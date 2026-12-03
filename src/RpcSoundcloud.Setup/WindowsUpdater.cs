using System.Diagnostics;
using System.IO;
using System.Net.Http;
using System.Reflection;
using System.Security.Cryptography;
using System.Text.Json;

namespace RpcSoundcloud.Setup;

internal static class WindowsUpdater
{
    private const string Repository = "dtkzipp/RPC-Soundcloud";
    private const string Asset = "RPC-SoundCloud-Setup.exe";
    private const string Prefix = "windows-v";
    private static readonly HttpClient Http = new()
    {
        Timeout = TimeSpan.FromMinutes(5)
    };

    static WindowsUpdater()
    {
        Http.DefaultRequestHeaders.UserAgent.ParseAdd("RPC-SoundCloud-Setup/1.0");
        Http.DefaultRequestHeaders.Accept.ParseAdd("application/vnd.github+json");
    }

    internal static Version CurrentVersion =>
        Assembly.GetExecutingAssembly().GetName().Version ?? new Version(0, 0, 0, 0);

    internal static string VersionLabel => CurrentVersion.ToString(3);

    internal static async Task<string?> DownloadUpdateAsync()
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromMinutes(5));
        var ct = timeout.Token;
        using var response = await Http.GetAsync(
            $"https://api.github.com/repos/{Repository}/releases?per_page=30", ct);
        response.EnsureSuccessStatusCode();
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));

        Version? newest = null;
        string? selectedTag = null;
        foreach (var release in document.RootElement.EnumerateArray())
        {
            if (release.GetProperty("draft").GetBoolean() ||
                release.GetProperty("prerelease").GetBoolean()) continue;
            var tag = release.GetProperty("tag_name").GetString();
            if (tag is null || !tag.StartsWith(Prefix, StringComparison.Ordinal)) continue;
            var number = tag[Prefix.Length..];
            if (!Version.TryParse(number, out var version) ||
                version.Build < 0 || version.Revision != -1 ||
                number != version.ToString(3)) continue;
            version = new Version(version.Major, version.Minor, version.Build, 0);
            if (version <= CurrentVersion || (newest is not null && version <= newest)) continue;
            var names = release.GetProperty("assets").EnumerateArray()
                .Select(asset => asset.GetProperty("name").GetString()).ToArray();
            if (!names.Contains(Asset) || !names.Contains(Asset + ".sha256"))
                throw new InvalidDataException("A newer Windows release is missing its installer or checksum.");
            newest = version;
            selectedTag = tag;
        }

        if (selectedTag is null) return null;
        var url = $"https://github.com/{Repository}/releases/download/{selectedTag}/{Asset}";
        var expected = (await Http.GetStringAsync(url + ".sha256", ct)).Trim();
        if (expected.Length != 64 || !expected.All(Uri.IsHexDigit))
            throw new InvalidDataException("Invalid release checksum.");

        var folder = Path.Combine(Path.GetTempPath(), "RPC-SoundCloud", Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(folder);
        var file = Path.Combine(folder, Asset);
        try
        {
            using var download = await Http.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, ct);
            download.EnsureSuccessStatusCode();
            await using (var output = new FileStream(file, FileMode.CreateNew, FileAccess.Write))
            await using (var input = await download.Content.ReadAsStreamAsync(ct))
            {
                var buffer = new byte[81920];
                long total = 0;
                int count;
                while ((count = await input.ReadAsync(buffer.AsMemory(), ct)) != 0)
                {
                    total += count;
                    if (total > 300L * 1024 * 1024)
                        throw new InvalidDataException("Installer exceeds the download size limit.");
                    await output.WriteAsync(buffer.AsMemory(0, count), ct);
                }
            }
            await using (var input = File.OpenRead(file))
            {
                if (input.ReadByte() != 77 || input.ReadByte() != 90)
                    throw new InvalidDataException("Downloaded file is not a Windows executable.");
                input.Position = 0;
                var actual = Convert.ToHexString(await SHA256.HashDataAsync(input, ct));
                if (!actual.Equals(expected, StringComparison.OrdinalIgnoreCase))
                    throw new InvalidDataException("Installer checksum mismatch.");
            }
            var info = FileVersionInfo.GetVersionInfo(file);
            var downloadedVersion = new Version(info.FileMajorPart, info.FileMinorPart,
                info.FileBuildPart, info.FilePrivatePart);
            if (downloadedVersion != newest)
                throw new InvalidDataException("Installer version does not match the release tag.");
            return file;
        }
        catch
        {
            try { Directory.Delete(folder, true); } catch { }
            throw;
        }
    }

    internal static void StartReplacement(string file)
    {
        var current = Environment.ProcessPath ?? throw new InvalidOperationException("Installer path unavailable.");
        var start = new ProcessStartInfo(file) { UseShellExecute = false };
        start.ArgumentList.Add("--replace-installer");
        start.ArgumentList.Add(Environment.ProcessId.ToString());
        start.ArgumentList.Add(current);
        using var process = Process.Start(start) ?? throw new InvalidOperationException("Could not launch the update.");
    }

    internal static async Task ReplaceAndRestartAsync(int parentId, string target)
    {
        var source = Environment.ProcessPath ?? throw new InvalidOperationException("Installer path unavailable.");
        target = Path.GetFullPath(target);
        if (!Path.GetExtension(target).Equals(".exe", StringComparison.OrdinalIgnoreCase) ||
            target.Equals(source, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Invalid installer replacement path.");

        try
        {
            using var parent = Process.GetProcessById(parentId);
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(30));
            await parent.WaitForExitAsync(timeout.Token);
        }
        catch (ArgumentException) { }

        var temp = target + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            File.Copy(source, temp);
            File.Move(temp, target, true);
            var start = new ProcessStartInfo(target) { UseShellExecute = false };
            start.ArgumentList.Add("--install-update");
            using var process = Process.Start(start) ?? throw new InvalidOperationException("Could not restart the installer.");
        }
        finally
        {
            if (File.Exists(temp)) File.Delete(temp);
        }
    }
}
