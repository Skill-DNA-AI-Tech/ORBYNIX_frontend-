# ORBYNIX Frontend

A polished, dependency-light Next.js 15 + TypeScript + Tailwind starter for ORBYNIX — AI Business Operating System.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The app is intentionally self-contained: all dashboard values are clearly labeled demo data and no external services or environment variables are required.

## Checks

- `npm run typecheck` — TypeScript validation
- `npm run build` — standard Next.js production build
- `npm run cloudflare:build` — OpenNext Cloudflare Worker production build

## Cloudflare deployment

This project uses the OpenNext Cloudflare adapter. Configure the Cloudflare deployment for the `main` branch with `/` as the root directory, `npm run cloudflare:build` as the build command, and `npx wrangler deploy` as the deploy command. Do not use `npm run build` here: it only runs the standard Next.js build and does not generate `.open-next/worker.js`. Set `VITE_API_BASE_URL` to `https://orbynix-backend.onrender.com` in the Cloudflare environment variables. The checked-in `wrangler.jsonc` points Wrangler at the generated `.open-next/worker.js` and static assets.

## Routes

`/` overview dashboard · `/login` demo sign-in · `/dashboard` dashboard alias · `/customers` · `/tasks` · `/finance` · `/inventory` · `/employees` · `/ai-assistant` · `/settings`
