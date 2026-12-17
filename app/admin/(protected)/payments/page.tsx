import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/session";
import { listPaymentOrders, type PaymentOrder } from "@/lib/admin-payments";
import { formatRupees } from "@/lib/pricing";
import { AdminShell } from "@/components/admin/AdminShell";
import { RecordPayment } from "@/components/admin/RecordPayment";

export const metadata: Metadata = { title: "Payments · Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const dateTime = (iso: string | null) => iso
  ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso))
  : "—";

export default async function PaymentsPage() {
  const user = await requireAdminPage();
  const result = await listPaymentOrders();

  return (
    <AdminShell email={user.email} current="payments">
      <h1>Payments</h1>
      <p className="admin-small">Record cash, UPI or online payments received. Each entry is saved in the order&apos;s payment history; gateway payments are not automatically verified here.</p>
      {result.kind !== "ok" ? (
        <div className="admin-notice" role="status" style={{ marginTop: 16 }}>
          {result.kind === "not-connected"
            ? "The booking database is not connected. Payment records are unavailable until Firebase Admin is configured."
            : "Payments could not be loaded. Try again in a moment."}
        </div>
      ) : <PaymentOverview orders={result.orders} />}
    </AdminShell>
  );
}

function PaymentOverview({ orders }: { orders: PaymentOrder[] }) {
  const total = orders.reduce((sum, order) => sum + order.total, 0);
  const paid = orders.reduce((sum, order) => sum + order.paid, 0);
  const due = orders.reduce((sum, order) => sum + order.due, 0);
  const unpaidCount = orders.filter((order) => order.status !== "paid").length;

  return (
    <>
      <div className="admin-cards" style={{ marginTop: 16 }}>
        <div className="admin-card"><div className="label">Booked value · latest {orders.length}</div><div className="value">{formatRupees(total)}</div></div>
        <div className="admin-card accent"><div className="label">Recorded collections</div><div className="value">{formatRupees(paid)}</div></div>
        <div className="admin-card"><div className="label">Outstanding due</div><div className="value">{formatRupees(due)}</div></div>
        <div className="admin-card"><div className="label">Orders with balance</div><div className="value">{unpaidCount}</div></div>
      </div>
      <p className="admin-small">Figures cover the latest {orders.length} bookings only. An order with no payment entries is shown as unpaid; existing historical payments are not assumed.</p>
      {orders.length === 0 ? <div className="admin-notice">No bookings found.</div> : orders.map((order) => <PaymentOrderCard key={order.reference} order={order} />)}
    </>
  );
}

function PaymentOrderCard({ order }: { order: PaymentOrder }) {
  return (
    <section className="dash-panel admin-section" style={{ marginTop: 14 }}>
      <div className="payment-order-heading">
        <div><strong>{order.reference}</strong><div className="admin-small">{order.customerName || "Customer"} · {order.phone || "No phone"}</div></div>
        <span className={order.status === "paid" ? "badge" : "badge orange"}>{order.status}</span>
      </div>
      <div className="payment-totals">
        <span>Total <strong>{formatRupees(order.total)}</strong></span>
        <span>Paid <strong>{formatRupees(order.paid)}</strong></span>
        <span>Due <strong>{formatRupees(order.due)}</strong></span>
      </div>
      {order.payments.length > 0 && (
        <div className="admin-table-wrap" style={{ marginTop: 10 }}>
          <table className="admin-table">
            <thead><tr><th>Date</th><th>Method</th><th>Amount</th><th>Note</th><th>Recorded by</th></tr></thead>
            <tbody>{order.payments.map((payment) => <tr key={payment.id}>
              <td>{dateTime(payment.createdAt)}</td><td>{payment.method.toUpperCase()}</td>
              <td>{formatRupees(payment.amount)}</td><td>{payment.note || "—"}</td><td>{payment.recordedBy}</td>
            </tr>)}</tbody>
          </table>
        </div>
      )}
      {order.overrides.length > 0 && (
        <div className="admin-section">
          <h3>Owner delivery overrides</h3>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Approved</th><th>Outstanding at approval</th><th>Reason</th><th>Approved by</th></tr></thead>
              <tbody>{order.overrides.map((override) => <tr key={override.id}>
                <td>{dateTime(override.createdAt)}</td>
                <td>{formatRupees(override.amountDueAtApproval)}</td>
                <td>{override.reason}</td>
                <td>{override.approvedBy}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </div>
      )}
      <div className="admin-section"><RecordPayment reference={order.reference} due={order.due} /></div>
    </section>
  );
}
