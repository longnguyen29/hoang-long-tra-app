# House of Hoàng Long — Heritage app (Claude instructions)

Next.js 16 (App Router) + Supabase + Vercel. Production: https://www.hoanglongtra.com
Read `design.md` before any UI change; tokens live in `tokens.css` (paper / jade ink / brass).

## Surfaces
- Public site (`app/`, `components/public`, `components/home-editorial`) — Vietnamese first, `/en /ja /zh /ru` international pages.
- `/xuc-tien` — trade-promotion & cooperation portal for authorities, agencies, investors. Content in `lib/trade-promotion.js`. Every national figure must carry a public source; company figures are labelled company-declared; programmes are offers, never claimed results. Must stay clearly an enterprise site, not a state agency.
- `/admin` — staff workbench. Navigation in `components/staff/staff-navigation.js`; ⌘K quick-jump in `QuickJump.jsx`.
- `/admin/company` — Sổ công ty: state deadlines, company papers with expiry, month close, company setup. Logic in `lib/company-desk.js`; never show "ổn" when data failed to load or was never checked.
- `/partners` — partner network.

## Admin rules
- Every `app/admin/**/page.js` is a server component that calls `staffPageProps(path, { managerOnly })` from `lib/staff-page-session.js` before rendering. Never gate an admin page only in the browser.
- Client screens live next to the page (`XScreen.jsx`) and get `supabase` + `logout` from `useStaffClient()`.
- Staff API routes authenticate with `lib/staff-api-auth.js`; module access in `lib/staff-workspace.js`.

## AI
- All AI goes through `lib/claude.js` (Anthropic Messages API, forced single tool for structured output). Env: `ANTHROPIC_API_KEY`, optional `CLAUDE_MODEL`, `CLAUDE_{ASSISTANT,GROWTH,MEMORY}_MODEL`.
- Customer text is untrusted data; outputs are drafts that require human review. Never store raw chats or model output beyond what features already store.

## Data
- Schema changes only as new numbered files in `supabase/migrations/`; never edit applied migrations. Supabase project `wwhrnbgvlfccriudvhqy`.
- Public enquiries (`/api/*-enquiries`) are rate-limited and origin-checked; reuse them rather than adding tables.

## Verify
- `node --test` on the relevant `lib/*.test.mjs` / `tests/*.test.mjs` (`npm run test:ai`, `test:partners`, …)
- `NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=x npx next build`
