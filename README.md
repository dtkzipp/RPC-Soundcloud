# RPC SoundCloud

[![Windows release](https://img.shields.io/github/v/release/dtkzipp/RPC-Soundcloud?label=Windows%20release&color=FF5500)](https://github.com/dtkzipp/RPC-Soundcloud/releases/latest)
[![Firefox extension](https://img.shields.io/badge/Firefox%20extension-0.7.1-FF5500)](https://addons.mozilla.org/firefox/addon/rpc-soundcloud/)
![Windows](https://img.shields.io/badge/Windows-10%20%2F%2011-0078D4)
![Firefox](https://img.shields.io/badge/Firefox-140%2B-FF7139)
![Maintained](https://img.shields.io/badge/maintained-yes-2ea44f)

**Free SoundCloud Discord Rich Presence (RPC) for Firefox and Zen Browser on Windows 10 and 11.**

Show what you're listening to on SoundCloud directly on your Discord profile, including song titles, artists, album artwork, playback progress and track links. No Discord token, account login or separately hosted server is required.

Independently created and developed by **dtkzipp**.

[Official website](https://rpc-soundcloud.pages.dev/) ·
[Downloads](https://rpc-soundcloud.pages.dev/downloads.html) ·
[Installation guide](https://rpc-soundcloud.pages.dev/installation.html) ·
[Privacy Policy](https://rpc-soundcloud.pages.dev/privacy.html) ·
[Firefox Add-ons](https://addons.mozilla.org/firefox/addon/rpc-soundcloud/) ·
[Latest Windows release](https://github.com/dtkzipp/RPC-Soundcloud/releases/latest)

## Overview

RPC SoundCloud connects your SoundCloud listening activity to Discord Rich Presence through a browser extension and a lightweight Windows companion.

The integration communicates locally with Discord Desktop without requiring account credentials or authentication tokens.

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

## Installation — SoundCloud Rich Presence for Discord

1. Visit the [official downloads page](https://rpc-soundcloud.pages.dev/downloads.html).
2. Install the [signed browser extension v0.7.1](https://addons.mozilla.org/firefox/downloads/file/5334799/rpc_soundcloud-0.7.1.xpi) ([Mozilla version history](https://addons.mozilla.org/fr/firefox/addon/rpc-soundcloud/versions/)).
3. Completely close Firefox and Zen Browser, then download and install the [Windows companion](https://github.com/dtkzipp/RPC-Soundcloud/releases/latest).

4. Open Discord Desktop.
5. Visit SoundCloud and play a track.

The Windows companion is launched automatically through Native Messaging.

[Download RPC SoundCloud](https://rpc-soundcloud.pages.dev/downloads.html)

## Frequently asked questions

**Can I display SoundCloud on Discord like Spotify?** Yes. RPC SoundCloud displays web-player listening activity through Discord Rich Presence, including track details, artwork and playback progress.

**Do I need to run my own server or provide a Discord token?** No. The browser extension communicates with the Windows companion through Native Messaging, and the companion connects locally to Discord Desktop.

**Does it support Chrome, macOS or Linux?** The supported configuration is Firefox or Zen Browser on 64-bit Windows 10/11 with Discord Desktop.

**Is RPC SoundCloud free?** Yes, for non-commercial use under the repository's license. The Windows installer is currently unsigned; see the security information below.

## Windows updates

From Windows 0.8.3, the installer keeps a copy in the current user's local application data and creates a Start menu shortcut named RPC SoundCloud. From Windows 0.8.4, installation and repair also create a desktop shortcut with the same name. The original download can be deleted after successful installation. From Windows 0.8.7, the native companion checks for stable releases at startup if due and approximately once an hour while running, sharing the check interval across host instances. It can display one Windows notification per new version. Checks stop when the native companion exits. No startup task or automatic installation is added. Close the browser before applying an update. Uninstall removes both shortcuts and installed files. Windows notifications may be suppressed by system settings.

Starting with Windows installer 0.8.0, Install / Update / Repair checks public GitHub Releases for newer stable Windows packages. The installer verifies the SHA-256 checksum and version before launching the replacement. Close Firefox and Zen before updating the companion. If GitHub cannot be reached, local installation is offered explicitly. Older installers must be downloaded again once to gain this feature.

The update check contacts GitHub and does not send playback metadata or account credentials. Checksums protect against corrupted downloads; they are not a substitute for code signing.

Windows releases are independent of browser extension releases. To publish a new Windows version, commit your changes, then create and push a new version tag:

```powershell
git tag windows-v0.8.0
git push origin windows-v0.8.0
```

GitHub Actions builds and publishes the installer and its checksum. The official downloads page automatically selects the latest stable Windows release and displays the matching version, file size and GitHub asset SHA-256. The download URL is pinned to the selected release to keep the installer and checksum consistent. No Cloudflare R2 upload or manual checksum update is required. Use a new, higher version tag for every subsequent Windows release. A regular push does not publish an update. The workflow can also be run manually to build a test artifact without publishing.

## Windows Security & Code Signing

> [!IMPORTANT]
> The Windows installer is currently unsigned. Windows SmartScreen may display a security warning.

RPC SoundCloud is a free and independently developed project.

Due to the cost of obtaining a code-signing certificate, Authenticode signing is currently not financially accessible to the developer.

For transparency, the source code and build instructions are publicly available for independent inspection and compilation.

Public source code does not constitute a security guarantee. Users should evaluate the software before installing it.

Code signing may be introduced in a future release.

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

## Feedback & Issues

Bug reports and feature suggestions can be submitted through [GitHub Issues](https://github.com/dtkzipp/RPC-Soundcloud/issues).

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
