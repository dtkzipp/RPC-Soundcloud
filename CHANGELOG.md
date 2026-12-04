# Changelog

All notable changes to RPC SoundCloud are documented in this file.

## Windows [0.8.13]

- Treat track-link preference changes as presence changes, while preserving the four-second RPC rate limit.
- Use one preference snapshot per update so rapid toggles converge to the latest setting on subsequent browser messages.
- Ignore artist biography changes when deciding whether to refresh Discord presence.
- Browser extension unchanged.

## Windows [0.8.12]

- Display only the artist name in Discord's activity state, without profile biography or location.
- Replace visible artwork tooltip URLs with optional clickable title and artwork URLs.
- Preserve the existing opt-in preference; browser extension unchanged.

## Windows [0.8.11]

- Refine the installer layout and add a dark, rounded scrollbar.
- Group preferences in a dedicated card with an accessible toggle.
- Preserve the existing track-link setting and browser extension.

## Windows [0.8.10]

- Optional exact SoundCloud track URL in the public Discord artwork tooltip, disabled by default.
- Can be enabled or disabled in the Windows companion installer after installation.
- No additional network service or listening telemetry; browser extension unchanged.
- Links exceeding Discord's tooltip limit are not published in the tooltip.

## Windows [0.8.9]

- Simplify the installer layout with compact integration details and browser-closure notice.
- Keep action buttons visible and allow scrolling for longer status messages.
- Browser extension unchanged.

## Windows [0.8.8]

- Display a clear browser-closure notice in the installer and on the official downloads page.
- Check that the native host has stopped before downloading or launching an installer update.
- Browser extension unchanged.

## Windows [0.8.7]

- Check for Windows updates approximately every hour while the native companion is running, without restarting the browser.
- Share the check interval and notification state across host instances.
- Stop periodic checks when the native companion exits.
- Browser extension unchanged.

## Windows [0.8.6]

- Native branded Windows toast with application identity and SoundCloud logo.
- Open installer action and notification activation through the installed launcher.
- Remove notification registration on uninstall.

## Windows [0.8.5]

- Branded update notification without the generic information symbol.
- Restore the installer window to its last monitor and position, with a primary-screen fallback.
- Preserve window position across updates.

## Windows [0.8.4]

- Create a desktop shortcut alongside the Start menu shortcut on install and repair.
- Remove both shortcuts on uninstall.
- Browser extension unchanged.

## Windows [0.8.3]

- Permanent installer and Start menu shortcut.
- Optional Windows notification when a newer release is detected by the companion.
- Uninstall support when launched from the installed shortcut.

## Windows [0.8.2]

- Added the branded multi-resolution Windows installer icon.
- Browser extension unchanged.

## Windows [0.8.1]

- Refined installer layout, typography and integration details.
- Visual update for testing the Windows installer upgrade from 0.8.0.
- Browser extension unchanged.

## Windows [0.8.0]

- Versioned Windows updates through GitHub Releases with SHA-256 verification.

## [0.7.1] - Released

- Signed browser extension available via [Mozilla Firefox Add-ons](https://addons.mozilla.org/fr/firefox/addon/rpc-soundcloud/versions/).

### Added

- Official website and installation guide links in the extension.
- Public source code links on the official website.
- Prominent Windows code-signing notices.
- Non-commercial source license with mandatory attribution.

### Improved

- Project documentation and build instructions.
- Security and privacy transparency.
- Website navigation and accessibility.

### Website and community

- Dedicated support page and Discord community integration.
- Release history and detailed troubleshooting documentation.
- Installer checksum verification instructions.

## [0.7.0]

### Features

- Discord Rich Presence integration for SoundCloud.
- Windows companion with a graphical installer.
- Browser extension connection status interface.
- Automatic connection and recovery.
- Real-time playback synchronization.
- Dedicated project website.
