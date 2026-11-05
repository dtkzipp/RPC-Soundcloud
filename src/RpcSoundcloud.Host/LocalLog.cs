namespace RpcSoundcloud.Host;

/// <summary>Best-effort local error log. Never write native messages to stdout.</summary>
public static class LocalLog
{
    private static readonly string Folder = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "RPC-Soundcloud", "logs");
    private static readonly string FilePath = Path.Combine(Folder, "host-errors.log");

    public static void Write(Exception exception)
    {
        try
        {
            Directory.CreateDirectory(Folder);
            if (File.Exists(FilePath) && new FileInfo(FilePath).Length > 512 * 1024)
            {
                File.Move(FilePath, Path.Combine(Folder, "host-errors.old.log"), overwrite: true);
            }
            File.AppendAllText(FilePath,
                $"[{DateTimeOffset.Now:yyyy-MM-dd HH:mm:ss zzz}] {exception.GetType().Name}: {exception.Message}{Environment.NewLine}");
        }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }
}
