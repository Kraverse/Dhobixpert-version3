import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/session";
import { listRecentOrders } from "@/lib/admin-orders";
import { AdminShell } from "@/components/admin/AdminShell";
import { StatusControl } from "@/components/admin/StatusControl";
import { nextStatus, type AdminOrder } from "@/lib/admin-orders-core";

export const metadata: Metadata = { title: "Processing · Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ProcessingPage() {
  const user = await requireAdminPage();
  const result = await listRecentOrders();

  return (
    <AdminShell email={user.email} current="processing">
      <h1>Processing</h1>
      <p className="admin-small">Orders already collected and currently being handled. Move each order through the real workflow as work progresses.</p>
      {result.kind !== "ok" ? (
        <div className="admin-notice" role="status" style={{ marginTop: 16 }}>
          {result.kind === "not-connected"
            ? "The booking database is not connected on this site yet. Add FIREBASE_SERVICE_ACCOUNT_JSON to the environment."
            : "Processing orders could not be loaded right now. Try again in a moment."}
        </div>
      ) : (
        <ProcessingQueues orders={result.orders} isOwner={user.isOwner} />
      )}
    </AdminShell>
  );
}

function ProcessingQueues({ orders, isOwner }: { orders: AdminOrder[]; isOwner: boolean }) {
  const picked = orders.filter((order) => order.status === "picked");
  const cleaning = orders.filter((order) => order.status === "cleaning");

  return (
    <>
      <div className="admin-cards" style={{ marginTop: 16 }}>
        <div className="admin-card accent"><div className="label">Collected, awaiting processing</div><div className="value">{picked.length}</div></div>
        <div className="admin-card"><div className="label">Currently being cleaned</div><div className="value">{cleaning.length}</div></div>
      </div>
      <StageQueue title="Collected" description="Laundry collected from the customer and waiting to enter cleaning." orders={picked} isOwner={isOwner} empty="No collected orders are waiting." />
      <StageQueue title="Being cleaned" description="Orders currently in washing, drying, ironing or finishing." orders={cleaning} isOwner={isOwner} empty="No orders are currently being cleaned." />
      <p className="admin-small admin-section">Counts cover the latest {orders.length} bookings loaded by the dashboard.</p>
    </>
  );
}

function StageQueue({ title, description, orders, isOwner, empty }: { title: string; description: string; orders: AdminOrder[]; isOwner: boolean; empty: string }) {
  return (
    <section className="admin-section">
      <h2>{title} ({orders.length})</h2>
      <p className="admin-small">{description}</p>
      {orders.length === 0 ? (
        <div className="admin-notice" role="status">{empty}</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Current stage</th><th>Next action</th></tr></thead>
            <tbody>
              {orders.map((order) => {
                const next = nextStatus(order.status);
                return (
                  <tr key={order.reference}>
                    <td><strong>{order.reference}</strong><br /><span className="admin-small">{order.pickupDate} · {order.pickupWindow}</span></td>
                    <td>{order.customer.name || "—"}<br /><a href={`tel:+91${order.customer.phone}`}>{order.customer.phone}</a></td>
                    <td>{order.lines.map((line, index) => <div key={index}>{line.name} × {line.qty} {line.unit}</div>)}</td>
                    <td><span className="badge orange">{order.statusLabel}</span></td>
                    <td>{next ? <StatusControl reference={order.reference} from={order.status} to={next} isOwner={isOwner} /> : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
