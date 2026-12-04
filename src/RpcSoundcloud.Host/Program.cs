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
DateTimeOffset retryAfter = DateTimeOffset.MinValue;
const int MinRpcIntervalSeconds = 4;
bool discordConnected = false;

using var updateCancellation = new CancellationTokenSource();
var updateTask = UpdateCheck.RunAsync(updateCancellation.Token);
try
{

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
            // Snapshot the preference once; the same value controls the key and payload.
            var shareTrackLink = valid && DiscordIpc.IsTrackLinkEnabled();
            var key = valid
                ? $"{song.Title}|{song.Artist}|{song.Url}|{song.ArtistUrl}|{song.Cover}|{song.Avatar}|{song.Duration}|{shareTrackLink}"
                : "idle";

            // Detect seeks by comparing SoundCloud's actual playhead against the
            // expected position since the last successful RPC update.
            var expected = lastPosition + (now - lastPositionTime).TotalSeconds;
            var seeked = valid && key == lastKey && lastPositionTime != DateTimeOffset.MinValue
                && Math.Abs(song.Elapsed - expected) >= 4.0;
            var changed = key != lastKey;
            // Rapid skipping can trigger Discord RPC rate limits. Always
            // retain the newest message, but send at most once every 4 seconds.
            // The extension republishes periodically, so skipped transitions
            // are replaced by the latest song rather than queued stale songs.
            if (now >= retryAfter &&
                (changed || seeked || now - lastUpdate >= TimeSpan.FromSeconds(15)) &&
                now - lastUpdate >= TimeSpan.FromSeconds(MinRpcIntervalSeconds))
            {
                await discord.SetAsync(valid ? song : null, appId!, shareTrackLink, CancellationToken.None);
                lastKey = key;
                lastUpdate = now;
                lastPosition = song.Elapsed;
                lastPositionTime = now;
                retryAfter = DateTimeOffset.MinValue;
                discordConnected = true;
            }
            await NativeMessaging.WriteAsync(output, new { ok = true, connected = discordConnected, playing = valid }, CancellationToken.None);
        }
        catch (Exception ex)
        {
            discord.Dispose();
            discordConnected = false;
            LocalLog.Write(ex);
            lastKey = null;
            lastPositionTime = DateTimeOffset.MinValue;
            retryAfter = DateTimeOffset.UtcNow.AddSeconds(5);
            Console.Error.WriteLine(ex);
            await NativeMessaging.WriteAsync(output,
                new { ok = false, connected = false, error = ex.Message }, CancellationToken.None);
        }
    }
}
}
finally
{
    await updateCancellation.CancelAsync();
    await updateTask;
}
