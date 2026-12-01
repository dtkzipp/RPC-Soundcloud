# RPC SoundCloud

Discord Rich Presence integration for SoundCloud, designed for Firefox and Zen Browser on Windows.

## Features

- Real-time track and artist information.
- Track artwork and artist avatar.
- Playback progress and timestamps.
- Direct links to SoundCloud.
- Automatic connection and recovery.
- Windows companion with a graphical installer.
- No Discord token required.

## Compatibility

| Component        | Requirements                           |
| ---------------- | -------------------------------------- |
| Browser          | Firefox 140+ or compatible Zen Browser |
| Operating system | Windows 10 / 11 (x64)                  |
| Discord          | Desktop application                    |
| SoundCloud       | Web player                             |

## Installation

1. Install the RPC SoundCloud browser extension.
2. Download and run the Windows companion installer.
3. Open Discord Desktop.
4. Visit SoundCloud and play a track.

The Windows companion is launched automatically by the browser through Native Messaging.

## Architecture

RPC SoundCloud consists of three components:

- **Browser extension:** retrieves SoundCloud playback metadata.
- **Native host:** communicates locally with Discord through IPC.
- **Windows installer:** installs and configures the native host.

## Development

### Requirements

- .NET 10 SDK
- Node.js
- PowerShell
- Firefox or Zen Browser

### Build

From the repository root:

```powershell
.\scripts\package-extension.ps1
.\scripts\package-windows.ps1
```

### Prepare distribution

```powershell
.\scripts\prepare-site.ps1
```

Generated packages are available in the `dist/` directory.

### Tests

```powershell
node tests/validate-extension.mjs
```

## Project structure

```text
RPC-Soundcloud/
├── extension-zen/
├── scripts/
├── site/
├── src/
│   ├── RpcSoundcloud.Host/
│   └── RpcSoundcloud.Setup/
├── tests/
├── .gitignore
├── README.md
└── RPC-Soundcloud.slnx
```

## Privacy

The extension processes SoundCloud playback metadata to provide Discord Rich Presence.

Native communication with Discord Desktop takes place locally. No Discord token or account credentials are required.

See the privacy policy in `site/privacy.html` for additional information.

## Disclaimer

RPC SoundCloud is an independent project developed by DtkZipp.

It is not affiliated with or endorsed by SoundCloud, Discord, Mozilla or Zen Browser.
