# RPC SoundCloud

[![Windows release](https://img.shields.io/github/v/release/dtkzipp/RPC-Soundcloud?label=Windows%20release&color=FF5500)](https://github.com/dtkzipp/RPC-Soundcloud/releases/latest)
[![Firefox extension](https://img.shields.io/badge/Firefox%20extension-0.7.1-FF5500)](https://addons.mozilla.org/firefox/addon/rpc-soundcloud/)
![Windows](https://img.shields.io/badge/Windows-10%20%2F%2011-0078D4)
![Firefox](https://img.shields.io/badge/Firefox-140%2B-FF7139)
[![Discord community](https://img.shields.io/badge/Discord-Community-5865F2?logo=discord&logoColor=white)](https://discord.gg/N45NKhdVJn)

**Free SoundCloud Discord Rich Presence (RPC) for Firefox and Zen Browser on Windows 10 and 11.**

Show what you're listening to on SoundCloud directly on your Discord profile, including song titles, artists, album artwork, playback progress and track links. No Discord token, account login or separately hosted server is required.

Independently created and developed by **dtkzipp**.

[Official website](https://rpc-soundcloud.pages.dev/) ·
[Downloads](https://rpc-soundcloud.pages.dev/downloads.html) ·
[Installation guide](https://rpc-soundcloud.pages.dev/installation.html) ·
[Privacy Policy](https://rpc-soundcloud.pages.dev/privacy.html) ·
[Firefox Add-ons](https://addons.mozilla.org/firefox/addon/rpc-soundcloud/) ·
[Latest Windows release](https://github.com/dtkzipp/RPC-Soundcloud/releases/latest) ·
[Official Discord server](https://discord.gg/N45NKhdVJn)

## Discord Rich Presence

<table>
  <tr>
    <th>Your view</th>
    <th>Public view</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/discord-own-view.png" alt="SoundCloud listening activity on your own Discord profile" width="350" />
    </td>
    <td>
      <img src="./assets/discord-public-view.png" alt="SoundCloud Discord Rich Presence with track artwork and playback progress" width="350" />
    </td>
  </tr>
</table>

Other Discord users can interact with your listening activity
through two dedicated buttons:

- **Listen on SoundCloud** — Open the currently playing track on SoundCloud.
- **View Artist Profile** — Visit the artist's SoundCloud profile.

Both buttons update automatically based on the current track
when their corresponding URLs are available.

## Features

- Real-time track and artist information.
- Track artwork and artist avatars.
- Playback progress and timestamps.
- Direct links to SoundCloud.
- Automatic connection and recovery.
- Connection status interface.
- Windows companion with a graphical installer.
- No Discord authentication token required.
- No dedicated telemetry server.

## Compatibility

| Component        | Requirements                           |
| ---------------- | -------------------------------------- |
| Operating system | Windows 10 / 11 (x64)                  |
| Browser          | Firefox 140+ or compatible Zen Browser |
| Discord          | Desktop application                    |
| SoundCloud       | Web player                             |

## Installation

1. Visit the [official downloads page](https://rpc-soundcloud.pages.dev/downloads.html).
2. Install the [signed browser extension v0.7.1](https://addons.mozilla.org/firefox/downloads/file/5334799/rpc_soundcloud-0.7.1.xpi) ([Mozilla version history](https://addons.mozilla.org/fr/firefox/addon/rpc-soundcloud/versions/)).
3. Completely close Firefox and Zen Browser, then download and install the [Windows companion](https://github.com/dtkzipp/RPC-Soundcloud/releases/latest).
4. Open Discord Desktop and reopen your browser.
5. Visit SoundCloud and play a track.

The Windows companion is launched automatically through Native Messaging.

[Download RPC SoundCloud](https://rpc-soundcloud.pages.dev/downloads.html)

## Windows updates

The Windows companion checks for stable releases and notifies you when an update is available. Open the RPC SoundCloud shortcut and select **Install / Update / Repair** to install an available update.

- Completely close Firefox and Zen Browser before installing, updating or uninstalling.
- The installer checks the release version and SHA-256 checksum before launching an update.
- The update check contacts GitHub without sending playback metadata or account credentials.
- No automatic installation or startup task is added.

Windows companion and browser extension versions are maintained independently. See the [changelog](./CHANGELOG.md) for version history.

## Official downloads & security

> [!WARNING]
> **Official downloads only.** Download RPC SoundCloud through the [official website](https://rpc-soundcloud.pages.dev/downloads.html), [official GitHub releases](https://github.com/dtkzipp/RPC-Soundcloud/releases) or the [official Mozilla Add-ons listing](https://addons.mozilla.org/firefox/addon/rpc-soundcloud/).
>
> Third-party builds, modified installers and unofficial redistributions are not verified or endorsed by dtkzipp. A fork may be legitimate, but its binaries are not official releases. Compare the Windows installer's SHA-256 checksum with the reference published by this repository before running it. If you suspect impersonation or tampering, do not install the file and report it in the [official Discord server](https://discord.gg/N45NKhdVJn). A matching checksum does not guarantee software safety.

> [!IMPORTANT]
> The browser extension is signed by Mozilla. The Windows installer is currently unsigned and may trigger a Windows SmartScreen warning. SHA-256 checksums help detect corrupted downloads but do not replace code signing.

The source code and build instructions are available for inspection. Public source code is not a security guarantee.

## Architecture

RPC SoundCloud consists of three main components:

- **Browser extension:** retrieves SoundCloud playback metadata and manages synchronization.
- **Native host:** communicates locally with Discord Desktop through IPC.
- **Windows installer:** installs and configures the native messaging host.

## Technology Stack

- C#
- .NET 10
- WPF / XAML
- JavaScript
- HTML / CSS
- PowerShell
- WebExtensions API
- Native Messaging
- Discord IPC

## Building from Source

### Requirements

- .NET 10 SDK
- Node.js
- PowerShell
- Firefox or Zen Browser

### Clone the repository

```powershell
git clone https://github.com/dtkzipp/RPC-Soundcloud.git
cd RPC-Soundcloud
```

### Build the browser extension

```powershell
.\scripts\package-extension.ps1
```

### Build the Windows companion

```powershell
.\scripts\package-windows.ps1
```

Generated packages are available in the `dist/` directory.

### Prepare website distribution

```powershell
.\scripts\prepare-site.ps1
```

### Run validation tests

```powershell
node tests/validate-extension.mjs
```

### Publish a Windows release (maintainers)

After committing the version changes, create and push a new `windows-vX.Y.Z` tag:

```powershell
git tag windows-vX.Y.Z
git push origin windows-vX.Y.Z
```

GitHub Actions builds and publishes the installer and its SHA-256 checksum. The downloads page automatically selects the latest stable Windows release. A regular push does not publish an update.

## Project Structure

```text
RPC-Soundcloud/
├── browser-extension/
├── scripts/
├── site/
├── src/
│   ├── RpcSoundcloud.Host/
│   └── RpcSoundcloud.Setup/
├── tests/
├── .gitignore
├── .prettierignore
├── README.md
└── RPC-Soundcloud.slnx
```

## Privacy

RPC SoundCloud processes SoundCloud playback metadata to provide Discord Rich Presence.

Native communication with Discord Desktop takes place locally.

The project does not request Discord authentication tokens, account passwords, microphone access or camera access.

For more information, read the [Privacy Policy](https://rpc-soundcloud.pages.dev/privacy.html).

## Community & support

Join the [official RPC SoundCloud Discord server](https://discord.gg/N45NKhdVJn) for announcements, release updates, support and community discussions.

Bug reports and feature suggestions can also be submitted through [GitHub Issues](https://github.com/dtkzipp/RPC-Soundcloud/issues).

Please include relevant information about your operating system, browser and extension version.

Do not include personal credentials or sensitive information.

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) for version history
and release notes.

## Author & Credits

**dtkzipp — Original creator and developer.**

## License

RPC SoundCloud is distributed under a custom
Non-Commercial Source License.

The project is free to use, inspect, modify and redistribute
for non-commercial purposes.

Commercial exploitation, paid redistribution and removal
of the original attribution are prohibited.

See the [LICENSE](./LICENSE) file for full terms.

Copyright © 2026 dtkzipp.

Third-party components and trademarks remain the property of their respective owners.

## Disclaimer

RPC SoundCloud is an independent project.

It is not affiliated with, sponsored by or endorsed by SoundCloud, Discord, Mozilla or Zen Browser.
