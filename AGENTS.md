# Repo Rules

## Scope

Root rules apply everywhere unless deeper `AGENTS.md` overrides.

## App Shape

- React + TypeScript, strict mode.
- App shell, providers, router wiring, route declarations: `src/app/`.
- TanStack Router route objects: `src/app/routes/`.
- Feature modules: `src/features/`.
- Feature route screens live at feature root, with feature-scoped `components/`, `dialogs/`, `forms/`, `hooks/`, `stores/`, `types/`, `utils/`, and optional `assets/`.
- Shared components: `src/components/`; shadcn primitives: `src/components/ui/`.
- API clients: `src/api/endpoints/`.
- HTTP and realtime contracts, including all exported API types: `src/schema/`.
- App-wide Zustand stores: `src/store/`; feature-local Zustand stores live under their feature.
- Tailwind v4 tokens: `src/index.css`.
- Static assets: `public/`.
- Generated build output: `dist/`; do not edit.

## Commands

- `npm install`: install deps.
- `npm run dev`: Vite dev server.
- `npm run build`: `tsc -b` + production build.
- `npm run preview`: serve production build.

## Global Code Rules

- Prefer `@/...` imports.
- Keep explicit types at boundaries: API, stores, props.
- Treat Zod schemas as the single source of truth for API contracts. Infer contract types with `z.infer`, `z.input`, or `z.output`; do not add handwritten API response interfaces.
- Name schema values and functions in camelCase (for example, `upsertBusinessSchema`); reserve PascalCase for types, classes, and React components. Keep serialized API field casing identical to the backend contract.
- Follow existing file style; no drive-by format.
- Before adding helper/function, search for existing implementation.
- Single-use helper stays local. Shared helper goes to `src/lib/`.
- If code in `src/components`, `src/lib`, or other shared/global folders is used by only one feature, move it into that feature.
- If functions, components, or similar parts are duplicated across multiple completed features, extract them into the appropriate shared/global folder.

## App Optimization

- Keep rerenders small: memoize only when props/data churn proves it useful.
- Keep derived data outside JSX when repeated or expensive.
- Avoid duplicate network calls; reuse existing query/API/store paths.
- Lazy-load page-level screens through routes.
- Do not add new dependencies for small helpers or UI already covered by existing stack.

## Tests

- No test runner configured.
- If adding tests, keep near code: `src/**/__tests__/*.test.tsx`.
- Include clear manual reproduction/how-to-test notes.

## Commits / PRs

- Conventional commits: `feat(scope): ...`, `fix(scope): ...`, `refactor(scope): ...`, `chore(dependencies): ...`.
- PR needs summary, how-to-test, screenshots for UI, config/env notes.

## Security

- Runtime config uses `.env.*` Vite vars like `VITE_API_BASE_URL`, `VITE_API_KEY`.
- Do not commit real secrets.
