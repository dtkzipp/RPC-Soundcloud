using System.Text.Json.Serialization;

namespace RpcSoundcloud.Host;

public sealed record SongSnapshot
{
    [JsonPropertyName("type")] public string Type { get; init; } = "track";
    [JsonPropertyName("title")] public string Title { get; init; } = "";
    [JsonPropertyName("artist")] public string Artist { get; init; } = "";
    [JsonPropertyName("url")] public string Url { get; init; } = "";
    [JsonPropertyName("artistUrl")] public string ArtistUrl { get; init; } = "";
    [JsonPropertyName("bio")] public string Bio { get; init; } = "";
    [JsonPropertyName("cover")] public string Cover { get; init; } = "";
    [JsonPropertyName("avatar")] public string Avatar { get; init; } = "";
    [JsonPropertyName("playing")] public bool Playing { get; init; }
    [JsonPropertyName("elapsed")] public double Elapsed { get; init; }
    [JsonPropertyName("duration")] public double Duration { get; init; }
}
