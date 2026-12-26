# Morning Signal

A calm, high-signal morning broadsheet built with **Next.js (App Router, TypeScript)** and **Tailwind CSS**. It pulls live server-side RSS feeds and the Hacker News Firebase API into one unified editorial reader—no standalone static HTML dumps or flaky browser CORS proxies.

## Sources Included

- **Tech, AI & Systems Engineering**: Hacker News (live Firebase API with deep pagination), TLDR Tech, TLDR AI, The Batch (DeepLearning.AI), AlphaSignal
- **Quant Finance, Markets & Startups**: Money Stuff (Matt Levine), Finshots, Mint Markets, Business Standard Markets
- **World & India**: Reuters, Associated Press (AP News), The Indian Express · Explained, The Hindu · National

## Key Features

- **10-Minute Morning Ritual Mode**: Switch between the full edition or pace through `01 Inbox Brief (3m)`, `02 Builder Deep Dive (5m)`, and `03 Grounding (2m)` with a built-in session timer.
- **Edition & Stream Views**: Switch between a newspaper front-page grid and a dense chronological/ranked wire stream.
- **Real Server-Side "Fetch More"**: Paginates deeper across aggregated feeds and dynamically fetches additional live Hacker News stories from Firebase when you click **Fetch more stories** (or press `M`).
- **Warm Paper & Carbon Dark Themes**: Editorial serif (`Newsreader`) + `Inter` + `JetBrains Mono`.
- **Quick-Read Drawer & Bookmarks**: Click any story to preview, mark read, or save to your persistent local reading list.
- **OPML & Obsidian Markdown Export**: Download a ready-to-import `.opml` feed bundle (`/api/opml`) for Inoreader/Feedly, or copy/download today's briefing as frontmattered Markdown.
- **Keyboard Shortcuts**: `J`/`K` navigate · `Enter` open · `S` save · `M` fetch more · `/` filter · `R` refresh · `Esc` close drawer.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Production Build

```bash
npm run build
npm run start
```

## Deploy to Vercel

1. Push this repository to GitHub:
   ```bash
   gh auth login
   gh repo create morning-signal-news --public --source=. --remote=origin --push
   ```
2. Import the repo at [vercel.com/new](https://vercel.com/new) and click **Deploy**. Zero environment variables are required.
