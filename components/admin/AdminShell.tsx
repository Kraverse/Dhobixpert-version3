import type { ReactNode } from "react";
import { LogoutButton } from "@/components/auth/LogoutButton";
import "./admin.css";

/** Sections of the admin dashboard. */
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

export const ADMIN_TITLES: Record<string, string> = {
  home: "Dashboard", orders: "Orders", pickups: "Pickup & Delivery",
  processing: "Processing", customers: "Customers", services: "Services & Pricing",
  analytics: "Analytics", payments: "Payments", support: "Support", settings: "Settings",
};

const ICON_PATHS: Record<string, ReactNode> = {
  grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></>,
  orders: <><path d="M6 3.5h9l3 3V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z"/><path d="M8.5 9h7M8.5 13h7M8.5 17h4.5" strokeLinecap="round"/></>,
  truck: <><path d="M3 6.5h10v9H3z"/><path d="M13 10h3.5l3 3v2.5H13z"/><circle cx="7" cy="18" r="1.7"/><circle cx="17" cy="18" r="1.7"/></>,
  layers: <><path d="M12 3.5 21 8l-9 4.5L3 8z"/><path d="M3 13l9 4.5L21 13"/><path d="M3 17.5 12 22l9-4.5"/></>,
  users: <><circle cx="9" cy="8" r="3.4"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6"/><path d="M16 6.2a3.1 3.1 0 0 1 0 6"/><path d="M21 20c0-3-1.9-5.2-4.5-5.8"/></>,
  tag: <><path d="M11.5 3.5h6a1 1 0 0 1 1 1v6l-9.5 9.5a1 1 0 0 1-1.4 0L3.5 16a1 1 0 0 1 0-1.4L13 5.1"/><circle cx="16" cy="8" r="1.4"/></>,
  chart: <><path d="M4 19.5V10M11 19.5V4.5M18 19.5v-7" strokeLinecap="round"/><path d="M3 19.5h18" strokeLinecap="round"/></>,
  card: <><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 9.5h18M6.5 14.5h4" strokeLinecap="round"/></>,
  chat: <path d="M4 5.5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H9l-4.2 3.3A.6.6 0 0 1 4 19.3V17H4a1 1 0 0 1-1-1v-9.5a1 1 0 0 1 1-1Z"/>,
  gear: <><circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.3M12 18.2v2.3M20.5 12h-2.3M5.8 12H3.5M17.8 6.2l-1.6 1.6M7.8 16.2l-1.6 1.6M17.8 17.8l-1.6-1.6M7.8 7.8 6.2 6.2" strokeLinecap="round"/></>,
  search: <><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4" strokeLinecap="round"/></>,
  plus: <path d="M12 5v14M5 12h14" strokeLinecap="round"/>,
};

export function AdminIcon({ id, className }: { id: string; className?: string }) {
  return <svg className={className ?? "admin-nav-icon"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{ICON_PATHS[id] ?? <circle cx="12" cy="12" r="2"/>}</svg>;
}

export function AdminShell({ email, name, current, children }: { email: string; name?: string | null; current: string; children: ReactNode }) {
  const displayName = name?.trim() || email;
  const initial = displayName.charAt(0).toUpperCase() || "A";
  const title = ADMIN_TITLES[current] ?? "Dashboard";
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(new Date());

  return (
    <div className="admin-shell-v2">
      <aside className="admin-sidebar">
        <div className="admin-brand"><img src="/images/logo.png" alt="DhobiXpert" className="admin-brand-logo"/></div>
        <nav className="admin-sidenav" aria-label="Admin sections">
          {ADMIN_SECTIONS.map((s) => s.built
            ? <a key={s.id} href={s.href} aria-current={current === s.id ? "page" : undefined}><AdminIcon id={s.icon}/><span>{s.label}</span></a>
            : <span key={s.id} title="Coming in a later stage"><AdminIcon id={s.icon}/><span>{s.label}</span></span>)}
        </nav>
        <div className="admin-sidenav-foot">
          <a href="/" target="_blank" rel="noreferrer" className="admin-sidenav-site">View customer website</a>
          <a href="mailto:dhobixpert@gmail.com" className="admin-sidenav-site">dhobixpert@gmail.com</a>
          <div className="admin-sidenav-profile">
            <span className="admin-avatar">{initial}</span>
            <span className="admin-sidenav-who" title={email}>{displayName}</span>
            <LogoutButton/>
          </div>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-title-wrap"><p className="admin-topbar-title">{title}</p><span className="admin-topbar-date">{today}</span></div>
          <form className="admin-search-form" action="/admin/orders" method="get" role="search">
            <AdminIcon id="search" className="admin-search-icon"/>
            <input className="admin-search" type="search" name="q" placeholder="Search order ID or customer" aria-label="Search orders"/>
          </form>
          <div className="admin-topbar-actions">
            <a className="admin-btn admin-btn-orange" href="/book" target="_blank" rel="noreferrer"><AdminIcon id="plus" className="admin-btn-icon"/>New order</a>
          </div>
        </header>
        <main className="admin-body">{children}</main>
      </div>
    </div>
  );
}
