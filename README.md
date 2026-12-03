# Makina Video

Desktop AI video generation studio built with **Electron**, **Next.js 16**, and **Makina 2026 UI**, powered by **ByteDance Seedance** models on **OpenRouter**.

Made by **[kachrefv](https://github.com/kachrefv)**.

> **Download:** Grab the latest Windows installer from [Releases](https://github.com/kachrefv/makina-video/releases/latest) (`Makina-Video-Setup-0.1.0.exe`).

---

## Features

- **OpenRouter API Token Authentication** — Sign in with your OpenRouter key (`sk-or-v1-...`). Your token is encrypted locally using Electron `safeStorage` (Windows DPAPI) and never leaves your computer except on direct requests to OpenRouter.
- **ByteDance Seedance Models** — Supports `bytedance/seedance-2.5-flash`, `bytedance/seedance-2.5`, `bytedance/seedance-2.0`, `bytedance/seedance-2.0-fast`, and `bytedance/seedance-2.0-mini`, dynamically synced from `GET /api/v1/videos/models`.
- **Text-to-Video & Image-to-Video** — Drag and drop images onto the canvas or attach URLs with explicit **Start frame** (`first_frame`), **End frame** (`last_frame`), or **Style/Subject reference** (`input_references`) roles.
- **Fine-Grained Generation Controls** — Switch resolution (`480p`, `720p`, `1080p`, `4K` where supported), clip duration (`4s`–`15s`), aspect ratio (`9:16`, `16:9`, `1:1`, `4:3`, `3:4`, `21:9`), variants (`x1`–`x4`), optional numeric seed, and native audio toggle.
- **Async Queue & Built-in Player** — Automatic status polling, hover video previews, modal player with prompt copy, one-click MP4 download, prompt/settings reuse, and live OpenRouter credit balance inspection.
- **Makina 2026 Design System** — Cinema-black dark mode by default with light mode toggle, `FR` / `EN` language switch, animated Makina loader, and Tailwind CSS v4 tokens.

---

## Quick Start (Development)

### Prerequisites

- **Node.js** `22+` (tested on `v26.13.0`)
- **Bun** `1.x` or **npm** `10+`
- **Windows 10/11 (x64)** for packaging the NSIS installer

### Install & Run

```bash
git clone https://github.com/kachrefv/makina-video.git
cd makina-video
npm install --no-audit --no-fund
bun run dev
```

`bun run dev` starts Next.js on `http://localhost:3070`, bundles the Electron main/preload scripts, and launches the Electron window wired to an isolated local API bridge.

### Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Run Next.js dev server (`:3070`) + Electron desktop window concurrently |
| `bun run typecheck` | Run TypeScript strict typecheck (`tsc --noEmit`) across `src/` and `electron/` |
| `bun run build:web` | Build static Next.js export into `out/` |
| `bun run build:electron` | Bundle `electron/main.ts` and `electron/preload.ts` into `dist-electron/` via `esbuild` |
| `bun run build` | Run both `build:web` and `build:electron` |
| `bun run dist` | Full production build + Windows x64 NSIS installer into `release/` |

---

## Architecture

In packaged mode, Next.js runs as a static export (`output: "export"` → `out/`) served over a custom privileged `app://video/` protocol inside Electron. All `/api/*` requests are handled directly by the Electron main process so the OpenRouter API token stays in encrypted OS storage (`userData/openrouter-key.enc`) and is never exposed to renderer storage.

| Layer | File(s) | Responsibility |
| --- | --- | --- |
| Main Process | [`electron/main.ts`](electron/main.ts) | Single-instance lock, `app://video/` protocol handler, `BrowserWindow`, external link guard |
| Preload Bridge | [`electron/preload.ts`](electron/preload.ts) | Minimal `contextBridge` exposing `window.makinaVideo` (`isElectron`, `apiBase`, `openExternal`) |
| Key Store | [`electron/key-store.ts`](electron/key-store.ts) | Encrypts/decrypts OpenRouter token with Electron `safeStorage` |
| Local API Router | [`electron/api.ts`](electron/api.ts) | Handles `/api/auth/session`, `/api/models`, `/api/videos`, `/api/videos/:jobId`, and MP4 `Range` streaming |
| Dev Bridge | [`electron/dev-api-server.ts`](electron/dev-api-server.ts) | Loopback HTTP bridge with CORS used only when running against `VIDEO_DEV_URL` |
| OpenRouter Client | [`src/lib/openrouter.ts`](src/lib/openrouter.ts) | Pure Fetch client for `/api/v1/key`, `/api/v1/videos/models`, and `/api/v1/videos` |
| Seedance Catalog | [`src/lib/seedance.ts`](src/lib/seedance.ts) | Model capabilities, default presets, and OpenRouter catalog merging |
| Studio UI | [`src/app/page.tsx`](src/app/page.tsx), [`src/app/login/page.tsx`](src/app/login/page.tsx) | Empty stage wireframe, floating prompt pill, gallery, modal player, and key inspector |

---

## Windows Code Signing (Optional)

By default, `bun run dist` builds an unsigned NSIS installer (`release/Makina-Video-Setup-<version>.exe`). To sign binaries during packaging, set `MAKINA_SIGN` before running `bun run dist`:

- **Windows Certificate Store (`signtool`):**
  - `MAKINA_SIGN=signtool`
  - `MAKINA_CERT_SHA1=<40-char thumbprint>`
  - Optional: `SIGNTOOL`, `MAKINA_TIMESTAMP`
- **SSL.com eSigner (`esigner`):**
  - `MAKINA_SIGN=esigner`
  - `ESIGNER_TOOL`, `ESIGNER_USERNAME`, `ESIGNER_PASSWORD`, `ESIGNER_CREDENTIAL_ID`, `ESIGNER_TOTP_SECRET`

See [`scripts/sign-win.cjs`](scripts/sign-win.cjs) for details.

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening an issue or pull request.

## License

MIT — see [LICENSE](LICENSE). Created by **[kachrefv](https://github.com/kachrefv)**.
