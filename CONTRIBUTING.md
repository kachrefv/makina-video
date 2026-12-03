# Contributing to Makina Video

Thank you for helping improve **Makina Video** (created by **[kachrefv](https://github.com/kachrefv)**)!

---

## Development Setup

1. Fork the repository and clone your fork:
   ```bash
   git clone https://github.com/<your-username>/makina-video.git
   cd makina-video
   ```
2. Install dependencies:
   ```bash
   npm install --no-audit --no-fund
   ```
   *(On Windows PowerShell where `npm.ps1` execution is restricted, use `npm.cmd` or `bun`.)*
3. Launch the desktop app in development mode:
   ```bash
   bun run dev
   ```

---

## Project Structure

- `src/app/` — Next.js App Router pages (`/` studio view, `/login/` OpenRouter token sign-in) and `globals.css` (Makina 2026 design tokens)
- `src/components/` — Studio UI (`PromptComposer`, `SettingsPopover`, `EmptyStage`, `VideoGallery`, `VideoPlayerDialog`, `KeyInfoDialog`, `VideoHeader`) and `ui/` primitives
- `src/lib/` — Shared browser & Node modules (`openrouter.ts`, `seedance.ts`, `jobs-store.ts`, `i18n.tsx`, `api-base.ts`, `color-mode.ts`)
- `electron/` — Electron main process, `safeStorage` key persistence, preload bridge, and `/api/*` request router
- `scripts/` — `build-electron.mjs` (`esbuild` bundler) and `sign-win.cjs` (Windows signing hook)

---

## Coding & Architecture Guidelines

1. **Keep `src/lib/openrouter.ts` and `src/lib/seedance.ts` runtime-agnostic.**
   They are imported by both the browser UI (for types/defaults) and the Electron main process (for OpenRouter API calls). Do not import `next/headers`, `electron`, or Node `fs` inside shared `src/lib/` modules.
2. **Respect static export constraints (`output: "export"`).**
   - Always use `apiUrl("/api/...")` from `src/lib/api-base.ts` for API requests and media URLs.
   - Use trailing slashes on internal route navigation (e.g., `"/login/"`).
   - Do not add Next.js Server Actions, Route Handlers under `src/app/api/`, or `src/proxy.ts` — API routes live in `electron/api.ts`.
3. **Follow Makina 2026 color & contrast rules.**
   - Defined in `src/app/globals.css`.
   - **Never** place dark ink on orange (`bg-sun`), and **never** place raw orange (`#F26A1F`) text on dark/black backgrounds. Use white text on `bg-sun`, and use peach (`text-sun-ink` / `#FFB58C`) for warm accents on dark surfaces.
4. **Never store API tokens in `localStorage` or renderer state.**
   OpenRouter API keys must remain in Electron's main process (`electron/key-store.ts`), encrypted via `safeStorage`.

---

## Verification Before Opening a PR

Run both checks and confirm zero errors:

```bash
bun run typecheck
bun run build
```

If your changes touch Electron packaging, `scripts/build-electron.mjs`, or `package.json` build config, also verify:

```bash
bun run dist
```

---

## Pull Request Process

1. Create a focused branch from `main` (e.g., `feat/model-presets` or `fix/range-streaming`).
2. Keep commits clear and concise.
3. Update `README.md` or `CONTRIBUTING.md` if you add new scripts, environment variables, or architecture layers.
4. Open a pull request against `kachrefv/makina-video` describing what changed and how you verified it.

## Reporting Bugs

Open an issue at [github.com/kachrefv/makina-video/issues](https://github.com/kachrefv/makina-video/issues) with:
- OS and app version (e.g., Windows 11, `v0.1.0`)
- Steps to reproduce
- Any relevant error banner text or console output (never include your `sk-or-v1-...` API key)
