import { createRootRoute, Outlet } from '@tanstack/react-router'
export const rootRoute = createRootRoute({
  component: Outlet,
  notFoundComponent: () => <p className="p-6">Page not found</p>,
  errorComponent: ({ error }) => (
    <div className="p-6" role="alert">
      <h1>Unable to load this page</h1>
      <p>{error instanceof Error ? error.message : 'Please try again.'}</p>
      <button onClick={() => window.location.reload()}>Retry</button>
    </div>
  ),
})
