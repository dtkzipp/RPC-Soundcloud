using System.Text.Json;
using RpcSoundcloud.Host;

// IMPORTANT: stdout is reserved for native messaging frames. Log only to stderr.
var input = Console.OpenStandardInput();
var output = Console.OpenStandardOutput();
using var discord = new DiscordIpc();
const string DefaultDiscordApplicationId = "1567987858822922350";
var configPath = Path.Combine(AppContext.BaseDirectory, "config.json");
var lastUpdate = DateTimeOffset.MinValue;
string? lastKey = null;
double lastPosition = 0;
DateTimeOffset lastPositionTime = DateTimeOffset.MinValue;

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
            // The public Discord Application ID is built in. A local config
            // remains optional for testing another application without rebuilding.
            var appId = DefaultDiscordApplicationId;
            if (File.Exists(configPath))
            {
                using var config = JsonDocument.Parse(await File.ReadAllTextAsync(configPath));
                if (config.RootElement.TryGetProperty("discordApplicationId", out var configured)
                    && configured.ValueKind == JsonValueKind.String)
                {
                    var value = configured.GetString();
                    if (!string.IsNullOrWhiteSpace(value))
                        appId = value;
                }
            }
            if (!appId.All(char.IsDigit))
                throw new InvalidDataException("Discord Application ID invalide.");

            var song = message.RootElement.Deserialize<SongSnapshot>()
                ?? throw new InvalidDataException("Message SoundCloud invalide.");
            var valid = song.Type == "track" && song.Playing && !string.IsNullOrWhiteSpace(song.Title);
            var now = DateTimeOffset.UtcNow;
            var key = valid
                ? $"{song.Title}|{song.Artist}|{song.Url}|{song.ArtistUrl}|{song.Bio}|{song.Cover}|{song.Avatar}|{song.Duration}"
                : "idle";

            // Detect seeks by comparing SoundCloud's actual playhead against the
            // expected position since the last successful RPC update.
            var expected = lastPosition + (now - lastPositionTime).TotalSeconds;
            var seeked = valid && key == lastKey && lastPositionTime != DateTimeOffset.MinValue
                && Math.Abs(song.Elapsed - expected) >= 4.0;
            var changed = key != lastKey;
            if (changed || seeked || now - lastUpdate >= TimeSpan.FromSeconds(15))
            {
                await discord.SetAsync(valid ? song : null, appId!, CancellationToken.None);
                lastKey = key;
                lastUpdate = now;
                lastPosition = song.Elapsed;
                lastPositionTime = now;
            }
            await NativeMessaging.WriteAsync(output, new { ok = true, playing = valid }, CancellationToken.None);
        }
        catch (Exception ex)
        {
            discord.Dispose();
            lastKey = null;
            lastPositionTime = DateTimeOffset.MinValue;
            Console.Error.WriteLine(ex);
            await NativeMessaging.WriteAsync(output,
                new { ok = false, error = ex.Message }, CancellationToken.None);
        }
    }
}
