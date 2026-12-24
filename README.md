# YMR Counselling · City Takers 2026

The public site and staff portal for the Counselling & Follow-up team of Young Ministers Retreat (10th edition, Dec 26–30, 2026, Old Auditorium, Redemption City of God).

- **Public site**: landing page, "Book counselling" (counsellee), "I gave my life to Jesus" (convert) and "Join the team" (counsellor application) wizards.
- **Staff portal** (`/portal`): AI form capture, converts pipeline, counsellee triage and smart matching, counselling team, analytics, notifications (send, history, delivery tracking), exports, activity log, access & roles, editions.
- **Editions**: every record belongs to a YMR year. The portal's edition switcher shows 2024, 2025 and 2026 today; adding a year in `src/config/editions.ts` (and the `editions` table) is all a new December needs.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173, mock data in the browser
npm run typecheck
npm run build
```

To run against a local API, start the backend (`ai-data-capture-portal-api`) and set `VITE_API_MODE=http` and `VITE_API_URL=http://localhost:8000/api` in `.env.local` (see `.env.example`).

Hosting is Vercel: every push to `main` deploys ymrcounselling.com. The GitHub "Build check" workflow typechecks and builds each push so a broken commit shows up.

### Demo accounts (mock mode)

Away from ymrcounselling.com the portal uses an in-browser mock API. Demo logins for each role are in `src/auth/mockUsers.ts`, and the login page has one-click buttons for them. Changes are kept in the browser; **Editions → Reset mock database** clears them.

## Roles

| | Counsellor (`user`) | Admin | Super admin |
|---|:-:|:-:|:-:|
| View converts, AI capture | ✓ | ✓ | ✓ |
| Their own counsellees: details, calls, session reports | ✓ | ✓ | ✓ |
| All converts & counsellees, assigning, team, analytics, exports | | ✓ | ✓ |
| Messages, templates, access & editions, settings, Ask the data | | | ✓ |

The matrix lives in `src/auth/permissions.ts`. The API must enforce the same rules.

## Code map

```
src/
  config/       editions, site facts & ministers, messaging providers
  data/api.ts   the data boundary: mock in the browser, or httpApi.ts for the real API
  data/mock/    deterministic seed data + localStorage change-log
  data/analytics.ts  aggregations (mirror these in SQL on the API)
  auth/         session, permissions, route guard
  components/   brand (embers, skyline, nations burst), landing, portal kit, charts
  pages/public  Home, Counselling, NewBeliever, JoinTeam, Login/Signup
  pages/portal  Overview, Capture, Converts, Counsellees, Team, Analytics, Notifications, Exports, Admin
```

## Assets

Brand marks, edition flyers and gallery photos come from ymrglobal.org. Minister portraits in `public/ministers/` were cropped from the City Takers flyer and are low resolution, so swap in proper headshots when they're available. Videos in `public/videos/` are carried over from 2025.
