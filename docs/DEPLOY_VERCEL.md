# Deploy Build Your Box on Vercel

One Vercel deployment serves **all stores** that installed the app (PRAKRAG, Little Maisyy, etc.).

## 1. Database (Neon — free tier)

1. [neon.tech](https://neon.tech) → new project `build-your-box`.
2. Copy the **pooled** `DATABASE_URL` (PostgreSQL).
3. Run once from your Mac (with `DATABASE_URL` in `.env`):

```bash
npx prisma migrate deploy
```

## 2. Vercel project

1. Push this repo to **GitHub** (if not already).
2. [vercel.com](https://vercel.com) → **Add project** → import `build-your-box`.
3. **Environment variables** (Production):

| Name | Value |
|------|--------|
| `SHOPIFY_API_KEY` | Dev Dashboard → Client ID |
| `SHOPIFY_API_SECRET` | Dev Dashboard → Client secret |
| `SCOPES` | `read_products,write_metaobject_definitions,write_metaobjects,write_products,write_app_proxy` |
| `SHOPIFY_APP_URL` | `https://YOUR-PROJECT.vercel.app` (no trailing slash) |
| `DATABASE_URL` | Neon connection string |
| `NODE_ENV` | `production` |

4. Deploy. Note the final URL, e.g. `https://build-your-box.vercel.app`.

## 3. Shopify production config

1. Copy `shopify.app.production.toml.example` → `shopify.app.production.toml`.
2. Replace `YOUR-APP` with your real Vercel hostname (both `application_url` and `redirect_urls`).
3. From project root:

```bash
npm run deploy:prod
```

4. Dev Dashboard → **Settings** → confirm **App URL** matches Vercel.

## 4. Test stores

- **Apps → build-your-box** on each installed shop (no `example.com`).
- New shops: Custom distribution install link only — no second Vercel deploy.

## Local dev (Mac)

Create `.env` from `.env.example` with **SHOPIFY_API_KEY** and **SHOPIFY_API_SECRET** from Dev Dashboard.
Production and Vercel use **PostgreSQL** (`DATABASE_URL` from Neon). For local `shopify app dev`, point `.env` at the same Neon URL (or a Neon branch) so sessions work.

```bash
shopify app dev --store=prakrag.myshopify.com --use-localhost
```

This repo includes `react-router.config.ts` with `@vercel/react-router` (required for Vercel SSR). After env vars are set, **Redeploy** from the Vercel dashboard.

### If Cloudflare tunnel fails (`max retries reached`)

- Retry: `shopify app dev` again.
- Turn off VPN / strict firewall; try another network.
- Update CLI: `npm install -g @shopify/cli@latest`.
- Or use ngrok: `shopify app dev --tunnel-url=https://YOUR.ngrok-free.app:443`.

After Vercel is live, client stores work **without** `shopify app dev`.