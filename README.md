<div align="center">

<img src="public/favicon.svg" alt="ArchSlide Logo" width="84" height="84" />

# ArchSlide

**Precision Architecture & Technical Image Generation**

Turn plain-English descriptions into crisp, presentation-ready technical diagrams — no drag-and-drop fighting, no complex forms, and no manual syntax required.

[![Live Demo](https://img.shields.io/badge/Live_Demo-arch--slide.onrender.com-ec4899?style=for-the-badge&logo=render&logoColor=white)](https://arch-slide.onrender.com)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Mermaid](https://img.shields.io/badge/Mermaid-11-FF3670?style=for-the-badge&logo=mermaid&logoColor=white)](https://mermaid.js.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-a855f7?style=for-the-badge)](LICENSE)

</div>

---

## Overview

**ArchSlide** is a conversational technical diagram generator built for engineers, researchers, students, and teams who need clean, accurate visuals for slide decks, documentation, PDFs, and design reviews.

Describe what you want in natural English—layout direction, zones, components, flows, shapes, and colors—and refine it turn by turn in a chat interface. Every output is rendered as a crisp, auto-cropped vector diagram that exports cleanly in every major format.

---

## Key Features

- **Chat-First Natural Language Workflow**  
  No rigid multi-field forms or mandatory code editors. Describe a diagram in plain English and iterate conversationally (*"switch to vertical"*, *"add a Redis cache between the API and DB"*, *"use a soft blue and violet palette"*).
- **ELK Auto-Layout Engine**  
  Uses `@mermaid-js/layout-elk` for clean, aligned multi-zone architecture diagrams with automatic fallback to `dagre` for simpler flows and native renderers for non-flowchart diagram types.
- **Auto-Cropped High-Resolution Exports**  
  Measures the tight SVG bounding box with balanced padding and an optional inline diagram title header—no wasted whitespace or squashed labels.
- **Multi-Format Download Menu**  
  Export directly from the preview with one click:
  - **PNG** (`2×` crisp raster, safely clamped up to 16,384 px/side)
  - **JPEG** (`2×` raster, quality `0.92`, theme background)
  - **WebP** (`2×` raster, quality `0.92`)
  - **SVG** (raw vector with XML declaration)
  - **ZIP Bundle** (contains `diagram.png`, `diagram.jpg`, `diagram.webp`, `diagram.svg`, and `diagram.mmd` source)
- **Persistent Chat History**  
  Create, rename, switch between, and delete diagram threads. Conversations persist locally in the browser via `localStorage` (`archslide:chats:v2`).
- **Optional Reference Image Context**  
  Attach a PNG, JPG, or WebP reference image (up to `5 MB`) with inline preview and automatic object-URL cleanup.
- **Hidden-by-Default Code Inspector**  
  Keep the workspace clean while still allowing power users to expand, view, or edit the underlying diagram syntax per message.
- **4 Curated Light-Mode UI Themes**  
  Switch between **Rose Aurora**, **Peach Sunset**, **Sky Orchid**, and **Mint Blossom** with smooth transitions and frosted-glass styling—isolated from your exported diagram colors.
- **Hardened Vector Rendering**  
  Enforces strict sandboxing (`securityLevel: 'strict'`, `htmlLabels: false`) so rendered diagrams stay safe from HTML/script injection or directive overrides.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8 |
| **Diagram Engine** | Mermaid 11 (`securityLevel: 'strict'`, `htmlLabels: false`) |
| **Layout Engine** | `@mermaid-js/layout-elk` with `dagre` fallback |
| **Bundling & Export** | HTML5 Canvas, native SVG serialization, JSZip |
| **Backend Proxy** | Lightweight Node.js HTTP server (`server/index.mjs`) |
| **Testing** | Vitest (unit tests), Playwright (Chromium E2E tests) |

## Project Structure

```text
archslide/
├── public/
│   └── favicon.svg              # ArchSlide brand icon
├── server/
│   └── index.mjs                # Loopback-only API proxy server (rate limits & body caps)
├── src/
│   ├── components/              # Logo, Header, Conversation, Sidebar, UI controls
│   ├── utils/
│   │   ├── ai.ts                # Request lifecycle, AbortController, timeout & retry
│   │   ├── export.ts            # PNG, JPEG, WebP, SVG & ZIP export pipeline
│   │   ├── mermaid.ts           # Locked Mermaid 11 + ELK registration
│   │   ├── slide.ts             # Auto-cropped bounding box & title composer
│   │   └── storage.ts           # Safe localStorage persistence (v2)
│   ├── __tests__/               # Vitest unit tests
│   ├── App.tsx                  # Main workspace & chat orchestration
│   └── index.css                # Themes, gradients, animations & responsive styles
├── e2e/                         # Playwright E2E specifications
├── .env.example                 # Environment configuration template
├── vite.config.ts               # Vite config & /api dev proxy
└── package.json

```

## Getting Started

### Prerequisites

* **Node.js** `^20.19.0 || >=22.12.0`
* **npm** `10+`

### 1. Clone & Install

```bash
git clone [https://github.com/adithyanm1982-gif/ArchSlide.git](https://github.com/adithyanm1982-gif/ArchSlide.git)
cd ArchSlide
npm ci

```

### 2. Configure Environment

Copy the example environment file and add your server-side AI provider key:

```bash
cp .env.example .env

```

> **Security:** Never place API keys in any `VITE_` environment variable. All credentials must stay strictly in the server environment inside `.env` (which is git-ignored).

### 3. Run Locally

Start the backend proxy and the Vite frontend in two terminals:

```bash
# Terminal 1 — Local API server (127.0.0.1:8787)
npm run server

# Terminal 2 — Frontend dev server (proxies /api -> 127.0.0.1:8787)
npm run dev

```

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run server` | Start the loopback Node API proxy (`127.0.0.1:8787`) |
| `npm run typecheck` | Run TypeScript checks for app and E2E configs |
| `npm test` | Run Vitest unit tests |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run test:e2e` | Run Playwright E2E browser tests |

---

## Security & Privacy Notes

* **No Client-Side Secrets:** All AI requests route through `server/index.mjs`; zero API keys are embedded in the frontend bundle.
* **Loopback Defaults & Limits:** The local server binds to `127.0.0.1:8787` with an `8 MiB` request body cap, `5 MiB` image limit, and per-IP rate limiting. For public deployments, place it behind proper authentication and a shared rate limiter.
* **Browser-Only Storage:** Chat history and UI theme preferences are stored locally in your browser's `localStorage`.
* **Safe Rendering:** Mermaid rendering locks `securityLevel: 'strict'` and `htmlLabels: false` to block injected HTML, scripts, and `foreignObject` tags.

---

## Example Prompts

* *"Draw a horizontal RAG pipeline with PDF loader, chunker, vector DB, and LLM."*
* *"Create a vertical microservices e-commerce architecture in soft blue and purple with a Redis cache and Kafka event bus."*
* *"Switch the layout to left-to-right and add a fraud detection service before the payment gateway."*
* *"Use a vibrant pastel palette with rose, sky, emerald, violet, and amber stages and matching colored arrows."*

---

## Author

**Adithya N M, Software Developer**

* GitHub: [@adithyanm1982-gif](https://github.com/adithyanm1982-gif)
* LinkedIn: [adithya-n-m-a397a837a](https://www.google.com/search?q=https://www.linkedin.com/in/adithya-n-m-a397a837a)

---

## License

This project is licensed under the **MIT License**. See [LICENSE](https://www.google.com/search?q=LICENSE) for details.

```

```
