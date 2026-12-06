# SiPage 2.0 — a card desk inside a SiYuan tab

SiPage adds a tab type to SiYuan. Instead of a document, the tab shows a card desk: a wallpaper backdrop with cards laid out on a grid. Cards can be dragged, resized, opened in a detail sheet, and embedded into ordinary documents as interactive blocks.

The plugin does not modify SiYuan itself; uninstalling it leaves documents and data untouched. Requires SiYuan **3.6.5** or newer; current version **2.0.7**.

- Repository: <https://github.com/mm-o/siyuan-sipage>
- Changelog: [CHANGELOG.md](CHANGELOG.md)
- Issues: <https://github.com/mm-o/siyuan-sipage/issues>

![Card desk — light](https://745201.xyz/siyuan-sipage/2.0/01-hero-light.webp)

![Card desk — dark](https://745201.xyz/siyuan-sipage/2.0/02-hero-dark.webp)

## Capabilities

| Capability | Detail |
| --- | --- |
| Tab form | The desk is a tab; coexists with document tabs and splits, can be pinned |
| Entry points | Top bar icon, command palette ("Open SiPage"), custom hotkey, sidebar dock |
| Cards | 20 kinds; the same card can be placed multiple times with independent size and data |
| Sizes | Grid driven, cell 24–36 px, cards adjustable from 2×2 to 16×16 cells |
| Detail | Sheets support drag, corner resize, pin, and fullscreen; pinned sheets stop dimming the desk |
| Materials | Liquid glass, native SiYuan, Material 3 — material and control geometry only |
| Wallpaper | 9 sources with blur and mask; favorites are written into the workspace |
| Embedding | Inserted as HTML blocks, stay interactive and remount with the document |

## Install

1. SiYuan → Settings → Bazaar → Plugins, search **SiPage**（思页）
2. Install, then enable it in the same panel
3. A SiPage icon appears in the top bar; click it to open the desk

<details>
<summary>Build from source (development only)</summary>

```bash
pnpm install --frozen-lockfile
pnpm build            # produces dist/ (plugin.json, index.js, index.css)
```

Copy the contents of `dist/` to `<workspace>/data/plugins/siyuan-sipage/`, then enable it under Settings → Bazaar → Downloaded.
</details>

## Opening the desk

Three equivalent entry points: the top bar icon, the command palette item "Open SiPage", or a hotkey you bind under Settings → Keymap.

## Desk operations

### Add a card

Click **＋** in the top-right tool group (or right-click the desk → Add card). Select a row in the card library; the right column shows a live preview of that card and how many copies are already placed. Click "Add to desk". Multiple copies of one card can have different sizes, positions and data.

### Detail and fullscreen

- Click a card to open its detail sheet; `Esc` closes it. Cards carry no floating buttons — one card, one action.
- The expand button in the sheet header makes the card fill the screen; the exit button or `Esc` returns.
- Sheets can be dragged by the header, re-centered by double-clicking it, and resized from the corners.
- The pin button keeps a sheet open: the backdrop stops dimming and outside clicks no longer close it, so several sheets can stay open at once.

### Arrange mode and sizes

1. Click the grid button in the tool group (or right-click → Arrange desk). A dot grid appears and a toolbar floats at the bottom.
2. Drag the card body to move it; drag the edge handles to resize in whole cells.
3. Keyboard: arrow keys move, Shift + arrow keys resize.
4. At a size limit the handle dims but still drags back.
5. `Esc` or the toolbar check button leaves arrange mode.

### Tidy up

"Tidy up" (toolbar, or right-click the desk) performs 2D back-filling in card order: two empty cells below the time area, one cell between cards and on both sides, rows that do not fit stay empty. Card sizes never change.

![Arrange mode](https://745201.xyz/siyuan-sipage/2.0/03-arrange.webp)

## The 22 cards

In each figure below, the top row shows the same card at small / medium / large sizes, and the lower part is the detail sheet.

### Clock

Dot-matrix and flip-clock forms; layout adapts automatically to horizontal or vertical placement. Detail shows a full-screen flip clock. 3×3 to 16×16.

![Clock](https://745201.xyz/siyuan-sipage/2.0/card-clock.webp)

### Calendar

Today's information, month grid and lunar terms, with dots marking scheduled days. Detail has three columns: almanac (solar term, zodiac, constellation, moon phase, 建除, auspicious/inauspicious activities), the month grid (year, month, holidays), and agenda / today's diary / habits. 2×2 to 16×16.

![Calendar](https://745201.xyz/siyuan-sipage/2.0/card-calendar.webp)

### Daily English

One English sentence with a Chinese gloss, readable aloud from the card.

![Daily English](https://745201.xyz/siyuan-sipage/2.0/card-english.webp)

### Daily quote

One sentence per day over a wallpaper backdrop.

![Daily quote](https://745201.xyz/siyuan-sipage/2.0/card-yiyan.webp)

### Daily poem

A classical poem with dynasty and author; click to switch. Detail adds translation and annotations.

![Daily poem](https://745201.xyz/siyuan-sipage/2.0/card-shici.webp)

### Weather

Current temperature, feels-like, humidity and wind, plus hourly and 7-day forecasts; the backdrop follows the sky. Detail manages places: city search, IP-based district lookup, multiple saved places. 2×2 to 16×16.

![Weather](https://745201.xyz/siyuan-sipage/2.0/card-weather.webp)

### Countdown

Anniversaries and target dates grouped by category; detail shows categories, event cards and creation.

![Countdown](https://745201.xyz/siyuan-sipage/2.0/card-countdown.webp)

### Writing heatmap

One cell per day, shade = blocks created or modified that day. Detail shows the whole year plus active days and streaks.

![Writing heatmap](https://745201.xyz/siyuan-sipage/2.0/card-heatmap.webp)

### Pomodoro

25-minute focus and 5-minute rest by default; start and reset from the card. Detail adjusts durations, sound and vibration, and lists today's sessions.

![Pomodoro](https://745201.xyz/siyuan-sipage/2.0/card-pomodoro.webp)

### Daily note

Block count, word count, open todos and the first lines of a given day's diary. Detail uses the native SiYuan editor; the month grid switches days. An unwritten day shows an empty state and starts writing on click without pre-creating a document. 2×2 to 16×16.

![Diary](https://745201.xyz/siyuan-sipage/2.0/card-daily.webp)

### Quick note

Type a line, press Enter, and it is appended to today's diary. Formats: plain text, todo, timestamp; the target document can be any document. Detail shows recent entries.

![Quick note](https://745201.xyz/siyuan-sipage/2.0/card-quicknote.webp)

### Agenda memo

Today / this week / overdue / done / memo sections; checking an item completes it. Items without a date land in the inbox.

![Agenda](https://745201.xyz/siyuan-sipage/2.0/card-memo.webp)

### Doc stats

Document count, word count, created today, last seven days, arranged as a tile block. Detail adds a radar chart, notebook sunburst, top-five documents and per-notebook breakdown. Sizes step by 3 cells (3×3 up to 12).

![Document stats](https://745201.xyz/siyuan-sipage/2.0/card-docstats.webp)

### Quick open

One document per cell, opened in a tab on click. Detail lists the added documents (drag to sort, remove) and offers search plus recent documents.

![Quick open](https://745201.xyz/siyuan-sipage/2.0/card-quickopen.webp)

### Recent docs

The 1–8 most recently updated documents, opened on click; detail expands to 16.

![Recent documents](https://745201.xyz/siyuan-sipage/2.0/card-recent.webp)

### Quick search

Full-text search from the card: arrow keys to select, Enter to open in a tab. Detail adds scope filters (all / title / body) and recent searches.

![Quick search](https://745201.xyz/siyuan-sipage/2.0/card-quicksearch.webp)

### Condition docs

Turns a query into a card. Eleven built-in views (not updated in 7 days, created today, modified today, created in the last 7 days, no tags, has todos, most referenced, …), or write your own read-only SELECT. Detail switches views, edits SQL and restores defaults.

![Condition documents](https://745201.xyz/siyuan-sipage/2.0/card-condition.webp)

### Shortcuts

Reuses SiYuan toolbar actions (global search, command palette, daily note, appearance mode, back/forward, various panels), one per cell; the same action can be added repeatedly. Sizes step by 2 cells (from 2×2).

![Shortcuts](https://745201.xyz/siyuan-sipage/2.0/card-shortcut.webp)

### SiYuan block

Renders any block or a whole document block as-is: tables, code blocks, outlines. A transparent click layer covers the card, so a click anywhere opens the detail where the block is editable. Detail accepts a block ID or a document title search.

![SiYuan block](https://745201.xyz/siyuan-sipage/2.0/card-block.webp)

### Habit tracker

One habit per row; clicking the circle checks it for today. Goal types: check, count, duration. Detail has three columns: habit list, that habit's month grid (cells show the day's amount), and icon/goal settings.

![Habits](https://745201.xyz/siyuan-sipage/2.0/card-habit.webp)

### Flashcards

Question on the front, answer on the back; tap (or press Space) to flip, then grade yourself — Again / Hard / Easy sets the next review (from 10 minutes, doubling up to 60 days). Edit, add, remove cards and reset progress in details.

![Flashcards](https://745201.xyz/siyuan-sipage/2.0/card-flashcard.webp)

### Bookshelf

The SiReader shelf in isometric 3D: spines in a row, each with an index and a vertical title; clicking a book pulls it out to reveal its cover, and clicking the cover opens the book in SiReader. Data comes through SiReader's read-only event bridge (`sireader:request-books` / `sireader:books` / `sireader:open-book`) — no book data is copied. When SiReader is not installed the card says so. Layout adapts to the card size: books per row, type scale, author line and pager are all derived from the card's pixel size. 3×3 to 12×12.

![Bookshelf](https://745201.xyz/siyuan-sipage/2.0/card-bookshelf.webp)
## Card library and settings

**＋** opens the card library. Selecting a card shows its live preview, placed count and an "Add to desk" button.

![Card library](https://745201.xyz/siyuan-sipage/2.0/06-library.webp)

Component settings apply to the whole desk:

- Style: liquid glass (default), native SiYuan, Material 3
- Layout: cell edge 24–36 px; captions under cards (card name plus current state, drawn outside the card)
- Motion: entrance toggle, duration, per-block and per-character stagger
- Card: radius, glass blur, glass opacity, shadow, hover lift
- Sheet: pane opacity
- Wallpaper: blur, mask

Double-click any slider to restore its default.

![Component settings](https://745201.xyz/siyuan-sipage/2.0/05-settings-cards.webp)

## Wallpaper

Nine sources: follow SiYuan, SiYuan assets (notebook `assets/`, searchable by file name), SiYuan covers (18 categories), Bing daily, a China-friendly source (alcy.cc), Picsum, random local cover, solid color (24 swatches), and a custom URL.

Favoriting a wallpaper writes the real image bytes into `<workspace>/data/public/siyuan-sipage/`, reachable at `/public/siyuan-sipage/<name>`. Right-click the desk → Favorite current wallpaper favorites the one in use.

Blur 0–24 px and mask 0–80 % are set under Settings → Component settings → Wallpaper.

![Wallpaper settings](https://745201.xyz/siyuan-sipage/2.0/04-settings-wallpaper.webp)

## Embedding cards in documents

1. Put the caret where the card should go
2. Command palette → "Insert card" → pick a card
3. The card is inserted as an HTML block — editable, undoable, copyable — and remounts after switching documents or reloading

Writing the block by hand also works:

```html
<div data-sipage-card="yiyan" data-size="2x2" style="height:320px"></div>
```

- `data-sipage-card`: card id — `clock`, `calendar`, `weather`, `yiyan`, `shici`, `english`, `countdown`, `heatmap`, `pomodoro`, `memo`, `quicknote`, `daily`, `docstats`, `quickopen`, `recent`, `shortcut`, `block`
- `data-size`: `1x1`, `1x2`, `2x1`, `2x2`, `2x4`, `4x2`; defaults to `2x2`

![Embedded card](https://745201.xyz/siyuan-sipage/2.0/07-embed.webp)

## Data and backup

| Content | Location |
| --- | --- |
| Plugin | `<workspace>/data/plugins/siyuan-sipage/` |
| Layout, appearance, wallpaper, weather, countdown, habits | `<workspace>/data/storage/petal/siyuan-sipage/` |
| Favorited wallpapers | `<workspace>/data/public/siyuan-sipage/` |

Back up those directories to migrate; upgrades go through the bazaar and keep layout and data.

## Compatibility and troubleshooting

- **SiYuan version**: 3.6.5 or newer. Full support on desktop; mobile loads but uses the desktop layout, so narrow screens are limited.
- **Bing / China source / Picsum stay empty**: these wallpapers are fetched through the kernel `forwardProxy`; make sure the kernel can reach the internet. Picsum usually needs a proxy in mainland China.
- **No weather data**: foreign places use Open-Meteo, Chinese places use district codes; search for a city manually in the weather detail if location fails.
- **Favoriting fails**: check that `<workspace>/data/public` is writable.
- **UI unchanged after upgrading**: reload the page, or restart SiYuan.
- **SiYuan opened in a browser**: the plugin works; SiYuan itself shows its "Chrome only" notice, which is unrelated.

## Development

Node.js 20.19+ or 22.12+; pnpm is pinned to 10.33.4.

```bash
pnpm install --frozen-lockfile
pnpm build           # dist/ and package.zip
pnpm dev             # watch build into the plugin directory from .env
pnpm dev:reload      # build, copy and ask SiYuan to reload the UI
pnpm check           # types / unused symbols / layering / breakpoints / i18n / artifacts
pnpm check:smoke     # what CI runs on every push: desk mounts, all 22 cards render, zero runtime errors
pnpm check:browser   # 20 deep pixel-level regressions, run before a release
pnpm check:panes     # real-SiYuan detail audit, needs SiYuan on 127.0.0.1:6806 and Edge
```

Layout: `src/core` (state, images, registry, agenda and diary models), `src/cards` (the 22 cards), `src/ui` (desk shell, settings, controls), `src/embed` (document embedding), `src/styles` (single global stylesheet).

## Releasing and the bazaar

`pnpm release:patch` / `release:minor` / `release:major` / `release:manual` only bump the two manifests.

`pnpm release:ship "note"` runs the full pipeline: `pnpm check` → build → commit → tag → push → GitHub Release with `package.zip` attached.

Bazaar requirements are documented in [docs/RELEASE.md](docs/RELEASE.md): public repository, `main` as default branch, a Release carrying `package.zip`, `plugin.json` `name` equal to the repository name, icon 160×160 ≤ 64 KiB, preview 1024×768 ≤ 512 KiB.

## License

MIT, see [LICENSE](LICENSE). Third-party code shipped in the bundle (Vue, Lucide, tyme4ts, SiYuan Petal type declarations) and its licenses are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md); both files are included in `package.zip`.
