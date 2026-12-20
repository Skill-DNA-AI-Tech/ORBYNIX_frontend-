# ORBYNIX Frontend

A Next.js 15 + TypeScript + Tailwind frontend for ORBYNIX — AI Business Operating System.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Set `VITE_API_BASE_URL` to the deployed backend URL or a local backend URL. The frontend reads dashboard, customer, and task data from the backend; it does not provide sample records when the API is unavailable.

## Checks

- `npm run typecheck` — TypeScript validation
- `npm run build` — standard Next.js production build
- `npm run cloudflare:build` — OpenNext Cloudflare Worker production build

## Cloudflare deployment

This project uses the OpenNext Cloudflare adapter. Configure the Cloudflare deployment for the `main` branch with `/` as the root directory, `npm run build` as the build command, and `npm run deploy` as the deploy command. `npm run deploy` is intentionally self-contained: it generates `.open-next/worker.js` and then deploys it. Do not use `npx wrangler deploy` as the deploy command because Cloudflare runs it after the separate build phase and it cannot find the compiled OpenNext config. Set `VITE_API_BASE_URL` to `https://orbynix-backend.onrender.com` in the Cloudflare environment variables. The checked-in `wrangler.jsonc` points Wrangler at the generated `.open-next/worker.js` and static assets.

## Routes

`/` overview dashboard · `/login` workspace access · `/dashboard` dashboard alias · `/customers` · `/tasks` · `/finance` · `/inventory` · `/employees` · `/ai-assistant` · `/settings`
