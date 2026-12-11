import '@/styles.css';
import Header from '@/components/Header';
import { readAppSession } from '@/features/auth/session.server';
import { unfinishedFeaturesEnabled } from '@/features/release/scope';
import { Providers } from './providers';
export const metadata = { title: 'KopiecOS - Sourdough Assistant', icons: { icon: '/favicon.svg' } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const signedIn = Boolean(await readAppSession());
  return <html lang="pl"><body className="root-body"><Providers><Header signedIn={signedIn} showUnfinished={unfinishedFeaturesEnabled()} /><main className="root-main">{children}</main></Providers></body></html>;
}
