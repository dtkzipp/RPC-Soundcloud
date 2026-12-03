using System.IO;
using System.Runtime.InteropServices;
using System.Security;
using System.Windows;
using System.Windows.Media.Imaging;
using Microsoft.Win32;
using Windows.Data.Xml.Dom;
using Windows.UI.Notifications;

namespace RpcSoundcloud.Setup;

internal static class UpdateNotification
{
    internal const string AppId = "dtkzipp.RPCSoundCloud";
    internal const string ActivationUri = "rpc-soundcloud-update:open";
    private const string IdentityKey = @"Software\Classes\AppUserModelId\" + AppId;
    private const string ProtocolKey = @"Software\Classes\rpc-soundcloud-update";
    private static string LogoPath => Path.Combine(InstalledLauncher.DirectoryPath, "notification-logo.png");

    [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
    private static extern int SetCurrentProcessExplicitAppUserModelID(string appId);

    internal static void Register()
    {
        Directory.CreateDirectory(InstalledLauncher.DirectoryPath);
        var resource = Application.GetResourceStream(new Uri("pack://application:,,,/Assets/app.ico"));
        using (var stream = resource?.Stream ?? throw new InvalidOperationException("Notification logo unavailable."))
        {
            var decoder = new IconBitmapDecoder(stream, BitmapCreateOptions.PreservePixelFormat, BitmapCacheOption.OnLoad);
            var frame = decoder.Frames.OrderByDescending(item => item.PixelWidth).First();
            var encoder = new PngBitmapEncoder();
            encoder.Frames.Add(BitmapFrame.Create(frame));
            using var output = File.Create(LogoPath);
            encoder.Save(output);
        }

        using (var identity = Registry.CurrentUser.CreateSubKey(IdentityKey))
        {
            identity.SetValue("DisplayName", "RPC SoundCloud");
            identity.SetValue("IconUri", LogoPath);
            identity.SetValue("IconBackgroundColor", "FF141416");
            identity.SetValue("CustomActivator", "{8965DF9B-6247-4DBD-BB4F-1A7FDC9BAA91}");
        }
        using (var protocol = Registry.CurrentUser.CreateSubKey(ProtocolKey))
        {
            protocol.SetValue("", "URL:RPC SoundCloud update");
            protocol.SetValue("URL Protocol", "");
            using var command = protocol.CreateSubKey(@"shell\open\command");
            command.SetValue("", "\"" + InstalledLauncher.Executable + "\" \"%1\"");
        }
    }

    internal static void Show()
    {
        var exitCode = 0;
        try
        {
            if (!File.Exists(InstalledLauncher.Executable)) throw new FileNotFoundException("Installed launcher unavailable.");
            Register();
            Marshal.ThrowExceptionForHR(SetCurrentProcessExplicitAppUserModelID(AppId));
            var image = SecurityElement.Escape(new Uri(LogoPath).AbsoluteUri);
            var xml = new XmlDocument();
            xml.LoadXml($"""
                <toast activationType="protocol" launch="{ActivationUri}">
                  <visual>
                    <binding template="ToastGeneric">
                      <image placement="appLogoOverride" src="{image}" />
                      <text>Update available</text>
                      <text>A new version of RPC SoundCloud is ready. Open the installer to update.</text>
                    </binding>
                  </visual>
                  <actions>
                    <action content="Open installer" activationType="protocol" arguments="{ActivationUri}" />
                  </actions>
                </toast>
                """);
            var toast = new ToastNotification(xml) { Tag = "update", Group = "windows" };
            ToastNotificationManager.CreateToastNotifier(AppId).Show(toast);
        }
        catch (Exception ex)
        {
            exitCode = 1;
            try { File.AppendAllText(Path.Combine(InstalledLauncher.DirectoryPath, "notification-errors.log"), DateTimeOffset.UtcNow + " " + ex + Environment.NewLine); }
            catch { }
        }
        finally { Application.Current.Shutdown(exitCode); }
    }

    internal static void Unregister()
    {
        try { ToastNotificationManager.History.Clear(AppId); } catch { }
        Registry.CurrentUser.DeleteSubKeyTree(IdentityKey, false);
        Registry.CurrentUser.DeleteSubKeyTree(ProtocolKey, false);
    }
}
