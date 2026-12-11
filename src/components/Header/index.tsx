'use client';
import Button from "@/components/Button";
import Link from 'next/link';
import { useState, useRef, useEffect } from "react";
import { logout } from '@/features/auth/logout';
import { loginHref } from '@/features/auth/navigation';
import {
  Home,
  Menu,
  X,
  Route,
  ClipboardClock,
  Croissant,
  Droplets,
} from "lucide-react";
import styles from "./Header.module.css";

const navigation = [
  { href: '/flow-map', label: 'Mapa procesu — demo', Icon: Route, unfinished: true },
  { href: '/b2b-orders', label: 'Zamówienia B2B', Icon: ClipboardClock, unfinished: true },
  { href: '/workforce', label: 'Grafiki pracy', Icon: ClipboardClock, unfinished: true },
  { href: '/operational-balances', label: 'Sprzedaż CSV', Icon: ClipboardClock, unfinished: true },
  { href: '/owner-dashboard', label: 'Panel właściciela', Icon: ClipboardClock, unfinished: true, prefetch: false },
  { href: '/demand-history', label: 'Historia sprzedaży i dostępności', Icon: ClipboardClock, unfinished: true },
  { href: '/production-plans', label: 'Plany produkcji', Icon: ClipboardClock, unfinished: true },
  { href: '/fermentation-observations', label: 'Obserwacje fermentacji', Icon: ClipboardClock, unfinished: true, prefetch: false },
  { href: '/investment-scenarios', label: 'Scenariusze inwestycyjne', Icon: ClipboardClock, unfinished: true },
  { href: '/kopiec-intelligence', label: 'Kopiec Intelligence', Icon: ClipboardClock, unfinished: true, prefetch: false },
  { href: '/recipes', label: 'Receptury', Icon: Croissant },
  { href: '/production-records', label: 'Produkcja', Icon: ClipboardClock, prefetch: false },
  { href: '/', label: 'Fermentation Calculator', Icon: Home },
  { href: '/hydration', label: 'Hydration Calculator', Icon: Droplets },
  { href: '/bake-a-long', label: 'Bake-A-Long', Icon: Route, unfinished: true },
  { href: '/bake-history', label: 'Bake History', Icon: ClipboardClock, unfinished: true },
];

export default function Header({ signedIn = false, showUnfinished = false }: { signedIn?: boolean; showUnfinished?: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutFailed, setLogoutFailed] = useState(false);
  const asideRef = useRef<HTMLElement>(null); // Create a ref for the aside element
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const sidebarClassName = `${styles.sidebar} ${
    isOpen ? styles["sidebar-open"] : ""
  }`;

  const closeMenu = () => {
    setIsOpen(false);
    menuButtonRef.current?.focus();
  };

  useEffect(() => {
    if (!isOpen) return;
    closeButtonRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Effect to handle clicks outside the aside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        asideRef.current &&
        !asideRef.current.contains(event.target as Node) &&
        isOpen
      ) {
        setIsOpen(false);
      }
    }

    // Attach the event listener
    document.addEventListener("mousedown", handleClickOutside);

    // Cleanup the event listener on component unmount
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]); // Re-run effect if isOpen changes

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setLogoutFailed(false);
    try {
      await logout();
    } catch {
      setLogoutFailed(true);
      setSigningOut(false);
    }
  }

  const authControls = <div className={styles.authControls}>
    {signedIn ? (
      <Button type="button" className={styles.authButton} disabled={signingOut} onClick={signOut}>
        {signingOut ? 'Wylogowywanie…' : 'Wyloguj się'}
      </Button>
    ) : (
      <Link href={loginHref()} className={styles.authLink}>Zaloguj się</Link>
    )}
    {logoutFailed && <p role="alert">Nie udało się wylogować. Spróbuj ponownie.</p>}
  </div>;

  return (
    <>
      <header className={styles.header}>
        <Button
          ref={menuButtonRef}
          onClick={() => setIsOpen(true)}
          className={styles["icon-button"]}
          aria-label="Open menu"
          aria-expanded={isOpen}
          aria-controls="main-navigation"
        >
          <Menu size={24} />
        </Button>
        <h1 className={styles.title}>
          <Link href="/" className={styles["centered-link-content"]}>
            <Croissant /> 5ciastek
          </Link>
        </h1>
        {authControls}
      </header>

      <aside id="main-navigation" ref={asideRef} className={sidebarClassName}>
        <div className={styles["sidebar-header"]}>
          <h2 className={styles["sidebar-title"]}>
            <Link href="/" className={styles["desktop-title"]} onClick={() => setIsOpen(false)}>
              <Croissant /> 5ciastek
            </Link>
            <span className={styles["mobile-title"]}>Navigation</span>
          </h2>
          <Button
            ref={closeButtonRef}
            onClick={closeMenu}
            className={styles["icon-button"]}
            aria-label="Close menu"
          >
            <X size={24} />
          </Button>
        </div>

        <div className={styles.desktopAuth}>{authControls}</div>
        <nav className={styles.nav}>
          {navigation.filter(item => showUnfinished || !item.unfinished).map(({ href, label, Icon, prefetch }) => (
            <Link key={href} href={href} prefetch={prefetch} onClick={() => setIsOpen(false)} className={styles.navLink}>
              <Icon size={20} /><span>{label}</span>
            </Link>
          ))}
        </nav>
      </aside>
    </>
  );
}
