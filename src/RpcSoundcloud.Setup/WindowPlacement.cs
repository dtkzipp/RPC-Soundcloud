using System.IO;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Windows;
using System.Windows.Interop;
using Forms = System.Windows.Forms;
using Drawing = System.Drawing;

namespace RpcSoundcloud.Setup;

internal static class WindowPlacement
{
    private static string StatePath => Path.Combine(InstalledLauncher.DirectoryPath, "window-position.json");
    private sealed record Position(int X, int Y, string Monitor);
    [StructLayout(LayoutKind.Sequential)]
    private struct Rect { public int Left, Top, Right, Bottom; }
    [DllImport("user32.dll")] private static extern bool GetWindowRect(IntPtr hwnd, out Rect rect);
    [DllImport("user32.dll")] private static extern bool SetWindowPos(IntPtr hwnd, IntPtr after, int x, int y, int cx, int cy, uint flags);

    internal static void Restore(Window window)
    {
        var handle = new WindowInteropHelper(window).Handle;
        if (!GetWindowRect(handle, out var rect)) return;
        var width = rect.Right - rect.Left;
        var height = rect.Bottom - rect.Top;
        Position? saved = null;
        try { if (File.Exists(StatePath)) saved = JsonSerializer.Deserialize<Position>(File.ReadAllText(StatePath)); }
        catch { }
        var screen = saved is null ? Forms.Screen.PrimaryScreen :
            Forms.Screen.AllScreens.FirstOrDefault(s => s.DeviceName == saved.Monitor);
        screen ??= Forms.Screen.PrimaryScreen ?? Forms.Screen.AllScreens.FirstOrDefault();
        if (screen is null) return;
        var area = screen.WorkingArea;
        int x = saved is not null && screen.DeviceName == saved.Monitor ? saved.X : area.Left + (area.Width - width) / 2;
        int y = saved is not null && screen.DeviceName == saved.Monitor ? saved.Y : area.Top + (area.Height - height) / 2;
        x = Math.Clamp(x, area.Left, Math.Max(area.Left, area.Right - width));
        y = Math.Clamp(y, area.Top, Math.Max(area.Top, area.Bottom - height));
        SetWindowPos(handle, IntPtr.Zero, x, y, 0, 0, 0x0015);
    }

    internal static void Save(Window window)
    {
        try
        {
            if (!Directory.Exists(InstalledLauncher.DirectoryPath) || window.WindowState != WindowState.Normal) return;
            var handle = new WindowInteropHelper(window).Handle;
            if (!GetWindowRect(handle, out var rect)) return;
            var screen = Forms.Screen.FromRectangle(Drawing.Rectangle.FromLTRB(rect.Left, rect.Top, rect.Right, rect.Bottom));
            var state = new Position(rect.Left, rect.Top, screen.DeviceName);
            File.WriteAllText(StatePath, JsonSerializer.Serialize(state));
        }
        catch { }
    }
}
