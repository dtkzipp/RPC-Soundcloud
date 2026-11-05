using System.Buffers.Binary;
using System.Text.Json;

namespace RpcSoundcloud.Host;

/// <summary>Firefox native messaging uses a 4-byte little-endian length before each JSON message.</summary>
public static class NativeMessaging
{
    private const int MaxBytes = 1024 * 1024;
    public static async Task<JsonDocument?> ReadAsync(Stream input, CancellationToken cancellationToken)
    {
        var header = new byte[4];
        var first = await input.ReadAsync(header.AsMemory(0, 1), cancellationToken);
        if (first == 0) return null;
        await input.ReadExactlyAsync(header.AsMemory(1, 3), cancellationToken);
        var length = BinaryPrimitives.ReadInt32LittleEndian(header);
        if (length <= 0 || length > MaxBytes)
            throw new InvalidDataException("Message natif de taille incorrecte.");
        var buffer = new byte[length];
        await input.ReadExactlyAsync(buffer, cancellationToken);
        return JsonDocument.Parse(buffer);
    }

    public static async Task WriteAsync(Stream output, object value, CancellationToken cancellationToken)
    {
        var bytes = JsonSerializer.SerializeToUtf8Bytes(value);
        var frame = new byte[bytes.Length + 4];
        BinaryPrimitives.WriteInt32LittleEndian(frame, bytes.Length);
        bytes.CopyTo(frame.AsSpan(4));
        await output.WriteAsync(frame, cancellationToken);
        await output.FlushAsync(cancellationToken);
    }
}
