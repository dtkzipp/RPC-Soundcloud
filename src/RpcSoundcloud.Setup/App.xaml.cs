using System.Windows;

namespace RpcSoundcloud.Setup;

public partial class App : Application
{
    protected override async void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        ShutdownMode = ShutdownMode.OnExplicitShutdown;
        bool install = e.Args.Length == 1 && e.Args[0] == "--install-update";
        if (e.Args.Length == 3 && e.Args[0] == "--replace-installer" &&
            int.TryParse(e.Args[1], out var parent))
        {
            try
            {
                await WindowsUpdater.ReplaceAndRestartAsync(parent, e.Args[2]);
                Shutdown();
                return;
            }
            catch (Exception ex)
            {
                MessageBox.Show("The original installer could not be replaced: " + ex.Message +
                    "\nThe downloaded installer can still update the companion. Save it for future use from: " +
                    Environment.ProcessPath, "RPC SoundCloud", MessageBoxButton.OK, MessageBoxImage.Warning);
                install = true;
            }
        }

        var window = new MainWindow();
        MainWindow = window;
        ShutdownMode = ShutdownMode.OnMainWindowClose;
        window.Show();
        if (install) await window.InstallLocalAsync();
    }
}
