# Liga de tiros triples Quinto Sol

Small React + TypeScript proof of concept for GitHub Pages. Two routes:

- `/ligabb` — passcode, then the 3-point leaderboard
- `/registroligabb` — register a player in this browser

There is no backend. Seed players live in `src/data/players.json`. Players added from the form, and their photos, stay in `localStorage`.

## Requirements

Node.js 20.19+ or 22+. This repo uses Vite 8.

## Scripts

```bash
npm install
npm run dev
npm run build
npm run preview
```

`npm run dev` serves the app at `http://localhost:5173/ligabb`.

Demo passcode (POC only): `chidoone`. A correct code sets `sessionStorage` key `ligabb_unlocked=true` for the tab. `/registroligabb` sends a locked session back to `/ligabb`.

## Data

`src/lib/players.ts` is the only data access point. It merges the JSON seed with `localStorage` key `ligabb_players_extra` and drops duplicate ids (the local record wins). Accuracy is derived, not stored:

```txt
attempts > 0 ? (makes / attempts) * 100 : 0
```

The table sorts by that percentage, highest first. `stats` can grow later (more fields) without a new screen.

Uploaded photos are resized to fit inside 256×256 and compressed to 100 KB or less, then saved as a data URL under `ligabb_avatar_<id>`. JPEG, PNG, and WebP only. A photo in the browser is not in the Git repo, so other people will not see it until it is committed under something like `public/avatars/` or moved to cloud storage.

## GitHub Pages `base`

This repository is a user site (`g4-code.github.io`), so `base` in `vite.config.ts` is `'/'`.

For a project site (`https://<user>.github.io/<repo>/`), change it before building:

```ts
base: '/<repo>/',
```

The dev server and React Router both read that value (`import.meta.env.BASE_URL`).

## Deploy

The production build is `dist/`. GitHub Pages needs those files, not the Vite source.

`npm run build` copies `dist/index.html` to `dist/404.html`. Pages serves that file for unknown paths (`/ligabb`, `/registroligabb`) and the router keeps the real URL.

Recommended: GitHub Actions. The workflow in `.github/workflows/pages.yml` builds and deploys on pushes to `main`.

1. Push the repo.
2. In the GitHub repo, open **Settings → Pages**.
3. Set **Source** to **GitHub Actions**.
4. Open `https://<user>.github.io/ligabb` after the workflow finishes.

Alternative: build locally and publish the contents of `dist/` on a `gh-pages` branch (or as the Pages branch). Keep `base` matched to the site URL.

## Later

Swap `src/lib/players.ts` for an API client when a server exists. The pages already read and write through that module.
