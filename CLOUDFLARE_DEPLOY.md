# Deploying to Cloudflare Pages

This project is a **React + Vite** app with **Cloudflare Pages Functions** (`/functions/api/*`) and **Cloudflare KV** (`MENU_KV`) for persistent menu, theme, WhatsApp, and table configuration.

> **Why not drag-and-drop the whole downloaded ZIP?**
> Cloudflare's browser "Upload assets" uploader only accepts **already-built static files** (the `dist/` folder). It rejects raw source projects (`package.json`, `src/`) and `wrangler.toml` files. That is why `wrangler.toml` is not kept in the project root.

---

## Option 1: Upload the Built `dist/` Folder (Browser Drag & Drop)

1. Download the project and extract it.
2. Open a terminal inside the extracted folder and run:
   ```bash
   npm install
   npm run build
   ```
3. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Upload assets**, drag and drop **only the `dist` folder** (not the parent project folder or ZIP).

*Note: Browser drag-and-drop only serves static files — Cloudflare does not compile `/functions/api/*` on drag-and-drop uploads, so edits made in `/admin` are saved in browser `localStorage` instead of shared Cloudflare KV.*

---

## Option 2: Connect to Git (Recommended — Full API + Cloudflare KV)

1. Push the project folder to GitHub or GitLab.
2. Go to **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
3. Use these settings:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Click **Save and Deploy**.
5. Create a KV namespace under **Workers & Pages → KV → Create a namespace** named `MENU_KV`.
6. Open your Pages project → **Settings → Functions → KV namespace bindings → Add binding**:
   - **Variable name:** `MENU_KV`
   - **KV namespace:** Select `MENU_KV`
7. *(Optional)* Under **Settings → Environment variables**, add encrypted secrets:
   - `ADMIN_PASSCODE` — Master password for `/admin`. If omitted, first visit to `/admin` prompts you to create and lock a password.
   - `SESSION_SECRET` — Random 32+ character signing key (auto-generated in KV if omitted).
8. Click **Deployments → Retry deployment** so the KV binding takes effect.

---

## Option 3: Wrangler CLI (Full API + Cloudflare KV)

```bash
npm install
npm run build
npx wrangler login
npx wrangler pages deploy dist --project-name=majan-kitchen-qr-menu
```

Then bind `MENU_KV` in **Cloudflare Dashboard → Pages → Settings → Functions → KV namespace bindings** (or pass `--kv MENU_KV` once you create your namespace).
