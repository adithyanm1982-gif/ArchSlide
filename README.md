# ArchSlide v1.0.0

Describe a technical diagram in plain English and generate an editable Mermaid diagram. ArchSlide keeps code tucked away until you choose to view or edit it.

## Run locally

Requires Node `^20.19.0 || >=22.12.0`.

    npm ci
    Copy-Item .env.example .env

Add your Gemini API key to `.env` (never to a `VITE_` variable):

    GEMINI_API_KEY=your_key_here
    GEMINI_MODEL=gemini-3.5-flash-lite

Run these commands in two terminals from the project root:

    npm run server

    npm run dev

Locally, the Gemini server listens only on `127.0.0.1:8787`; Vite proxies `/api` to it. The model defaults to `gemini-3.5-flash-lite` and can be changed with `GEMINI_MODEL`.

## Deploy to Render

This repository includes `render.yaml` for a single Node web service. Render runs `npm ci --include=dev && npm run build`, then starts `npm run server`. Including dev dependencies is required because Vite and TypeScript are build tools, even when `NODE_ENV=production` is set. The Node server serves the built `dist/` app and `/api/generate` from the same origin; Render supplies `PORT`, and the service binds to `0.0.0.0`.

Create the Blueprint from this repository in Render. Set the required `GEMINI_API_KEY` secret when prompted. `GEMINI_MODEL` defaults to `gemini-3.5-flash-lite`; change it in the Render service environment only if you want another supported model. Do not set either variable with a `VITE_` prefix. Do not add a manual `PORT` value; Render provides it.

The deployed service is public and does not provide user authentication. The API has an in-memory per-client rate limit and request-size limits, which are abuse controls, not production authentication or a distributed quota system.

## Generate diagrams

- Start with one of the example prompts or describe a new diagram in the composer.
- Follow up in the same conversation to request edits; recent turns and current Mermaid code are sent as context.
- Attach an optional PNG, JPG, or WebP reference image (up to 5 MB). Image bytes are sent only when you attach a file.
- If Mermaid parsing fails, ArchSlide makes one repair request with the parser error and then reports clearly if it still cannot render.
- Conversations are stored in this browser under `archslide:chats:v2`. Attached image bytes and temporary preview URLs are not persisted.

## Downloads

The Download menu exports the exact composed SVG shown in the preview. The diagram is cropped to its Mermaid viewBox with 48 px padding; when requested, its title is included above the diagram. PNG/JPEG/WebP exports use 2× rasterization where browser canvas limits allow:

- **PNG** — content-sized, 2× where canvas limits allow
- **JPEG** — content-sized, quality 0.92, with the selected diagram background
- **WebP** — content-sized, 2× where canvas limits allow, quality 0.92
- **SVG** — vector file with XML declaration
- **ZIP** — `diagram.png`, `diagram.jpg`, `diagram.webp`, `diagram.svg`, and `diagram.mmd`

The ZIP is a bundle for one diagram, not a zip of the project.

## Scripts

    npm run dev        # start the Vite frontend
    npm run server     # start the Gemini API server
    npm run typecheck  # check app and E2E TypeScript
    npm test           # run Vitest unit tests
    npm run build      # type-check and create dist/
    npm run preview    # preview dist/
    npm run test:e2e   # run Playwright Chromium tests

Install Playwright Chromium once if it is not already available:

    npx playwright install chromium

## API and server safety

The frontend sends `POST /api/generate` with `{ prompt, context?, currentCode?, repairError?, referenceImage? }`; the server responds with `{ "title": "...", "code": "..." }`. The title is empty unless requested, and older code-only responses remain accepted. The API key is read from the server process environment by dotenv loading the project `.env`. `.env` is ignored by Git; `.env.example` contains placeholders only.

The server uses Node's built-in HTTP server and `fetch`, a request-body cap, 10 requests/minute per client IP, and an upstream timeout. In Render production mode it serves only built frontend files and uses the first `X-Forwarded-For` address for rate limiting, as recommended by Render. It has no CORS configuration because the frontend and API are same-origin.

## Rendering and security

- Mermaid is pinned to 11.17.2 with `@mermaid-js/layout-elk` 0.2.3, which supports Mermaid 11. ELK is used for flowcharts/graphs with dagre fallback; non-flowchart diagram types keep their native renderer. Keep `htmlLabels: false`, `securityLevel: 'strict'`, and the secure directive list; do not upgrade to Mermaid 13 without retesting rendering and exports.
- The Gemini system prompt requests Mermaid 11 only and prohibits Mermaid init directives, scripts, HTML, and `foreignObject`. The frontend renderer remains the security boundary.
- `npm audit` has previously reported high-severity `image-size` parser advisories through `pptxgenjs` 4.0.1. The browser export path receives a locally generated PNG data URL, not user-uploaded JXL/HEIF/ICNS files. Do not run `npm audit fix --force`.
