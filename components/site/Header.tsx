"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { firstName } from "@/lib/customers";
import { useSession } from "@/lib/use-session";
import { Icon } from "./Icon";

const NAV = [
  ["/", "Home"],
  ["/#services", "Services and prices"],
  ["/#how", "How it works"],
  ["/#reviews", "Reviews"],
  ["/#faq", "FAQs"],
  ["/#contact", "Contact"],
  ["/track", "Track order"],
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const { user, checked, logout } = useSession();
  const close = () => setOpen(false);

  // Close the account dropdown on an outside click or Escape.
  useEffect(() => {
    if (!accountOpen) return;
    const onClick = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAccountOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [accountOpen]);

  async function handleLogout() {
    setAccountOpen(false);
    close();
    await logout();
    router.push("/");
    router.refresh();
  }

  const first = firstName(user?.name ?? null);

  return (
    <header className="header">
      <div className="wrap header-row">
        <Link className="logo" href="/" onClick={close} aria-label="DhobiXpert home">
          <img src="/images/logo.png" alt="DhobiXpert" width={480} height={177} />
        </Link>
        <nav className={`nav ${open ? "open" : ""}`} aria-label="Main" id="main-nav">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} onClick={close} aria-current={href === "/" && pathname === "/" ? "page" : undefined}>
              {label}
            </Link>
          ))}
          {checked && user ? (
            <>
              <Link className="nav-login" href="/account" onClick={close}>
                My account{first ? ` (${first})` : ""}
              </Link>
              <button type="button" className="nav-login nav-logout" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <Link className="nav-login" href="/login" onClick={close}>
              Log in
            </Link>
          )}
        </nav>
        <div className="header-actions">
          {!checked ? (
            <span className="header-account-skel" aria-hidden="true" />
          ) : user ? (
            <div className="account-menu" ref={accountRef}>
              <button
                type="button"
                className="btn btn-line header-account"
                onClick={() => setAccountOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={accountOpen}
              >
                <Icon name="user" size={18} />
                <span className="header-account-name">{first || "My account"}</span>
                <Icon name="chevronDown" size={16} />
              </button>
              {accountOpen && (
                <div className="account-dropdown" role="menu">
                  <Link href="/account" role="menuitem" onClick={() => { setAccountOpen(false); close(); }}>
                    <Icon name="user" size={16} /> My account
                  </Link>
                  <button type="button" role="menuitem" onClick={handleLogout}>
                    <Icon name="logout" size={16} /> Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link className="btn btn-line header-login" href="/login">
              Log in
            </Link>
          )}
          <Link className="btn btn-orange header-book" href="/book" onClick={close}>
            Book pickup
          </Link>
          <button
            type="button"
            className="menu-btn"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="main-nav"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            <Icon name={open ? "close" : "menu"} size={24} />
          </button>
        </div>
      </div>
    </header>
  );
}
