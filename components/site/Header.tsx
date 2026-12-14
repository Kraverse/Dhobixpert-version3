"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "./Icon";

const NAV = [
  ["/#services", "Services and prices"],
  ["/#how", "How it works"],
  ["/#faq", "FAQs"],
  ["/#contact", "Contact"],
  ["/track", "Track order"],
];

export function Header() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="header">
      <div className="wrap header-row">
        <Link className="logo" href="/" onClick={close} aria-label="DhobiXpert home">
          <img src="/images/logo.png" alt="DhobiXpert" width={480} height={177} />
        </Link>
        <nav className={`nav ${open ? "open" : ""}`} aria-label="Main" id="main-nav">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} onClick={close}>
              {label}
            </Link>
          ))}
          <Link className="nav-login" href="/login" onClick={close}>
            Log in
          </Link>
        </nav>
        <div className="header-actions">
          <Link className="btn btn-line header-login" href="/login">
            Log in
          </Link>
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
