# Recipe Scaler

A minimalist, zero-backend static web app to paste any ingredient list, scale servings in one tap, and convert between cups, spoons, grams, milliliters, and ounces using common ingredient densities. Works on iPhone, iPad, Android phones and tablets, and desktop browsers.

- **Status:** `v001 · Beta` (pending initial GitHub Pages publication)
- **Live URL (planned):** `https://peterkuo.github.io/recipe-scaler/`
- **Directory:** [TaiOne Web Apps](https://peterkuo.github.io/webApps/)

## Core Features

- **Instant Scaling:** Tap `0.5×`, `1×`, `1.5×`, `2×`, `3×`, enter custom decimals/fractions, or adjust **Servings (From → To)**.
- **Smart Ingredient Parsing:** Supports mixed fractions (`1 1/2 cups`), Unicode fractions (`½`, `¾`), ranges (`2-3 cloves`), and Chinese ingredient-first formats (`低筋麵粉 1又1/2 杯`, `半杯 細砂糖`, `2 個 洋蔥`).
- **Density-Aware Unit Conversion:** Switch between **Original**, **Metric (g/ml)**, and **US (cup/tbsp)** with 50+ built-in culinary densities (flours, sugars, butter, honey, soy sauce, rice, oils, salts, spices, and more). Values marked `≈` are density estimates.
- **Oven Temperature Safety:** Temperatures (`350°F`, `180°C`) and pan dimensions (`9x13 inch`) are never multiplied by the scale factor. Metric/US modes convert `°F ↔ °C` safely.
- **Cup Standard Preference:** Switch between US Kitchen (`240 ml`), Metric (`250 ml`), and Japanese/Taiwan (`200 ml`) cups inside **? → Preferences**.
- **Cook-Along Checkboxes, Quick Converter & JSON Backup:** Check off ingredients while prepping, run single-item conversions in the collapsible **Quick Converter**, and save/export/import recipes as JSON locally.

## Privacy & Page Views

All recipes, preferences, saved lists, and JSON backups stay 100% on your device inside browser storage. No account, no ads, no third-party scripts, and no runtime CDN dependencies.

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page views under the fixed path `/recipe-scaler/` with a fixed title and a random cache buster. URL parameters, fragments, recipes, and actions are never sent. Local previews, offline launches, and downloaded HTML files skip counting.

## Updates and Offline Use

Browser tabs check for a new release when opened or reloaded. An installed app keeps a separate copy and only updates when you tap **? → Check for updates and install**. Both modes keep their last complete copy for offline use.

Press `Ctrl+S` / `⌘S` or open **? → Download offline HTML** to save a standalone single-file copy. The downloaded HTML stays on its version even online; download again to get a newer release.

- **iPhone / iPad:** Open in Safari → Share → Add to Home Screen.
- **Android:** Open in Chrome → `⋮` menu → Install or Add to Home screen.

## Languages

Automatically follows your browser’s primary language (falling back to English if unsupported) and supports 18 UI languages inside **? → Preferences**.

## Version History

Open **? → Version history** while online to open or download older published builds. Each archived version runs in isolation with separate preferences.

## Development

Requires Node.js 22.15+ (or 24+) and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/). Publish from a clean `main` branch via `node tools/publish.mjs` (or through the single-lane GH publisher queue for initial launch).

## Author and License

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
