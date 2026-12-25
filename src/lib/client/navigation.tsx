'use client';

import NextLink from 'next/link';
import { useParams as useNextParams, usePathname, useRouter } from 'next/navigation';
import { useEffect, type ComponentProps, type MouseEvent, type ReactNode } from 'react';

type NextLinkProps = ComponentProps<typeof NextLink>;
type LinkProps = Omit<NextLinkProps, 'href'> & { to: string };

export function Link({ to, ...rest }: LinkProps) {
  return <NextLink href={to} {...rest} />;
}

export function useNavigate() {
  const router = useRouter();
  return (to: string, options?: { replace?: boolean }) => {
    if (options?.replace) router.replace(to);
    else router.push(to);
  };
}

export function useParams<T extends Record<string, string> = Record<string, string>>(): T {
  return (useNextParams() ?? {}) as T;
}

export function useLocation() {
  return { pathname: usePathname() };
}

export function Navigate({ to, replace = true }: { to: string; replace?: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (replace) router.replace(to);
    else router.push(to);
  }, [replace, router, to]);
  return null;
}

export function NavLink({ to, className, children, onClick, ...rest }: LinkProps & { children?: ReactNode }) {
  const pathname = usePathname();
  const active = pathname === to || pathname.startsWith(`${to}/`);
  const merged = typeof className === 'string'
    ? `${className}${active ? ' active' : ''}`
    : active ? 'active' : undefined;
  return (
    <NextLink
      href={to}
      className={merged}
      aria-current={active ? 'page' : undefined}
      onClick={onClick as (event: MouseEvent<HTMLAnchorElement>) => void}
      {...rest}
    >
      {children}
    </NextLink>
  );
}
