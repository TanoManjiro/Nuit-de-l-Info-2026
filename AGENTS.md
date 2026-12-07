<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Foreground loading uses one shared coffee controller; wrap explicit session/report writes before badge checks and observe path-changing navigation only. Why: avoid stacked modals, false success messages and background interruptions.

- All calculation logic lives in `src/lib/` as pure functions with Vitest tests in `src/test/`. Why: the user requires testable logic kept out of components.
- Database migrations are non-destructive (additive, `if not exists`, no drops of user data). Why: user requirement.
- Update `architecture.md` in the same change whenever the schema or access rules change. Why: it is the user's reference document.
- Roles live in `public.user_roles` (checked with `has_role()`), never on `profiles`. Why: users can edit their own profile row, so a role column there could be self-granted.
- Signed-in pages live under `src/routes/_authenticated/` and share the bottom tab bar layout. Why: one gate and one layout for the whole app.
- Swell, wind and tide come from Open-Meteo, fetched in the browser through `conditionsQueryOptions` (one query per spot, shared by list and detail) with the cache duration set in `src/lib/conditions-data.ts`. Why: the user wants few API calls and no key; never fetch Open-Meteo elsewhere.
- A surfer has at most one `in_progress` session (partial unique index). Screens read it with `activeSessionQueryOptions` and derive the timer from `started_at`; never keep the running session only in browser state. Why: it must survive closing the app.
- Questionnaire answers are stored as the codes listed in `src/lib/report.ts`; session photos go to the private `session-photos` bucket under `<user id>/…` and `photo_url` holds the storage path, never a public URL. Why: photos are personal data and RLS relies on the folder name.
- History screens (`/historique`, `/historique/$sessionId`) read existing tables through `src/lib/history-data.ts`; statistics come from the pure functions in `src/lib/stats.ts` and count completed sessions only. Why: the user wants calculations tested and no new tables for the history.
- Screens that open the questionnaire from the history pass `?retour=historique` so saving or skipping returns to the session detail. Why: the user completes missing answers from the history.
- `/admin` (Surfrider) is gated by `isAdminQueryOptions` (reads `user_roles`) in `beforeLoad` and in the tab bar; that gate is UI only, RLS `has_role()` policies are what protect the data. Why: a client check can be bypassed.
- Admin statistics, month/season logic and the CSV use Paris time via `src/lib/paris-time.ts`, not the device timezone. Why: Surfrider staff must get the same figures and file from any computer.
- `buildSessionsCsv` output is `;`-separated UTF-8 with BOM and CRLF, neutralises formula-leading text and writes levels without hyphens. Why: the file must open cleanly and safely in Excel.
- Leaflet is imported only in `src/components/admin-map.tsx`, loaded with `React.lazy`; tiles come from `tile.openstreetmap.org` with attribution. Why: Leaflet needs the browser at import time.
- Badge and streak rules live only in `src/lib/badges.ts`; after every write that ends a session, saves a report or saves symptoms, call `useBadgeCheck()`. Only codes returned by the conflict-ignoring insert are celebrated. Why: each badge must be stored and shown exactly once.
- `supabase/seed_demo.sql` is the only demo data: fixed `d0000000-…`/`d1000000-…` ids, idempotent inserts, dates relative to `now()`, demo accounts unable to sign in. Why: it must be safe to rerun and easy to remove after the jury demo.
- CyberDéfis (`/cyberdefis`, `/cyberdefis/planche`, `/ndi/*` — `scannavis` is the domain) keeps its rules in `src/lib/cyber.ts`: answers are checked against SHA-256 hashes and secrets are XOR-encrypted, never written in clear. Progress lives in localStorage; the `cyber_escape` badge is written by `awardCyberBadge` on the final page only. Why: reading the bundle must not hand out the solution.
- Traversée sous la Manche (`/evenement`, `/evenement/memory`, défi Eurotunnel): state and rules live in `src/lib/crossing.ts`, texts in `src/lib/i18n.ts` (FR/EN, same keys), the game in `src/lib/memory.ts`; `CrossingProvider` (root) owns tunnel/dark mode, language, remous, shake foam and network messages. Offline: `public/sw.js` (registered in production only, never in the Lovable iframe) caches pages and assets, and `OfflineQuerySync` keeps successful queries in localStorage for 24 h, cleared on sign-out. Why: the app must stay usable during a 35-minute crossing without network.
