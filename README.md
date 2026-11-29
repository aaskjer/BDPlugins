# BDPlugins

Plugins for [BetterDiscord](https://betterdiscord.app).

## Plugins

| Plugin | Description | Version |
|---|---|---|
| [Button Filter](ButtonFilter) | Hide any of Discord's buttons individually: chat bar, channel header, user panel, voice call screen and more. | 1.0.0 |

## Installation

1. Open the plugin's folder and download its `.plugin.js` file (on the file page: **Download raw file**).
2. In Discord, go to **User Settings → BetterDiscord → Plugins → Open Plugins Folder**, or open `%appdata%\BetterDiscord\plugins`.
3. Move the file into that folder and switch the plugin on in the plugin list.

Each plugin has an update URL, so BetterDiscord tells you when a new version is available.

## Repository layout

Every plugin has its own folder:

```
PluginName/
├── PluginName.plugin.js
└── README.md
```

New plugins get a folder like this and a row in the table above.

## License

[GPL-3.0](LICENSE)
