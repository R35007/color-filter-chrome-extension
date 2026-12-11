<div align="center">

<img src="assets/icons/icon128.png" alt="Color Filter logo" width="96" height="96">

# Color Filter

**Dark mode, inverted colors and 30+ color presets for any website.**

![Manifest V3](https://img.shields.io/badge/manifest-v3-4285F4)
![Chrome 123+](https://img.shields.io/badge/chrome-123%2B-34A853)
![No dependencies](https://img.shields.io/badge/dependencies-none-lightgrey)

[Features](#features) • [Installation](#installation) • [Usage](#usage) •
[Filters](#predefined-filters) • [How it works](#how-it-works) •
[Project structure](#project-structure)

</div>

Color Filter is a lightweight browser extension that recolors web pages with
CSS and SVG filters. Use it as a quick dark mode, invert harsh white pages,
warm up colors for night reading, go grayscale to reduce distraction, or just
give a site a whole new look. Settings can apply to every site or be tuned and
remembered for a single site.

<p align="center">
  <img src="assets/preview/preview-1.png" alt="Color Filter popup in dark theme, showing the Current page tab with predefined filter thumbnails, an Invert colors switch and adjustment sliders" width="32%">
  <img src="assets/preview/preview-2.png" alt="Color Filter popup in light theme with the same filter thumbnails, Invert colors switch and adjustment sliders" width="32%">
  <img src="assets/preview/preview-3.png" alt="Expanded filter picker showing a grid of preset filters such as Sepia, Teal white, Warm sea, Red sunset and Thermal, with Cancel and OK buttons" width="32%">
</p>

## Features

- **Invert colors** with one switch to turn bright pages dark.
- **[32 predefined filters](#predefined-filters)**, including Sepia, Teal
  white, Sea, Red sunset, X-rays and Posterize, plus artistic effects like
  Halftone, Oil paint and Neon glow.
- **Fine-grained adjustments** for brightness, contrast, saturation,
  grayscale, blur, sepia and hue.
- **Live preview**: changes apply to the page as you drag a slider or pick a
  filter.
- **Global or per-site settings**: set a default for every site, then
  override it for the current page.
- **Remember for this site** saves a page's settings permanently. Without it,
  page settings last only for the current browser session.
- **Active style indicator** next to the theme switch shows whether a global
  (blue) or page (amber) style is applied, with a tooltip listing the active
  effects.
- **System, light and dark popup themes** with a smooth reveal transition.
- **Keyboard and screen reader friendly** popup with tabs, radio groups,
  focus management and live announcements.
- **No tracking, no network requests, no dependencies.** Everything stays in
  your browser's extension storage.

## Installation

Color Filter isn't published to a store yet, so you'll need to load it as an
unpacked extension. It requires Chrome 123 or later, or another
Chromium-based browser such as Microsoft Edge.

1. Download or clone this repository.
2. Open `chrome://extensions` (or `edge://extensions` in Edge).
3. Turn on **Developer mode**.
4. Select **Load unpacked** and choose the project folder (the one that
   contains `manifest.json`).
5. Pin **Color Filter** to your toolbar for quick access.

> [!NOTE]
> On install, the extension injects itself into tabs that are already open, so
> you don't need to reload them before using it.

## Usage

Select the Color Filter icon in the toolbar to open the popup. It has two tabs:

| Tab              | What it controls                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| **Current page** | Settings for the site in the active tab. These override the global settings for that site only. |
| **Global**       | Default settings used on every site that doesn't have its own page settings.                    |

Each tab lets you:

1. **Pick a predefined filter** from the strip, or select **Expand** to browse
   every filter in a grid, then select **OK**.
2. **Toggle Invert colors** and adjust the sliders under **Adjustments**.
3. **Reset** to clear the settings for that scope.

On the **Current page** tab, check **Remember for this site** to keep the
settings for that site (by origin, such as `https://example.com`) across
browser restarts.

> [!TIP]
> Turning on **Invert colors** automatically sets **Hue** to `180°` for a
> natural-looking dark mode. You can adjust **Hue** afterward to your liking.

> [!WARNING]
> Filters marked **Heavy** (Turbulence, Noise, Grain, Halftone, Oil paint,
> Prism glitch, Neon glow, Drops and Fluffy) are more demanding to render and
> can slow down scrolling on large or animated pages.

### Settings priority

When several settings could apply to a page, Color Filter uses the first one
that exists:

1. Settings you're previewing in the popup
2. Temporary page settings for this browser session
3. Page settings saved with **Remember for this site**
4. Global settings

## Predefined filters

Every preview below shows the same sample image. Here's the original, with no
filter applied:

<p><img src="assets/filters/none.png" alt="Original sample image: a coral sun over dark mountains and a sandy foreground" width="96"></p>

You can combine any predefined filter with **Invert colors** and the
**Adjustments** sliders.

### Color tones

These filters convert the page to grayscale, then remap dark and light areas
to a new color palette, so the whole page takes on a single color theme.

<table>
  <tr>
    <td align="center"><img src="assets/filters/sepia.png" alt="Sepia filter preview" width="96"><br>Sepia</td>
    <td align="center"><img src="assets/filters/teal-white.png" alt="Teal white filter preview" width="96"><br>Teal white</td>
    <td align="center"><img src="assets/filters/teal-lightgreen.png" alt="Teal light green filter preview" width="96"><br>Teal light green</td>
    <td align="center"><img src="assets/filters/warm-sea.png" alt="Warm sea filter preview" width="96"><br>Warm sea</td>
    <td align="center"><img src="assets/filters/sea.png" alt="Sea filter preview" width="96"><br>Sea</td>
    <td align="center"><img src="assets/filters/red-sunset.png" alt="Red sunset filter preview" width="96"><br>Red sunset</td>
  </tr>
  <tr>
    <td align="center"><img src="assets/filters/dark-blue-sepia.png" alt="Dark blue sepia filter preview" width="96"><br>Dark blue sepia</td>
    <td align="center"><img src="assets/filters/dark-green-sepia.png" alt="Dark green sepia filter preview" width="96"><br>Dark green sepia</td>
    <td align="center"><img src="assets/filters/thermal.png" alt="Thermal filter preview" width="96"><br>Thermal</td>
    <td align="center"><img src="assets/filters/purple-sepia.png" alt="Purple sepia filter preview" width="96"><br>Purple sepia</td>
    <td align="center"><img src="assets/filters/cherry-icecream.png" alt="Cherry ice cream filter preview" width="96"><br>Cherry ice cream</td>
    <td align="center"><img src="assets/filters/spring-grass.png" alt="Spring grass filter preview" width="96"><br>Spring grass</td>
  </tr>
  <tr>
    <td align="center"><img src="assets/filters/red-sunset-with-purple.png" alt="Red sunset with purple filter preview" width="96"><br>Red sunset with purple</td>
    <td align="center"><img src="assets/filters/gold-sunset.png" alt="Gold sunset filter preview" width="96"><br>Gold sunset</td>
    <td align="center"><img src="assets/filters/dark-crimson-sepia.png" alt="Dark crimson sepia filter preview" width="96"><br>Dark crimson sepia</td>
    <td align="center"><img src="assets/filters/blackCurrant-and-mint.png" alt="Blackcurrant and mint filter preview" width="96"><br>Blackcurrant and mint</td>
    <td align="center"><img src="assets/filters/x-rays.png" alt="X-rays filter preview" width="96"><br>X-rays</td>
    <td align="center"><img src="assets/filters/warm-x-rays.png" alt="Warm X-rays filter preview" width="96"><br>Warm X-rays</td>
  </tr>
  <tr>
    <td align="center"><img src="assets/filters/golden-x-rays.png" alt="Golden X-rays filter preview" width="96"><br>Golden X-rays</td>
    <td align="center"><img src="assets/filters/purple-warm.png" alt="Purple warm filter preview" width="96"><br>Purple warm</td>
    <td align="center"><img src="assets/filters/green-pink-acid.png" alt="Green pink acid filter preview" width="96"><br>Green pink acid</td>
    <td align="center"><img src="assets/filters/yellow-blue-acid.png" alt="Yellow blue acid filter preview" width="96"><br>Yellow blue acid</td>
  </tr>
</table>

### Effects

These filters change texture and shape rather than just color. Effects marked
**Heavy** use more processing power while you scroll.

<table>
  <tr>
    <td align="center"><img src="assets/filters/posterize.png" alt="Posterize filter preview" width="96"><br>Posterize</td>
    <td align="center"><img src="assets/filters/turbulence.png" alt="Turbulence filter preview" width="96"><br>Turbulence<br><sub>Heavy</sub></td>
    <td align="center"><img src="assets/filters/noise.png" alt="Noise filter preview" width="96"><br>Noise<br><sub>Heavy</sub></td>
    <td align="center"><img src="assets/filters/grain.png" alt="Grain filter preview" width="96"><br>Grain<br><sub>Heavy</sub></td>
    <td align="center"><img src="assets/filters/halftone.png" alt="Halftone filter preview" width="96"><br>Halftone<br><sub>Heavy</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/filters/oil-paint.png" alt="Oil paint filter preview" width="96"><br>Oil paint<br><sub>Heavy</sub></td>
    <td align="center"><img src="assets/filters/prism-glitch.png" alt="Prism glitch filter preview" width="96"><br>Prism glitch<br><sub>Heavy</sub></td>
    <td align="center"><img src="assets/filters/neon-glow.png" alt="Neon glow filter preview" width="96"><br>Neon glow<br><sub>Heavy</sub></td>
    <td align="center"><img src="assets/filters/drops.png" alt="Drops filter preview" width="96"><br>Drops<br><sub>Heavy</sub></td>
    <td align="center"><img src="assets/filters/fluffy.png" alt="Fluffy filter preview" width="96"><br>Fluffy<br><sub>Heavy</sub></td>
  </tr>
</table>
## How it works

A content script runs at `document_start` on every page, so the filter is
applied before the page is painted and you don't see a flash of the original
colors. The script combines the selected SVG filter and the CSS filter
functions into a single `filter` value on the page's root `<html>` element.
If the page has no background color, the script gives it the default page
background so inverted pages turn dark instead of staying transparent.

Settings are stored in `chrome.storage`:

- `storage.local` holds the global settings, remembered site settings and the
  popup theme.
- `storage.session` holds temporary page settings, which are cleared when the
  browser closes.

### Permissions

| Permission                 | Why it's needed                                                        |
| -------------------------- | ---------------------------------------------------------------------- |
| `storage`                  | Save global settings, per-site settings and the popup theme.           |
| `scripting`                | Inject the filter script into tabs that were open before installation. |
| `activeTab`                | Send settings from the popup to the current tab.                       |
| Host access (`<all_urls>`) | Apply the filter automatically on every site you visit.                |

> [!IMPORTANT]
> Browsers don't allow extensions to run on internal pages such as
> `chrome://` or `edge://` pages and the extension stores. The popup shows a
> message and disables page controls on those pages.

## Project structure

```text
├── manifest.json          # Extension manifest (MV3)
├── popup.html             # Popup markup
├── styles/
│   └── popup.css          # Popup styles and theme tokens
├── js/
│   ├── background.js      # Service worker: default settings and tab injection
│   ├── content/
│   │   └── content.js     # Applies filters to pages
│   ├── popup/             # Popup logic (ES modules)
│   │   ├── main.js        # Entry point and state handling
│   │   ├── controls.js    # Sliders and the Invert colors switch
│   │   ├── filter-picker.js
│   │   ├── theme.js       # System, light and dark popup themes
│   │   └── ...
│   └── shared/            # Used by both the popup and the content script
│       ├── filters.svg.js # SVG filter definitions and presets
│       ├── settings.js    # Defaults, validation and storage keys
│       └── filter-string.js
└── assets/
    ├── filters/           # Filter previews used in this README
    ├── icons/             # Extension icons
    ├── preview/           # Screenshots used in this README
    └── thumbs/            # Sample image for filter previews in the popup
```

There's no build step. Edit the files, then select **Reload** on the extension
card in `chrome://extensions` to see your changes.
