import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/session";
import { listRecentOrders } from "@/lib/admin-orders";
import { summarizeOrders } from "@/lib/admin-orders-core";
import { formatRupees } from "@/lib/pricing";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Today's date in Ambernath's time zone, as YYYY-MM-DD. */
const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export default async function AdminHome() {
  const user = await requireAdminPage();
  const result = await listRecentOrders();

  return (
    <AdminShell email={user.email} current="home">
      <h1>Overview</h1>
      {result.kind !== "ok" ? (
        <div className="admin-notice" role="status">
          {result.kind === "not-connected"
            ? "The booking database is not connected on this site yet. Add FIREBASE_SERVICE_ACCOUNT_JSON to the environment."
            : "Bookings could not be loaded right now. Try again in a moment."}
        </div>
      ) : (
        <Cards orders={result.orders} />
      )}
    </AdminShell>
  );
}

function Cards({ orders }: { orders: Parameters<typeof summarizeOrders>[0] }) {
  const s = summarizeOrders(orders, todayIst());
  return (
    <>
      <div className="admin-cards">
        <div className="admin-card accent"><div className="label">Bookings (latest 100)</div><div className="value">{s.count}</div></div>
        <div className="admin-card accent"><div className="label">Pickups today</div><div className="value">{s.pickupsToday}</div></div>
        <div className="admin-card"><div className="label">Booked, not picked up</div><div className="value">{s.byStatus.booked + s.byStatus.scheduled}</div></div>
        <div className="admin-card"><div className="label">Value of these bookings</div><div className="value">{formatRupees(s.revenue)}</div></div>
      </div>
      <p className="admin-small">Figures come from the live bookings database. Open Orders for details.</p>
    </>
  );
}
