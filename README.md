# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Webinar registration (TRACKnow Procurement Webinar)

The page at `/procurementwebinar/` uses its own registration form. No HubSpot or other third-party form scripts are loaded.

- `GET /api/token` returns a signed, short-lived token. The form fetches it on load and sends it back.
- `POST /api/register` checks the token, a hidden honeypot field, and a per-connection hourly limit. It then validates the fields, saves the registration, and sends two emails:
  - a confirmation to the registrant
  - a notification to `WEBINAR_NOTIFY_TO` with the subject prefix `[TRACKnow Procurement Webinar]`
- Registrations are private JSON records in Vercel Blob, only under `webinar-registrations/procurementwebinar/`. There is one record per email address; a repeat registration updates it.
- The form calls `/procurementwebinar/api/*`. `vercel.json` rewrites that to `/api/*`, so it works whether the page is served at the root or behind the `/procurementwebinar` path.

Server code: `api/` (Vercel Functions) and `server/` (shared helpers). Browser code: `src/components/RegistrationForm.jsx`.

### Environment variables

See `.env.example` for the full list: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` (the same SMTP settings as the main website; for Gmail use smtp.gmail.com, 587 and a Google app password), `WEBINAR_NOTIFY_TO`, `BLOB_READ_WRITE_TOKEN`, and `WEBINAR_TOKEN_SECRET`. On Vercel all of them are required.

### Local testing

```sh
npm install
npm run dev
```

Open http://localhost:5173/procurementwebinar/. The dev server also serves the `api/` functions. If `.env.local` has no keys, registrations are saved to `.data/` and emails are written to `.data/outbox/` as HTML files instead of being sent. `.data/` is ignored by Git.

## Hidden registrations dashboard

- Page: `/procurementwebinar/internal/registrations` (also `/internal/registrations` on the project's own domain). It is not linked anywhere, has `noindex, nofollow` in the HTML and in the `X-Robots-Tag` header, is served with `Cache-Control: no-store`, and is deliberately not mentioned in any `robots.txt` or sitemap.
- Data: `GET /api/registrations` (reads the same private Blob records, newest first). The page lives in `registrations.html` and `src/registrations/`.
- **Currently open (no password).** To require a token, set `ENABLE_REGISTRATIONS_AUTH=true` and `ADMIN_TOKEN=<long random string>` in Vercel → Settings → Environment Variables, then redeploy. The dashboard then asks for the token once per browser session. If the flag is `true` but `ADMIN_TOKEN` is missing, access is refused.
- To change the URL slug, edit the two `internal/registrations` rewrites and header source in `vercel.json` and the `hiddenRoutes` plugin in `vite.config.js`.
