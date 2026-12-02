# Contributing to Twin Finder

Thanks for helping people find their musical other half! 🎧

## Getting started

1. Fork the repository and clone your fork.
2. Install dependencies: `npm install` (Node.js 20 or newer).
3. Copy `.env.example` to `.env.local` (Supabase values are optional).
4. Run `npm run dev` and open http://localhost:3000.

## Before opening a pull request

Run the full check and make sure it passes:

```bash
npm run check   # typecheck + lint + unit tests + production build
```

- Add or update unit tests in `tests/` when you change matching, OCR parsing,
  validation or Music DNA logic.
- Keep the matching engine (`src/lib/matching/`) pure and deterministic: no
  randomness, no network calls.
- Never present fictional data as real. Demo data must stay labelled.
- Don't add trackers, analytics or services that receive user screenshots.
- Keep dependencies minimal. Explain any new dependency in your PR.

## Good first contributions

- Better OCR parsing for Wrapped layouts in other languages.
- More artist spelling aliases in `src/lib/matching/normalize.ts`.
- More genre-to-family rules in `src/lib/matching/genres.ts`.
- Accessibility improvements.

## Commit style

Short, imperative commit messages ("Add K-pop genre aliases"). One logical
change per pull request.

## Code of conduct

By participating you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).
