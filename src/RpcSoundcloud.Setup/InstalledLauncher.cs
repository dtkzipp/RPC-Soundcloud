using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;

namespace RpcSoundcloud.Setup;

internal static class InstalledLauncher
{
    internal static string DirectoryPath => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "RPC-Soundcloud");
    internal static string Executable => Path.Combine(DirectoryPath, "RPC-SoundCloud-Setup.exe");
    private static string Shortcut => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.Programs), "RPC SoundCloud.lnk");

    private static string DesktopShortcut => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "RPC SoundCloud.lnk");

    internal static bool IsRunningInstalled => string.Equals(
        Environment.ProcessPath, Executable, StringComparison.OrdinalIgnoreCase);

    internal static void Install()
    {
        Directory.CreateDirectory(DirectoryPath);
        var source = Environment.ProcessPath ?? throw new InvalidOperationException("Installer path unavailable.");
        if (!IsRunningInstalled)
        {
            var temp = Executable + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                File.Copy(source, temp);
                File.Move(temp, Executable, true);
            }
            finally { if (File.Exists(temp)) File.Delete(temp); }
        }
        CreateShortcut(Shortcut);
        CreateShortcut(DesktopShortcut);
        UpdateNotification.Register();
    }

    private static void CreateShortcut(string path)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        var type = Type.GetTypeFromProgID("WScript.Shell") ?? throw new InvalidOperationException("Windows shortcuts unavailable.");
        dynamic shell = Activator.CreateInstance(type)!;
        dynamic? link = null;
        try
        {
            link = shell.CreateShortcut(path);
            link.TargetPath = Executable;
            link.WorkingDirectory = DirectoryPath;
            link.IconLocation = Executable + ",0";
            link.Description = "Manage RPC SoundCloud";
            link.Save();
        }
        finally
        {
            if (link is not null) Marshal.FinalReleaseComObject(link);
            Marshal.FinalReleaseComObject(shell);
        }
    }

    internal static void RemoveShortcut()
    {
        UpdateNotification.Unregister();
        if (File.Exists(Shortcut)) File.Delete(Shortcut);
        if (File.Exists(DesktopShortcut)) File.Delete(DesktopShortcut);
    }

    internal static void StartUninstallHelper()
    {
        var folder = Path.Combine(Path.GetTempPath(), "RPC-SoundCloud", Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(folder);
        var helper = Path.Combine(folder, "RPC-SoundCloud-Setup.exe");
        File.Copy(Executable, helper);
        var start = new ProcessStartInfo(helper) { UseShellExecute = false };
        start.ArgumentList.Add("--uninstall-local");
        start.ArgumentList.Add(Environment.ProcessId.ToString());
        using var process = Process.Start(start) ?? throw new InvalidOperationException("Could not start uninstall helper.");
    }

    internal static async Task WaitForParentAsync(int id)
    {
        try
        {
            using var parent = Process.GetProcessById(id);
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(30));
            await parent.WaitForExitAsync(timeout.Token);
        }
        catch (ArgumentException) { }
    }
}
