import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/session";
import { listRecentOrders } from "@/lib/admin-orders";
import { groupForPickups, nextStatus, type AdminOrder } from "@/lib/admin-orders-core";
import { AdminShell } from "@/components/admin/AdminShell";
import { StatusControl } from "@/components/admin/StatusControl";

export const metadata: Metadata = { title: "Pickups · Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PickupsPage() {
  const user = await requireAdminPage();
  const result = await listRecentOrders();

  return (
    <AdminShell email={user.email} current="pickups">
      <h1>Pickups and delivery</h1>
      <p className="admin-small">Work queues from the latest 100 bookings. Buttons move an order to its next stage.</p>
      {result.kind !== "ok" ? (
        <div className="admin-notice" role="status" style={{ marginTop: 16 }}>
          {result.kind === "not-connected"
            ? "The booking database is not connected on this site yet. Add FIREBASE_SERVICE_ACCOUNT_JSON to the environment."
            : "Bookings could not be loaded right now. Try again in a moment."}
        </div>
      ) : (
        <Queues orders={result.orders} isOwner={user.isOwner} />
      )}
    </AdminShell>
  );
}

function Queues({ orders, isOwner }: { orders: AdminOrder[]; isOwner: boolean }) {
  const g = groupForPickups(orders);
  return (
    <>
      <Queue title={`To collect (${g.toCollect.length})`} empty="Nothing waiting for pickup." orders={g.toCollect} isOwner={isOwner} />
      <Queue title={`With us (${g.inProcess.length})`} empty="Nothing being cleaned right now." orders={g.inProcess} isOwner={isOwner} />
      <Queue title={`Ready to deliver (${g.toDeliver.length})`} empty="No orders ready to deliver." orders={g.toDeliver} isOwner={isOwner} />
      <p className="admin-small admin-section">Delivered in this list: {g.deliveredCount}.</p>
    </>
  );
}

function Queue({ title, empty, orders, isOwner }: { title: string; empty: string; orders: AdminOrder[]; isOwner: boolean }) {
  return (
    <section className="admin-section">
      <h2>{title}</h2>
      {orders.length === 0 ? (
        <div className="admin-notice" role="status">{empty}</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Pickup</th>
                <th>Customer</th>
                <th>Address</th>
                <th>Update</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const next = nextStatus(o.status);
                return (
                  <tr key={o.reference}>
                    <td><strong>{o.reference}</strong><br /><span className="badge orange">{o.statusLabel}</span></td>
                    <td>{o.pickupDate}<br /><span className="admin-small">{o.pickupWindow}</span></td>
                    <td>
                      {o.customer.name}<br />
                      <a href={`tel:+91${o.customer.phone}`}>{o.customer.phone}</a>
                    </td>
                    <td><span className="admin-small">{o.customer.address}, {o.customer.pin}</span></td>
                    <td>{next ? <StatusControl reference={o.reference} from={o.status} to={next} isOwner={isOwner} /> : "—"}</td>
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
