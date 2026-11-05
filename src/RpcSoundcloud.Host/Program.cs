using System.Text.Json;
using RpcSoundcloud.Host;

// IMPORTANT: stdout is reserved for native messaging frames. Log only to stderr.
var input = Console.OpenStandardInput();
var output = Console.OpenStandardOutput();
using var discord = new DiscordIpc();
var configPath = Path.Combine(AppContext.BaseDirectory, "config.json");
var lastUpdate = DateTimeOffset.MinValue;
string? lastKey = null;

while (true)
{
    JsonDocument? message;
    try { message = await NativeMessaging.ReadAsync(input, CancellationToken.None); }
    catch (Exception ex) { Console.Error.WriteLine(ex); break; }
    if (message is null) break;
    using (message)
    {
        try
        {
            if (!File.Exists(configPath))
                throw new FileNotFoundException("config.json absent. Exécute scripts/install.ps1.");
            using var config = JsonDocument.Parse(await File.ReadAllTextAsync(configPath));
            var appId = config.RootElement.GetProperty("discordApplicationId").GetString();
            if (string.IsNullOrWhiteSpace(appId) || !appId.All(char.IsDigit))
                throw new InvalidDataException("Discord Application ID invalide dans config.json.");

            var song = message.RootElement.Deserialize<SongSnapshot>()
                ?? throw new InvalidDataException("Message SoundCloud invalide.");
            var valid = song.Type == "track" && song.Playing && !string.IsNullOrWhiteSpace(song.Title);
            var key = valid ? $"{song.Title}|{song.Artist}|{song.Url}|{song.ArtistUrl}|{song.Bio}|{song.Cover}|{song.Avatar}" : "idle";
            if (key != lastKey || DateTimeOffset.UtcNow - lastUpdate > TimeSpan.FromSeconds(15))
            {
                await discord.SetAsync(valid ? song : null, appId, CancellationToken.None);
                lastKey = key;
                lastUpdate = DateTimeOffset.UtcNow;
            }
            await NativeMessaging.WriteAsync(output, new { ok = true, playing = valid }, CancellationToken.None);
        }
        catch (Exception ex)
        {
            discord.Dispose();
            lastKey = null;
            Console.Error.WriteLine(ex);
            await NativeMessaging.WriteAsync(output,
                new { ok = false, error = ex.Message }, CancellationToken.None);
        }
    }
}
