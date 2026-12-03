using System.Diagnostics;
using System.Drawing;
using System.Windows;
using System.Windows.Threading;
using Forms = System.Windows.Forms;

namespace RpcSoundcloud.Setup;

internal static class UpdateNotification
{
    internal static void Show()
    {
        var resource = Application.GetResourceStream(new Uri("pack://application:,,,/Assets/app.ico"));
        using var stream = resource?.Stream ?? throw new InvalidOperationException("Notification icon unavailable.");
        using var original = new Icon(stream, 32, 32);
        var brand = (Icon)original.Clone();
        var icon = new Forms.NotifyIcon
        {
            Icon = brand,
            Text = "RPC SoundCloud",
            Visible = true,
            BalloonTipTitle = "RPC SoundCloud | Update available",
            BalloonTipText = "A new Windows version is ready. Click to open the installer.",
            BalloonTipIcon = Forms.ToolTipIcon.None
        };
        var timer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(30) };
        bool closed = false;
        void Close()
        {
            if (closed) return;
            closed = true;
            timer.Stop();
            icon.Visible = false;
            icon.Dispose();
            brand.Dispose();
            Application.Current.Shutdown();
        }
        void Open()
        {
            if (closed) return;
            try { Process.Start(new ProcessStartInfo(InstalledLauncher.Executable) { UseShellExecute = true }); }
            finally { Close(); }
        }
        icon.BalloonTipClicked += (_, _) => Open();
        icon.MouseClick += (_, e) => { if (e.Button == Forms.MouseButtons.Left) Open(); };
        timer.Tick += (_, _) => Close();
        icon.ShowBalloonTip(10000);
        timer.Start();
    }
}
