# SathiConnect — Admin portal (Vue 3 SPA)

Administrator interface for SathiConnect. It talks **only** to the same-origin Laravel API at `/api/v1/admin` using the host-only session cookie + `X-XSRF-TOKEN`. There are no tokens and nothing is stored in localStorage. Every action is authorised by the API; menus only hide what your role can't use.

## Run
```bash
npm ci
npm run dev          # http://portal.sathiconnect.local:5180 — Vite + HMR; proxies /api to Apache on the same host
npm run build        # → dist/, served by Apache at http://portal.sathiconnect.local (Laravel public/admin-spa → ../../sathi_connect-admin/dist)
npm run typecheck
```

## Structure
- `src/core`, `src/layouts`, `src/plugins/vuetify`, `src/assets/styles`: the shell adapted from the consultancy admin (vertical nav, theme, Vuetify defaults). See `sathi_connect-web/docs/reuse-register.md`.
- `src/views/auth`: sign-in → mandatory two-factor (challenge or first-time enrollment, recovery codes shown once).
- `src/views/pages`: dashboard, users, activities/rides, report cases (audited evidence), reviews, moderation history, catalogs, matching versions, staff, roles, audit log, analytics, account security.
- `src/services/api.ts`: axios with cookies + XSRF. `src/store/auth.ts` mirrors `GET /auth/me`.

Deliberately **not** ported from the consultancy: bearer-token auth, Firebase push, branding API, router tabs, remote Google Fonts, and all consultancy business modules. The consultancy's "preview as" was not copied; SathiConnect has its own read-only **Login as member** (deviation D7 in `sathi_connect-web/docs/architecture.md`: fresh 2FA, a reason, 30 minutes at most, no private messages, audited).

## UI conventions
- Font: Inter, bundled locally (`@fontsource-variable/inter`); icons: Remix Icon (`ri-*`).
- List pages use `PageHeader`, a `.filter-bar`, `VDataTableServer` with `PersonCell` / `DateCell` / `StatusChip`, and `TableEmpty` for the empty state. Shared table styles live in `src/assets/styles/_data-table.scss`.
