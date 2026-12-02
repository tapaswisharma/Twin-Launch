# Twin Finder

**Find your musical other half.**

Twin Finder is an independent, open-source music compatibility and discovery app. Upload your Wrapped screenshots, confirm what we read, get your **Music DNA**, and discover people whose taste mirrors yours — plus an **Unlikely Twin** who shares your vibe but not your artists.

> Twin Finder is not affiliated with, endorsed by or connected to Spotify. “Spotify” and “Wrapped” are trademarks of Spotify AB and are used only to describe the screenshots you can upload. No Spotify login or API is used.

| Home | Results | Share card |
| --- | --- | --- |
| ![Home](docs/screenshots/home.png) | ![Results](docs/screenshots/results.png) | ![Share card](docs/screenshots/share-card.png) |

## Features

- **Wrapped screenshot upload** — drag & drop, file picker or paste; multiple JPG/PNG/WebP images, previews, remove, 10 MB / 10 file limits.
- **On-device OCR** — Tesseract.js runs in the browser. The engine and English language data are served from this site (`/public/tesseract`), so screenshots never leave the device and no third-party CDN is contacted.
- **Review & correct** — edit, remove, add, move between artists/songs, genre suggestions, duplicate and low-confidence highlighting, manual entry when OCR fails.
- **Music DNA** — deterministic archetype, genre families, listening patterns and a visual fingerprint built only from confirmed data. No LLM, no personality claims.
- **Matching engine** — weighted Jaccard similarity (artists 50%, songs 30%, genres 20%), weights re-normalised over the categories both profiles have; handles spelling variants, accents, “feat.” credits, duplicates and empty profiles. Fully unit-tested.
- **The Unlikely Twin** — shares at least one genre (and a ≥50% similar genre mix) but ≤15% of artists and songs, with ≥3 new artists to explore. Never your best twin, explained in plain language, and never forced when nobody qualifies.
- **Real vs demo** — real community matches only from opted-in members; fictional demo profiles always labelled **DEMO**.
- **Share cards** — 1080×1350 PNG drawn on canvas; download, native share (Web Share API) and copy summary. No private data.
- **Community (optional)** — Supabase magic-link auth, save Music DNA, explicit opt-in/opt-out, delete data or account. Row Level Security everywhere; no service-role key.
- **Mobile-first**, reduced-motion aware, accessible labels, loading/empty/error/404 states.

## Tech stack

Next.js 15 (App Router) · TypeScript · Tailwind CSS 4 · Framer Motion · Lucide · Tesseract.js · Zod · Supabase (Postgres + Auth) · Vitest · Vercel.

## Run it locally

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install          # also copies the OCR engine into public/tesseract
cp .env.example .env.local
npm run dev          # http://localhost:3000
```

Everything except real community matching works with no configuration: upload, OCR, review, Music DNA, demo matches and share cards.

### Useful scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve it |
| `npm test` | Unit tests (matching, OCR parsing, validation, Music DNA) |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run check` | All of the above + build |

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | No | Public URL, used for metadata. |
| `NEXT_PUBLIC_GITHUB_URL` | No | Where the “GitHub” links point. |
| `NEXT_PUBLIC_SUPABASE_URL` | For community | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For community | Supabase anon (publishable) key. Safe for the browser; RLS protects the data. |

Never add a service-role key — the app doesn't need one.

## Turning on community matching (Supabase)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the contents of `supabase/migrations/20261202000000_twin_finder_init.sql` and run it. (Or with the Supabase CLI: `supabase link` then `supabase db push`.)
3. **Authentication → URL Configuration**: set *Site URL* to your site (e.g. `http://localhost:3000` locally, your Vercel URL in production) and add `<your-site>/auth/callback` to *Redirect URLs*.
4. **Project Settings → API**: copy the Project URL and anon key into `.env.local` (and into Vercel’s environment variables).
5. Restart the app. The dashboard now offers email sign-in, and `/results` gets a working “Real community” tab.

Supabase’s built-in email sender is rate-limited; for a public launch configure custom SMTP under **Authentication → Emails**.

### Data model

- `profiles` — one per account: random `public_id`, nickname, optional avatar URL.
- `music_profiles` — Wrapped year + artists / tracks / genres (`jsonb`, ≤50 each).
- `match_preferences` — `discovery_enabled` (default **off**) + consent timestamp.

All tables have RLS so users can only read and write their own rows. Other people’s data is only reachable via `get_discovery_candidates()`, which returns public matching fields of opted-in users, only to callers who are opted in themselves, and never exposes emails or auth ids. `delete_my_account()` removes the account and cascades to all rows. Screenshots are never stored.

## Deploying to Vercel

1. Push the repository to GitHub.
2. In [Vercel](https://vercel.com/new), import the repo (framework: Next.js, defaults are fine).
3. Add the environment variables above (Supabase ones only if you want community matching).
4. Deploy. Remember to add the production `/auth/callback` URL in Supabase.

## Project structure

```
src/app/                 routes: /, /upload, /review, /music-dna, /results, /dashboard, /about, /privacy, /terms
src/app/api/community/   server route handlers (status, profile, discovery, matches, account)
src/lib/matching/        deterministic matching engine, normalisation, genre families
src/lib/ocr/             OCR text parser (pure) + in-browser Tesseract runner
src/lib/dna.ts           Music DNA generator
src/lib/share-card.ts    canvas share-card renderer
src/lib/demo-profiles.ts fictional DEMO profiles
supabase/migrations/     database schema + RLS policies
tests/                   Vitest unit tests
```

## Known limitations

- OCR is English-only and tuned for list-style Wrapped slides; heavily stylised slides may need manual correction (the review screen exists for that).
- Track matching needs equal titles; different-language titles of the same song won't match.
- No rate limiting on the API routes beyond Supabase’s own limits — add one (e.g. Vercel Firewall) before a large launch.
- The privacy page describes the implementation; it has not been reviewed by a lawyer.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Security issues: [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
