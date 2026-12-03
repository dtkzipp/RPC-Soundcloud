using System.Diagnostics;
using System.Drawing;
using System.Windows.Threading;
using Forms = System.Windows.Forms;

namespace RpcSoundcloud.Setup;

internal static class UpdateNotification
{
    internal static void Show()
    {
        var icon = new Forms.NotifyIcon
        {
            Icon = SystemIcons.Information,
            Text = "RPC SoundCloud",
            Visible = true,
            BalloonTipTitle = "RPC SoundCloud update available",
            BalloonTipText = "Open RPC SoundCloud from the Start menu to update.",
            BalloonTipIcon = Forms.ToolTipIcon.Info
        };
        var timer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(25) };
        void Close()
        {
            timer.Stop();
            icon.Visible = false;
            icon.Dispose();
            System.Windows.Application.Current.Shutdown();
        }
        icon.BalloonTipClicked += (_, _) =>
        {
            try { Process.Start(new ProcessStartInfo(InstalledLauncher.Executable) { UseShellExecute = true }); }
            finally { Close(); }
        };
        timer.Tick += (_, _) => Close();
        icon.ShowBalloonTip(10000);
        timer.Start();
    }
}
