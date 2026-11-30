# Routes Rules

## Scope

Rules for `src/app/routes`.

## Pattern

- Use `createRoute` from `@tanstack/react-router`.
- Use `appLayoutRoute` as parent for app routes.
- Protected routes need `beforeLoad: requireAuth`.
- Lazy-load feature screens with `lazyRouteComponent(() => import("@/features/..."))`.
- Every lazy route needs `pendingComponent`.
- Direct component import only for small/necessary exceptions.

```tsx
const SampleScreen = lazyRouteComponent(() => import("@/features/sample/sample-screen"));

export const sample = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: "/sample",
  component: SampleScreen,
  pendingComponent: () => <p role="status">Loading...</p>,
});
```

## App Optimization

- Keep route files thin: route config only, no page logic.
- Lazy-load page screens to keep initial bundle small.
- Preserve auth guard consistency; avoid duplicate auth checks in pages when route guard already covers it.
- Do NOT run lint or auto-fix lint issues.
