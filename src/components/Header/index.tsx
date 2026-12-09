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

export default function Header({ signedIn = false }: { signedIn?: boolean }) {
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
          <Link href="/flow-map" onClick={() => setIsOpen(false)} className={styles.navLink}><Route size={20} /><span>Mapa procesu — demo</span></Link>
          <Link href="/b2b-orders" onClick={() => setIsOpen(false)} className={styles.navLink}><ClipboardClock size={20} /><span>Zamówienia B2B</span></Link>
          <Link href="/workforce" onClick={() => setIsOpen(false)} className={styles.navLink}><ClipboardClock size={20} /><span>Grafiki pracy</span></Link>
          <Link href="/operational-balances" onClick={() => setIsOpen(false)} className={styles.navLink}><ClipboardClock size={20} /><span>Sprzedaż CSV</span></Link>
          <Link href="/owner-dashboard" prefetch={false} onClick={() => setIsOpen(false)} className={styles.navLink}><ClipboardClock size={20} /><span>Panel właściciela</span></Link>
          <Link href="/demand-history" onClick={() => setIsOpen(false)} className={styles.navLink}><ClipboardClock size={20} /><span>Historia sprzedaży i dostępności</span></Link>
          <Link href="/production-plans" onClick={() => setIsOpen(false)} className={styles.navLink}><ClipboardClock size={20} /><span>Plany produkcji</span></Link>
          <Link href="/fermentation-observations" prefetch={false} onClick={() => setIsOpen(false)} className={styles.navLink}><ClipboardClock size={20} /><span>Obserwacje fermentacji</span></Link>
          <Link href="/investment-scenarios" onClick={() => setIsOpen(false)} className={styles.navLink}><ClipboardClock size={20} /><span>Scenariusze inwestycyjne</span></Link>
          <Link href="/kopiec-intelligence" prefetch={false} onClick={() => setIsOpen(false)} className={styles.navLink}><ClipboardClock size={20} /><span>Kopiec Intelligence</span></Link>
          <Link href="/recipes" onClick={() => setIsOpen(false)} className={styles.navLink}><Croissant size={20} /><span>Receptury</span></Link>
          <Link href="/production-records" prefetch={false} onClick={() => setIsOpen(false)} className={styles.navLink}><ClipboardClock size={20} /><span>Produkcja</span></Link>
          <Link
            href="/"
            onClick={() => setIsOpen(false)}
            className={styles.navLink}
          >
            <Home size={20} />
            <span>Fermentation Calculator</span>
          </Link>
          <Link
            href="/hydration"
            onClick={() => setIsOpen(false)}
            className={styles.navLink}
          >
            <Droplets size={20} />
            <span>Hydration Calculator</span>
          </Link>
          <Link
            href="/bake-a-long"
            onClick={() => setIsOpen(false)}
            className={styles.navLink}
          >
            <Route size={20} />
            <span>Bake-A-Long</span>
          </Link>
          <Link
            href="/bake-history"
            onClick={() => setIsOpen(false)}
            className={styles.navLink}
          >
            <ClipboardClock size={20} />
            <span>Bake History</span>
          </Link>
        </nav>
      </aside>
    </>
  );
}
