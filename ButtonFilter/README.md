# Button Filter

Hides individual Discord buttons completely, without leaving gaps. Every button has its own switch in the plugin settings.

**[Download ButtonFilter.plugin.js](https://raw.githubusercontent.com/aaskjer/BDPlugins/main/ButtonFilter/ButtonFilter.plugin.js)** (right-click → *Save link as…*), then put it into your BetterDiscord plugins folder.

## What it can hide

The settings are grouped by where the buttons are on screen:

| Category | Buttons |
|---|---|
| Top Bar | Back, Forward (desktop app only), Inbox, Help |
| Server List | Discover, Add a Server |
| Channel List | Invite to Server, Boost Goal, Show All (voice channels) |
| Direct Messages List | Nitro Home, Shop, Quests |
| Voice Connected Panel | Camera, Share Your Screen, Start an Activity, Soundboard |
| Game Panel | Stream Game and the other game panel buttons |
| User Panel | Mute, Deafen, the option arrows next to them, User Settings |
| Channel Header | Threads, Notification Settings, Pinned Messages, Member List, Search, Show Chat, DM buttons (calls, profile, add friends) and more |
| Chat Bar | Send a Gift, GIF, Sticker, Emoji, Apps |
| Voice Call Screen | Mute, Camera, the option arrows next to them, Share Your Screen, Start an Activity, Soundboard, More Options, Disconnect, Pop Out, Full Screen, Invite to Voice, Choose an Activity |
| Custom Buttons | Any other button, by its exact tooltip text |

Buttons that Discord only shows sometimes (for example in DMs or during a call) are added to their category once they have been on screen.

When every button in a bar or group is hidden, the empty bar or group is hidden as well.

## How it works

Buttons are recognised by markers in Discord's code (React keys, component code, icon names) rather than by their tooltip text, so the plugin works with Discord in any language. Hiding is done with a stylesheet, so it survives Discord redrawing its interface.

## Notes

- While **Show All (voice channels)** is hidden, collapsed voice channels can't be expanded.
- **Start Voice/Video Call (DMs)** hides both call buttons, because Discord draws them as one item.
