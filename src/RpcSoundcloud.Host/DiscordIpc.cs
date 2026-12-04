using System.Buffers.Binary;
using System.IO.Pipes;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace RpcSoundcloud.Host;

/// <summary>Minimal Discord local RPC transport. No Discord login token required.</summary>
public sealed class DiscordIpc : IDisposable
{
    private NamedPipeClientStream? _pipe;
    private string? _applicationId;
    private const int MaxFrameBytes = 1024 * 1024;

    public async Task SetAsync(SongSnapshot? song, string applicationId, CancellationToken ct)
    {
        await EnsureConnectedAsync(applicationId, ct);
        object? activity = null;
        if (song is { Playing: true } && !string.IsNullOrWhiteSpace(song.Title))
        {
            var trackUrl = ValidSoundCloudUrl(song.Url, profileOnly: false);
            var artistUrl = ValidSoundCloudUrl(song.ArtistUrl, profileOnly: true);
            var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            var elapsed = (long)Math.Clamp(song.Elapsed, 0, 86400);
            var duration = song.Duration > 0 && song.Duration <= 86400
                ? (long)Math.Ceiling(song.Duration)
                : 0;
            if (duration > 0) elapsed = Math.Min(elapsed, duration);
            var start = now - elapsed;
            // Both timestamps create a Listening progress bar. Without a known
            // duration, Discord shows only the elapsed listening timer.
            object timestamps;
            if (duration > 0)
                timestamps = new { start, end = start + duration };
            else
                timestamps = new { start };
            var cover = ValidCover(song.Cover) ? song.Cover : "soundcloud";

            // Discord's state is the visible second line under the song title.
            // Use the profile's own short description, without inventing text.
            var bio = string.IsNullOrWhiteSpace(song.Bio)
                ? ""
                : song.Bio.Trim().Replace("\r", " ").Replace("\n", " ");
            var artist = string.IsNullOrWhiteSpace(song.Artist) ? "SoundCloud" : song.Artist.Trim();
            var state = Trim(
                string.IsNullOrWhiteSpace(bio) ? artist : artist + " — " + bio,
                125);
            var buttons = new List<object>();
            if (trackUrl is not null)
                buttons.Add(new { label = "Listen on SoundCloud", url = trackUrl });
            if (artistUrl is not null)
                buttons.Add(new { label = "View Artist Profile", url = artistUrl });

            activity = new
            {
                type = 2,
                details = Trim(song.Title, 125),
                state,
                timestamps,
                assets = new
                {
                    large_image = cover,
                    large_text = PublicTrackLink(trackUrl),
                    small_image = ValidCover(song.Avatar) ? song.Avatar : null,
                    small_text = ValidCover(song.Avatar) ? Trim(artist, 125) : null
                },
                buttons = buttons.Count == 0 ? null : buttons
            };
        }

        await SendFrameAsync(1, new
        {
            cmd = "SET_ACTIVITY",
            args = new { pid = Environment.ProcessId, activity },
            nonce = Guid.NewGuid().ToString("N")
        }, ct);
        // Discord replies to command frames. Reading the acknowledgement also keeps
        // its IPC buffer from accumulating unsolicited responses.
        using var reply = await ReadFrameAsync(ct);
        if (reply.RootElement.TryGetProperty("evt", out var evt)
            && evt.ValueKind == JsonValueKind.String && evt.GetString() == "ERROR")
            throw new IOException("Discord a refusé la mise à jour : " + reply.RootElement);
    }

    private async Task EnsureConnectedAsync(string applicationId, CancellationToken ct)
    {
        if (_pipe is { IsConnected: true } && _applicationId == applicationId) return;
        Dispose();
        for (var i = 0; i < 10; i++)
        {
            var pipe = new NamedPipeClientStream(".", $"discord-ipc-{i}", PipeDirection.InOut, PipeOptions.Asynchronous);
            try
            {
                using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
                timeout.CancelAfter(TimeSpan.FromMilliseconds(350));
                await pipe.ConnectAsync(timeout.Token);
                _pipe = pipe;
                await SendFrameAsync(0, new { v = 1, client_id = applicationId }, ct);
                using var ready = await ReadFrameAsync(ct);
                if (!ready.RootElement.TryGetProperty("evt", out var evt)
                    || evt.GetString() != "READY")
                    throw new IOException("Discord n'a pas confirmé la connexion RPC.");
                _applicationId = applicationId;
                return;
            }
            catch (Exception ex) when (ex is IOException or OperationCanceledException or TimeoutException)
            {
                pipe.Dispose();
                _pipe = null;
                if (ct.IsCancellationRequested) throw;
            }
        }
        throw new IOException("Discord n'est pas accessible. Ouvre l'application Discord sur Windows.");
    }

    private async Task SendFrameAsync(int opcode, object payload, CancellationToken ct)
    {
        if (_pipe is not { IsConnected: true }) throw new IOException("Discord déconnecté.");
        var json = JsonSerializer.SerializeToUtf8Bytes(payload, new JsonSerializerOptions
        {
            DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
        });
        var bytes = new byte[json.Length + 8];
        BinaryPrimitives.WriteInt32LittleEndian(bytes.AsSpan(0, 4), opcode);
        BinaryPrimitives.WriteInt32LittleEndian(bytes.AsSpan(4, 4), json.Length);
        json.CopyTo(bytes.AsSpan(8));
        await _pipe.WriteAsync(bytes, ct);
        await _pipe.FlushAsync(ct);
    }

    private async Task<JsonDocument> ReadFrameAsync(CancellationToken ct)
    {
        if (_pipe is null) throw new IOException("Discord déconnecté.");
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(5));
        var header = new byte[8];
        await _pipe.ReadExactlyAsync(header, timeout.Token);
        var opcode = BinaryPrimitives.ReadInt32LittleEndian(header);
        var size = BinaryPrimitives.ReadInt32LittleEndian(header.AsSpan(4));
        if (opcode == 2 || size < 0 || size > MaxFrameBytes)
            throw new IOException("Discord a interrompu la connexion RPC.");
        var data = new byte[size];
        await _pipe.ReadExactlyAsync(data, timeout.Token);
        return JsonDocument.Parse(data);
    }

    // Optional public artwork tooltip; no additional network request or telemetry.
    private static string? PublicTrackLink(string? trackUrl)
    {
        if (trackUrl is null || Encoding.UTF8.GetByteCount(trackUrl) > 128 ||
            !Uri.TryCreate(trackUrl, UriKind.Absolute, out var uri)) return null;
        var parts = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length != 2 || parts[1] == "sets" ||
            new[] { "search", "discover", "you", "stream", "charts", "stations", "upload" }.Contains(parts[0], StringComparer.OrdinalIgnoreCase))
            return null;
        var marker = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "RPC-Soundcloud", "share-track-link.enabled");
        return File.Exists(marker) ? trackUrl : null;
    }

    private static string? ValidSoundCloudUrl(string? value, bool profileOnly)
    {
        if (string.IsNullOrWhiteSpace(value) || value.Length > 512
            || !Uri.TryCreate(value, UriKind.Absolute, out var url)
            || url.Scheme != Uri.UriSchemeHttps
            || !url.Host.Equals("soundcloud.com", StringComparison.OrdinalIgnoreCase))
            return null;

        if (profileOnly && (url.AbsolutePath.Trim('/').Length == 0
            || url.AbsolutePath.Trim('/').Contains('/'))) return null;

        return url.GetLeftPart(UriPartial.Path);
    }

    // Discord supports publicly reachable HTTPS URLs as Rich Presence artwork.
    // SoundCloud serves the official artwork on its image CDN (sndcdn.com).
    private static bool ValidCover(string? cover)
    {
        if (string.IsNullOrWhiteSpace(cover) || cover.Length > 300
            || !Uri.TryCreate(cover, UriKind.Absolute, out var uri)
            || uri.Scheme != Uri.UriSchemeHttps) return false;
        var host = uri.Host;
        return host.Equals("sndcdn.com", StringComparison.OrdinalIgnoreCase)
            || host.EndsWith(".sndcdn.com", StringComparison.OrdinalIgnoreCase)
            || host.Equals("soundcloud.com", StringComparison.OrdinalIgnoreCase)
            || host.EndsWith(".soundcloud.com", StringComparison.OrdinalIgnoreCase);
    }

    private static string Trim(string value, int max) => value.Length > max ? value[..max] : value;
    public void Dispose()
    {
        _pipe?.Dispose();
        _pipe = null;
        _applicationId = null;
    }
}
