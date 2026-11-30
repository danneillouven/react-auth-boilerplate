import { Link, useLocation, useNavigate } from '@tanstack/react-router'
import type { ComponentProps } from 'react'
export function AppLink({
  href,
  ...props
}: ComponentProps<'a'> & { href: string }) {
  return <Link to={href} {...props} />
}
export function useNavigation() {
  const location = useLocation()
  const navigate = useNavigate()
  return {
    pathname: location.pathname,
    search: location.searchStr,
    go: (href: string, replace = false) => {
      void navigate({ href, replace })
    },
  }
}
