# LiquidGlass for Spicetify

A pastel pink, glassy Spotify theme inspired by Apple's Liquid Glass look, with a 3D Cover Flow view.

![Cover Flow](screenshots/coverflow.png)
![Home](screenshots/home.png)

## Features

- Frosted glass panels, floating pill-shaped player and Safari-style search bar
- Pastel pink color scheme, plus a dark glass scheme
- Animated background that picks up the color of the current album cover
- Cover Flow (Ctrl+Shift+F or the top bar button)
  - Tabs for your queue, playlists and saved albums
  - Scroll, drag or use the arrow keys to browse, Enter or click to play
- Liquid buttons that grow, glow and bounce
- Animated pink equalizer next to the current song

## Install

1. Install [Spicetify](https://spicetify.app).
2. Copy the `LiquidGlass` folder into your Spicetify `Themes` folder.
   On Windows it is `%APPDATA%\spicetify\Themes`. Run `spicetify path userdata` if you are not sure.
3. Run:

```bash
spicetify config current_theme LiquidGlass color_scheme Pastel
spicetify config inject_css 1 replace_colors 1 inject_theme_js 1
spicetify apply
```

To use the dark glass version, change `Pastel` to `Glass`.

## Uninstall

```bash
spicetify config current_theme "" color_scheme ""
spicetify apply
```

## Notes

- Tested with Spicetify 2.46 on the Spotify desktop app for Windows (December 2026).
- Spotify updates sometimes rename its interface. If something stops looking right, run `spicetify update` and `spicetify apply`, or open an issue.

---

## En español

Tema rosa pastel con efecto de vidrio para Spotify, inspirado en el estilo Liquid Glass de Apple, con una vista Cover Flow en 3D.

Para instalarlo, copia la carpeta `LiquidGlass` en `%APPDATA%\spicetify\Themes` y corre los comandos de arriba. El Cover Flow se abre con Ctrl+Shift+F.

## License

MIT, made by [Niurka Yupanqui](https://github.com/NiurkaVane11).
