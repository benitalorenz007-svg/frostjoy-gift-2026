# Frost & Joy — Christmas Gift Experience

A GiftFeels-style Christmas gift: the sender fills in a short builder (names, message, notes, photo, voice, music), copies a link, and the recipient opens a festive unwrap → letters → card journey.

## Requirements

- [Node.js](https://nodejs.org) 18 or newer

## Run locally

```bash
npm install
npm run dev
```

Open the URL it prints (e.g. `http://localhost:5173`).

- Builder (first page): `/`
- Recipient gift link looks like: `/?to=Benita&from=Sam&msg=...`

## Publish

```bash
npm run build
```

Upload the whole `dist/` folder to any static host (Netlify Drop, GitHub Pages, cPanel, Vercel…). No server or database needed.

## Where to edit things

| What | Where |
|---|---|
| Header text ("Christmas Wishes" / subtitle) | `src/CreatePage.jsx` — the `<header className="create-top">` block |
| Mood presets (Merry, Grateful, …) | `src/CreatePage.jsx` — `MOODS` at the top |
| Music options | `src/audio.js` — `MUSIC_OPTIONS` |
| Colors / styles | `src/index.css` |
| Photo upload key (ImgBB) | `src/CreatePage.jsx` line ~4 — free key at https://api.imgbb.com |

## Good to know

- **Photo upload** uses the ImgBB key already in the code; swap in your own free key if you want your own quota.
- **Voice notes** (recorded or uploaded) are stored in the browser of the person who created them, so the voice plays on that same device/browser. The message, notes, photo and link all travel cross-device normally.
- **Preview** shows a faint diagonal "Preview" watermark; the real recipient link has none.

## Tests

```bash
npx vitest run
```
