
using Microsoft.Win32;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Windows;
using System.Windows.Interop;

namespace RpcSoundcloud.Setup;

public partial class MainWindow : Window
{
    private const string HostName =
        "com.dtkzipp.rpc_soundcloud";

    private const string ExtensionId =
        "rpc-soundcloud@dtkzipp.local";

    private const string RegistryPath =
        @"Software\Mozilla\NativeMessagingHosts\" + HostName;

    private static readonly string InstallDirectory =
        Path.Combine(
            Environment.GetFolderPath(
                Environment.SpecialFolder.LocalApplicationData),
            "RPC-Soundcloud");

    private static readonly string HostDirectory =
        Path.Combine(InstallDirectory, "host");

    private static readonly string HostExecutable =
        Path.Combine(HostDirectory, "RpcSoundcloud.Host.exe");

    private static readonly string ManifestPath =
        Path.Combine(InstallDirectory, "native-host-mozilla.json");

    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(
        IntPtr hwnd,
        int dwAttribute,
        ref int pvAttribute,
        int cbAttribute);

    public MainWindow()
    {
        InitializeComponent();

        SourceInitialized += (_, _) =>
        {
            ApplyWindowTheme();
            WindowPlacement.Restore(this);
        };
        Closing += (_, _) => WindowPlacement.Save(this);

        VersionText.Text = $"Windows Companion · {WindowsUpdater.VersionLabel}";
        RefreshStatus();
    }

    private static string TrackLinkMarker => Path.Combine(InstallDirectory, "share-track-link.enabled");

    private void ShareTrackLink_Click(object sender, RoutedEventArgs e)
    {
        try
        {
            if (ShareTrackLink.IsChecked == true)
            {
                Directory.CreateDirectory(InstallDirectory);
                File.WriteAllText(TrackLinkMarker, "enabled");
            }
            else File.Delete(TrackLinkMarker);
            StatusMessage.Text = "Track link preference saved. Discord updates with the next presence refresh.";
        }
        catch (Exception ex)
        {
            StatusMessage.Text = "Could not save preference: " + ex.Message;
        }
        ShareTrackLink.IsChecked = File.Exists(TrackLinkMarker);
    }

    private void ApplyWindowTheme()
    {
        var hwnd = new WindowInteropHelper(this).Handle;

        if (hwnd == IntPtr.Zero)
            return;

        int enableDark = 1;

        // Enable the native Windows dark title bar.
        int result = DwmSetWindowAttribute(
            hwnd, 20, ref enableDark, sizeof(int));

        // Compatibility with older Windows versions.
        if (result != 0)
        {
            DwmSetWindowAttribute(
                hwnd, 19, ref enableDark, sizeof(int));
        }

        // Match the installer interface colors.
        int captionColor = 0x00161414; // #141416
        int textColor = 0x00FFFFFF;    // #FFFFFF
        int borderColor = 0x00363030;  // #303036

        DwmSetWindowAttribute(
            hwnd, 35, ref captionColor, sizeof(int));

        DwmSetWindowAttribute(
            hwnd, 36, ref textColor, sizeof(int));

        DwmSetWindowAttribute(
            hwnd, 34, ref borderColor, sizeof(int));
    }

    private static bool IsInstalled()
    {
        using var key =
            Registry.CurrentUser.OpenSubKey(RegistryPath);

        return File.Exists(HostExecutable)
            && File.Exists(ManifestPath)
            && string.Equals(
                key?.GetValue(null) as string,
                ManifestPath,
                StringComparison.OrdinalIgnoreCase);
    }

    private void RefreshStatus()
    {
        bool installed = IsInstalled();
        ShareTrackLink.IsChecked = File.Exists(TrackLinkMarker);
        ShareTrackLink.IsEnabled = installed;

        StatusTitle.Text = installed
            ? "RPC SoundCloud is installed"
            : "Ready to install";

        StatusDescription.Text = installed
            ? "Manage your Windows companion."
            : "Connect SoundCloud to Discord Rich Presence.";

        InstallButton.Content = installed
            ? "Update / Repair"
            : "Install";

        UninstallButton.IsEnabled =
            Directory.Exists(InstallDirectory);
    }

    private void SetBusy(bool busy)
    {
        InstallButton.IsEnabled = !busy;
        UninstallButton.IsEnabled = !busy;
        CloseButton.IsEnabled = !busy;
        ShareTrackLink.IsEnabled = !busy && IsInstalled();

        InstallProgress.Visibility = busy
            ? Visibility.Visible
            : Visibility.Collapsed;

        InstallProgress.IsIndeterminate = busy;
    }

    private static void EnsureHostStopped()
    {
        foreach (var process in
            Process.GetProcessesByName("RpcSoundcloud.Host"))
        {
            using (process)
            {
                string? path;

                try
                {
                    path = process.MainModule?.FileName;
                }
                catch
                {
                    throw new InvalidOperationException(
                        "Close Firefox and Zen Browser, then retry.");
                }

                if (string.Equals(
                    path,
                    HostExecutable,
                    StringComparison.OrdinalIgnoreCase))
                {
                    throw new InvalidOperationException(
                        "Close Firefox and Zen Browser, then retry.");
                }
            }
        }
    }

    private static void Install()
    {
        EnsureHostStopped();

        Directory.CreateDirectory(HostDirectory);

        using var resource =
            Assembly.GetExecutingAssembly()
                .GetManifestResourceStream(
                    "RpcSoundcloud.Host.exe")
            ?? throw new InvalidOperationException(
                "Embedded native host not found.");

        string temporaryFile = HostExecutable + ".tmp";

        try
        {
            using (var destination = File.Create(temporaryFile))
            {
                resource.CopyTo(destination);
            }

            File.Move(temporaryFile, HostExecutable, true);
        }
        finally
        {
            if (File.Exists(temporaryFile))
                File.Delete(temporaryFile);
        }

        var manifest = new
        {
            name = HostName,
            description = "SoundCloud Discord Rich Presence",
            path = HostExecutable,
            type = "stdio",
            allowed_extensions = new[] { ExtensionId }
        };

        File.WriteAllText(
            ManifestPath,
            JsonSerializer.Serialize(
                manifest,
                new JsonSerializerOptions
                {
                    WriteIndented = true
                }));

        using var key =
            Registry.CurrentUser.CreateSubKey(RegistryPath);

        key.SetValue(
            "",
            ManifestPath,
            RegistryValueKind.String);
    }

    private static void Uninstall()
    {
        EnsureHostStopped();

        InstalledLauncher.RemoveShortcut();
        Registry.CurrentUser.DeleteSubKeyTree(
            RegistryPath,
            false);

        if (Directory.Exists(InstallDirectory))
        {
            Directory.Delete(
                InstallDirectory,
                recursive: true);
        }
    }

    private async void Install_Click(
        object sender,
        RoutedEventArgs e)
    {
        SetBusy(true);
        StatusMessage.Text = "Checking for updates...";

        try
        {
            EnsureHostStopped();
            string? update = null;
            try
            {
                update = await WindowsUpdater.DownloadUpdateAsync();
            }
            catch (Exception ex)
            {
                var choice = MessageBox.Show(
                    "Update check failed: " + ex.Message +
                    "\n\nInstall or repair using this local installer instead?",
                    "RPC SoundCloud", MessageBoxButton.YesNo, MessageBoxImage.Warning);
                if (choice != MessageBoxResult.Yes)
                {
                    StatusMessage.Text = "Update cancelled.";
                    return;
                }
            }

            if (update is not null)
            {
                EnsureHostStopped();
                WindowPlacement.Save(this);
                WindowsUpdater.StartReplacement(update);
                Application.Current.Shutdown();
                return;
            }

            await InstallLocalAsync();


        }
        catch (Exception ex)
        {
            StatusMessage.Text =
                "Installation failed: " + ex.Message;
        }
        finally
        {
            SetBusy(false);
            RefreshStatus();
        }
    }

    internal async Task InstallLocalAsync()
    {
        SetBusy(true);
        StatusMessage.Text = "Installing...";
        try
        {
            await Task.Run(Install);
            InstalledLauncher.Install();
            StatusMessage.Text = "Installed successfully. Reopen your browser.";
        }
        catch (Exception ex)
        {
            StatusMessage.Text = "Installation failed: " + ex.Message;
        }
        finally
        {
            SetBusy(false);
            RefreshStatus();
        }
    }

    private async void Uninstall_Click(
        object sender,
        RoutedEventArgs e)
    {
        var result = MessageBox.Show(
            "Remove the Windows companion and its local configuration?",
            "RPC SoundCloud",
            MessageBoxButton.YesNo,
            MessageBoxImage.Question);

        if (result != MessageBoxResult.Yes)
            return;

        SetBusy(true);

        try
        {
            if (InstalledLauncher.IsRunningInstalled)
            {
                EnsureHostStopped();
                InstalledLauncher.StartUninstallHelper();
                Application.Current.Shutdown();
                return;
            }
            await UninstallLocalAsync();
        }
        catch (Exception ex)
        {
            StatusMessage.Text = "Uninstallation failed: " + ex.Message;
        }
        finally
        {
            SetBusy(false);
            RefreshStatus();
        }
    }

    internal async Task UninstallLocalAsync()
    {
        SetBusy(true);
        try
        {
            await Task.Run(Uninstall);

            StatusMessage.Text =
                "Uninstallation completed successfully.";
        }
        catch (Exception ex)
        {
            StatusMessage.Text =
                "Uninstallation failed: " + ex.Message;
        }
        finally
        {
            SetBusy(false);
            RefreshStatus();
        }
    }

    private void Close_Click(
        object sender,
        RoutedEventArgs e)
    {
        Close();
    }
}
