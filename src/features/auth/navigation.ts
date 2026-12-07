export type AppSearchParams = Readonly<Record<string, string | readonly string[] | undefined>>;

const appPaths = new Set([
  '/', '/hydration', '/flow-map', '/recipes', '/profile', '/bake-a-long', '/bake-history',
  '/b2b-orders', '/demand-history', '/fermentation-observations', '/operational-balances',
  '/owner-dashboard', '/production-plans', '/quality-journal', '/workforce', '/investment-scenarios',
  '/kopiec-intelligence',
]);
const detailPath = /^\/(?:b2b-orders|fermentation-observations|operational-balances|production-plans|workforce|investment-scenarios(?:\/comparisons)?)\/[\w-]+$/;

export function returnDestination(value: string | readonly string[] | null | undefined): string {
  if (typeof value !== 'string' || /[\s#]/u.test(value)) return '/';
  const [pathname] = value.split('?', 1);
  if (!appPaths.has(pathname) && !detailPath.test(pathname)) return '/';
  try {
    decodeURIComponent(value);
    return value;
  } catch {
    return '/';
  }
}

export function loginHref(pathname?: string, searchParams?: AppSearchParams): string {
  if (!pathname) return '/login';
  const query = new URLSearchParams();
  for (const [key, values] of Object.entries(searchParams ?? {})) {
    if (typeof values === 'string') query.append(key, values);
    else for (const value of values ?? []) query.append(key, value);
  }
  const search = query.toString();
  const destination = returnDestination(search ? `${pathname}?${search}` : pathname);
  return destination === '/' ? '/login' : `/login?${new URLSearchParams({ returnTo: destination })}`;
}
