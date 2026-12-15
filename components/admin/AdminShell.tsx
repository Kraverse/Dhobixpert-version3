import type { ReactNode } from "react";
import { LogoutButton } from "@/components/auth/LogoutButton";
import "./admin.css";

/** Sections of the admin dashboard. Built ones link; the rest are listed for later stages. */
export const ADMIN_SECTIONS = [
  { id: "home", label: "Overview", href: "/admin", built: true },
  { id: "orders", label: "Orders", href: "/admin/orders", built: true },
  { id: "pickups", label: "Pickups", href: "/admin/pickups", built: false },
  { id: "processing", label: "Processing", href: "/admin/processing", built: false },
  { id: "customers", label: "Customers", href: "/admin/customers", built: false },
  { id: "services", label: "Services", href: "/admin/services", built: false },
  { id: "analytics", label: "Analytics", href: "/admin/analytics", built: false },
  { id: "payments", label: "Payments", href: "/admin/payments", built: false },
  { id: "support", label: "Support", href: "/admin/support", built: false },
  { id: "settings", label: "Settings", href: "/admin/settings", built: false },
] as const;

export function AdminShell({ email, current, children }: { email: string; current: string; children: ReactNode }) {
  return (
    <div className="admin-shell">
      <header className="admin-top">
        <strong>DhobiXpert Admin</strong>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <span className="who">{email}</span>
          <LogoutButton />
        </div>
      </header>
      <nav className="admin-nav" aria-label="Admin sections">
        {ADMIN_SECTIONS.map((s) =>
          s.built ? (
            <a key={s.id} href={s.href} aria-current={current === s.id ? "page" : undefined}>{s.label}</a>
          ) : (
            <span key={s.id} title="Coming in a later stage">{s.label}</span>
          ),
        )}
      </nav>
      <main className="admin-body">{children}</main>
    </div>
  );
}
