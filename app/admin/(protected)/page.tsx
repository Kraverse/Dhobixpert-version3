import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/session";
import { listRecentOrders } from "@/lib/admin-orders";
import { summarizeOrders, groupForPickups, type AdminOrder } from "@/lib/admin-orders-core";
import { TRACK_STEPS } from "@/lib/tracking";
import { formatRupees } from "@/lib/pricing";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminAssistant } from "@/components/admin/AdminAssistant";

export const metadata: Metadata = { title: "Dashboard · Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Today's date in Ambernath's time zone, as YYYY-MM-DD. */
const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const dateTime = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso)) : "—";

export default async function AdminHome() {
  const user = await requireAdminPage();
  const result = await listRecentOrders();

  return (
    <AdminShell email={user.email} current="home">
      <h1>Dashboard</h1>
      <AdminAssistant />
      {result.kind !== "ok" ? (
        <div className="admin-notice" role="status">
          {result.kind === "not-connected"
            ? "The booking database is not connected on this site yet. Add FIREBASE_SERVICE_ACCOUNT_JSON to the environment."
            : "Bookings could not be loaded right now. Try again in a moment."}
        </div>
      ) : (
        <Overview orders={result.orders} />
      )}
    </AdminShell>
  );
}

function Overview({ orders }: { orders: AdminOrder[] }) {
  const today = todayIst();
  const s = summarizeOrders(orders, today);
  const groups = groupForPickups(orders);
  const todaysPickups = groups.toCollect.filter((o) => o.pickupDate === today);
  const recent = [...orders]
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
    .slice(0, 5);

  return (
    <>
      <div className="dash-grid">
        <div className="dash-card">
          <div className="label">Bookings (latest 100)</div>
          <div className="value">{s.count}</div>
          <div className="sub">{formatRupees(s.revenue)} total value</div>
        </div>
        <div className="dash-card">
          <div className="label">Pickups today</div>
          <div className="value">{s.pickupsToday}</div>
          <div className="sub">{todaysPickups.length} still to collect</div>
        </div>
        <div className="dash-card">
          <div className="label">Booked, not picked up</div>
          <div className="value">{s.byStatus.booked + s.byStatus.scheduled}</div>
          <div className="sub">Waiting for pickup</div>
        </div>
        <div className="dash-card">
          <div className="label">Ready for delivery</div>
          <div className="value">{s.byStatus.ready}</div>
          <div className="sub">{groups.deliveredCount} delivered so far</div>
        </div>
      </div>

      <div className="dash-row">
        <div className="dash-panel">
          <h2>Today&apos;s pickups ({today})</h2>
          {todaysPickups.length === 0 ? (
            <p className="admin-small">No pickups booked for today.</p>
          ) : (
            todaysPickups.map((o) => (
              <div className="dash-route-item" key={o.reference}>
                <span>
                  <strong>{o.customer.name || o.reference}</strong>
                  <br />
                  <span className="admin-small">{o.customer.address || "—"}</span>
                </span>
                <span className="dash-route-time">{o.pickupWindow || "—"}</span>
              </div>
            ))
          )}
          <p style={{ marginTop: 10 }}>
            <a className="dash-link" href="/admin/pickups">Open today&apos;s route →</a>
          </p>
        </div>
        <div className="dash-panel">
          <h2>Workshop pipeline</h2>
          <div className="dash-pipeline">
            {TRACK_STEPS.map((step) => (
              <div className="dash-pipeline-cell" key={step.id}>
                <div className="n">{s.byStatus[step.id] ?? 0}</div>
                <div className="l">{step.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="dash-panel">
        <h2 style={{ display: "flex", justifyContent: "space-between" }}>
          Recent orders
          <a className="dash-link" href="/admin/orders">All orders →</a>
        </h2>
        {recent.length === 0 ? (
          <p className="admin-small">No bookings yet.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Order</th><th>Customer</th><th>Booked</th><th>Status</th><th className="num">Amount</th></tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.reference}>
                    <td><strong>{o.reference}</strong></td>
                    <td>{o.customer.name || "—"}</td>
                    <td>{dateTime(o.createdAt)}</td>
                    <td><span className={o.status === "unknown" ? "badge muted" : "badge orange"}>{o.statusLabel}</span></td>
                    <td className="num">{formatRupees(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
