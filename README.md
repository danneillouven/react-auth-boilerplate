# React Auth Boilerplate

A separate auth-enabled copy of `../react-boilerplate`, built with Vite, strict TypeScript, TanStack Router, React Query, Axios, Zod, Zustand, and Tailwind CSS v4.

## Setup

Use Node.js 24+ and npm. Configure and seed the sibling Node API first, then:

```sh
npm install
cp .env.example .env.local
npm run dev -- --port 5173
```

`VITE_API_BASE_URL` defaults to `http://localhost:3001/api`. Set the API's `CORS_ORIGINS` to include this client's exact origin. Vite-prefixed environment variables are public; never place secrets in them.

The access token remains in memory. Refresh uses the Node API's HTTP-only cookie with credentialed requests. Session bootstrap finishes before guards run. Concurrent refreshes share one request. Invalid sessions return to login; temporary service failures show a retryable error instead of deleting session state.

## References

- Behavior, structure, and management components: `/Users/psyxph/Developer/pos/client`.
- Light/dark color tokens: `/Users/psyxph/Developer/receipt_photobooth/admin-client/src/index.css`.

The POS toolbar, list/grid cards, table classes, skeletons, sidebar primitives, mobile dialogs/sheets, and related UI primitives are reused. Feature orchestration and forms are adapted to the boilerplate API and basic account data. No businesses, branches, sales, products, or other POS features are included. The original client boilerplates remain unchanged.

## Pages and permissions

- `/login`: guest-only login by email, generated username, or mobile.
- `/forgot-password`, `/reset-password?token=...`, `/verify-email?token=...`: public email recovery and verification. `/verify-email` without a token requests a new verification email.
- `/change-password`: authenticated password change; required before management access for new managed accounts.
- `/users`: `users.read`; create uses `users.create`, deletion uses `users.delete`, and edits, activation, archive/restore, and admin password reset use `users.update`.
- `/permissions`: `permissions.read`; role editing/direct grants use `permissions.update`, role deletion uses `roles.delete`, and membership changes use `users.update`. Role lookups use `roles.read`.
- `/`: first accessible management page; `/forbidden`: no management access.

Accounts contain first/middle/last names, email, generated username, optional mobile number, optional HTTPS avatar URL, account status, system account level, roles, and permission information. Only system administrators can assign the system `admin` level. Custom roles are separate and multiple roles may be assigned to a user.

Create users with a supplied or generated temporary password. The form generates a fresh 20-character password with browser cryptography; share it securely. Managed accounts may sign in immediately and must change the initial password. Public email signup remains a separate verification flow. Passwords are never stored in browser storage. After a password change or reset, sign in again. User details offer admin reset and show the new temporary password once. Active and archived users share the user-management page; restoration preserves basic account data and surviving assignments.

User information and role membership use separate API operations. If membership saving fails after the user is saved, keep the dialog open and use Retry role assignment; the account is not created again.

Query results belong to React Query. Only session metadata and the React client's in-memory token live in Zustand. List view preferences may be stored locally. Client action checks supplement the API's live database authorization.

## Validation

Run `npm run build` for TypeScript and a production build. No lint command is needed for this change.

For isolated end-to-end checks, install both client dependencies, build the Next client, install Chromium with `npx playwright install chromium` from the React auth client, then run `npm run test:clients` from the sibling `nodejs-boilerplate`. The runner provisions disposable PostgreSQL, Redis, and Mailpit services, applies migrations only there, runs API tests, starts both clients on random loopback ports, exercises browser workflows, and cleans up its services. Docker is required. Screenshots and failure traces are written to the React auth client's ignored `test-results/` directory.

## API contracts

Both clients call `/auth/login`, `/auth/check`, `/auth/profile`, `/auth/change-password`, and `/auth/reset-password/:id`; user requests use `/users` with POS PascalCase fields and `{users,total,page,pageSize,hasMore,nextPage?}` pagination. Archive/restore use `/users/archive/:id` and `/users/unarchive/:id`; archived listing uses `/users/archived`. The Next server calls the canonical login/refresh/logout endpoints, forwards upstream refresh cookies server-side, and keeps both session cookies HTTP-only. See the sibling API README for the complete route and permission mapping.

Role options, role members, user roles, and the permission catalog use paginated GET responses with `page`, `pageSize`, `search`, `sortOrder`, and `{items,total,page,pageSize,hasMore,nextPage?}`. Their selectors and dialogs use infinite queries with Load more controls. Loading is button-driven; automatic scroll triggering is not enabled. Membership dialog edits use atomic add/remove operations so unloaded assignments are preserved.

Both `nodejs-boilerplate` and `nestjs-boilerplate` implement the same API contract. Switching backend requires changing the API base URL and starting a fresh session. Consent and profile-picture request helpers are available; Next also forwards multipart uploads with bounded body sizes. No separate API token routes are required. API accounts now include terms/privacy timestamps and session flags.
