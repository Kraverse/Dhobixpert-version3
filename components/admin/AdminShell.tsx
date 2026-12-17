import type { ReactNode } from "react";
import Link from "next/link";
import { LogoutButton } from "@/components/auth/LogoutButton";
import "./admin.css";

/** Sections of the admin dashboard. Built ones link; the rest are listed for later stages. */
export const ADMIN_SECTIONS = [
  { id: "home", label: "Dashboard", href: "/admin", built: true, icon: "grid" },
  { id: "orders", label: "Orders", href: "/admin/orders", built: true, icon: "orders" },
  { id: "pickups", label: "Pickup & Delivery", href: "/admin/pickups", built: true, icon: "truck" },
  { id: "processing", label: "Processing", href: "/admin/processing", built: true, icon: "layers" },
  { id: "customers", label: "Customers", href: "/admin/customers", built: true, icon: "users" },
  { id: "services", label: "Services & Pricing", href: "/admin/services", built: true, icon: "tag" },
  { id: "analytics", label: "Analytics", href: "/admin/analytics", built: true, icon: "chart" },
  { id: "payments", label: "Payments", href: "/admin/payments", built: true, icon: "card" },
  { id: "support", label: "Support", href: "/admin/support", built: true, icon: "chat" },
  { id: "settings", label: "Settings", href: "/admin/settings", built: true, icon: "gear" },
] as const;

function NavIcon({ id }: { id: string }) {
  // Small inline glyphs so the sidebar needs no icon font or external asset.
  const glyphs: Record<string, string> = {
    grid: "▦", orders: "🧾", truck: "🚚", layers: "🗂", users: "👥",
    tag: "🏷", chart: "📊", card: "💳", chat: "💬", gear: "⚙",
  };
  return <span className="admin-nav-icon" aria-hidden="true">{glyphs[id] ?? "•"}</span>;
}

export function AdminShell({ email, current, children }: { email: string; current: string; children: ReactNode }) {
  const initial = email.charAt(0).toUpperCase() || "A";
  return (
    <div className="admin-shell-v2">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-badge">DX</span>
          <span className="admin-brand-name">DhobiXpert</span>
        </div>
        <nav className="admin-sidenav" aria-label="Admin sections">
          {ADMIN_SECTIONS.map((s) =>
            s.built ? (
              <Link key={s.id} href={s.href} aria-current={current === s.id ? "page" : undefined}>
                <NavIcon id={s.icon} />
                {s.label}
              </Link>
            ) : (
              <span key={s.id} title="Coming in a later stage">
                <NavIcon id={s.icon} />
                {s.label}
              </span>
            ),
          )}
        </nav>
        <a className="admin-sidenav-foot" href="/" target="_blank" rel="noreferrer">View customer website</a>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <input className="admin-search" type="search" placeholder="Search order ID or customer" aria-label="Search" />
          <div className="admin-topbar-actions">
            <Link className="admin-btn admin-btn-orange" href="/admin/orders">+ New order</Link>
            <span className="who">{email}</span>
            <span className="admin-avatar">{initial}</span>
            <LogoutButton />
          </div>
        </header>
        <main className="admin-body">{children}</main>
      </div>
    </div>
  );
}
