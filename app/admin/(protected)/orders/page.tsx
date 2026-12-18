import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/session";
import { listRecentOrders, searchOrders } from "@/lib/admin-orders";
import { firstParam } from "@/lib/admin-customers-core";
import { MAX_ORDER_QUERY_LENGTH } from "@/lib/admin-orders-core";
import { formatRupees } from "@/lib/pricing";
import { AdminShell } from "@/components/admin/AdminShell";
import { StatusControl } from "@/components/admin/StatusControl";
import { nextStatus } from "@/lib/admin-orders-core";
import { BulkDailyStatus } from "@/components/admin/BulkDailyStatus";

export const metadata: Metadata = { title: "Orders · Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const dateTime = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso)) : "—";

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const user = await requireAdminPage();
  const q = firstParam((await searchParams).q).slice(0, MAX_ORDER_QUERY_LENGTH);
  const searching = q.trim() !== "";
  const result = searching ? await searchOrders(q) : await listRecentOrders();
  const truncated: boolean = searching && "truncated" in result && result.truncated === true;

  return (
    <AdminShell email={user.email} current="orders">
      <h1>Orders</h1>
      <p className="admin-small">Latest 100 bookings, newest first. Move an order to its next stage with the button in the last column.</p>
      <BulkDailyStatus initialDate={new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())} />
      <form method="get" className="admin-filters" role="search" style={{ marginTop: 12 }}>
        <input
          name="q"
          defaultValue={q}
          maxLength={MAX_ORDER_QUERY_LENGTH}
          placeholder="Search by reference, customer name or phone"
          aria-label="Search orders by reference, customer name or phone"
        />
        <button type="submit">Search</button>
        {searching && <a href="/admin/orders" className="admin-small" style={{ marginLeft: 8 }}>Clear</a>}
      </form>
      {searching && result.kind === "ok" && (
        <p className="admin-small" style={{ marginTop: 8 }}>
          {result.orders.length} result{result.orders.length === 1 ? "" : "s"} for &ldquo;{q.trim()}&rdquo;.
          {truncated && " Only the newest 500 bookings were searched by name or partial phone, so older matches may be missing. Search by full reference or full 10-digit phone to find any booking."}
        </p>
      )}
      {result.kind !== "ok" ? (
        <div className="admin-notice" role="status" style={{ marginTop: 16 }}>
          {result.kind === "not-connected"
            ? "The booking database is not connected on this site yet. Add FIREBASE_SERVICE_ACCOUNT_JSON to the environment."
            : "Bookings could not be loaded right now. Try again in a moment."}
        </div>
      ) : result.orders.length === 0 ? (
        <div className="admin-notice" role="status" style={{ marginTop: 16 }}>{searching ? "No orders match this search." : "No bookings yet."}</div>
      ) : (
        <div className="admin-table-wrap" style={{ marginTop: 16 }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Booked</th>
                <th>Pickup</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Status</th>
                <th className="num">Total</th>
                <th>Update</th>
              </tr>
            </thead>
            <tbody>
              {result.orders.map((o) => (
                <tr key={o.reference}>
                  <td><strong>{o.reference}</strong></td>
                  <td>{dateTime(o.createdAt)}</td>
                  <td>{o.pickupDate}<br /><span className="admin-small">{o.pickupWindow}</span></td>
                  <td>
                    {o.customer.name}<br />
                    <a href={`tel:+91${o.customer.phone}`}>{o.customer.phone}</a><br />
                    <span className="admin-small">{o.customer.address}</span>
                    {o.customer.note && <><br /><span className="admin-small">Note: {o.customer.note}</span></>}
                  </td>
                  <td>
                    {o.lines.map((l, i) => (
                      <div key={i}>{l.name} × {l.qty} {l.unit}</div>
                    ))}
                  </td>
                  <td><span className={o.status === "unknown" ? "badge muted" : "badge orange"}>{o.statusLabel}</span></td>
                  <td className="num">{formatRupees(o.total)}</td>
                  <td>
                    {nextStatus(o.status) ? (
                      <StatusControl reference={o.reference} from={o.status} to={nextStatus(o.status)!} isOwner={user.isOwner} />
                    ) : (
                      <span className="admin-small">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
