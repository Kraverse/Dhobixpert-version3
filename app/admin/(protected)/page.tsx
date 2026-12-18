import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/session";
import { listRecentOrders } from "@/lib/admin-orders";
import { listPaymentOrders, type PaymentOrder } from "@/lib/admin-payments";
import type { AdminOrder } from "@/lib/admin-orders-core";
import { collectedByDay, computeKpis, nextUp, recentOrderRows, todaysRoute, workshopStages } from "@/lib/admin-dashboard-core";
import { formatRupees } from "@/lib/pricing";
import { AdminShell, AdminIcon } from "@/components/admin/AdminShell";
import { AdminAssistant } from "@/components/admin/AdminAssistant";

export const metadata: Metadata = { title: "Dashboard · Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const dateShort = (iso: string | null) => iso
  ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso))
  : "—";

export default async function AdminHome() {
  const user = await requireAdminPage();
  const [ordersResult, paymentsResult] = await Promise.all([listRecentOrders(), listPaymentOrders()]);
  return (
    <AdminShell email={user.email} name={user.name} current="home">
      {ordersResult.kind !== "ok" ? (
        <div className="admin-notice" role="status">
          {ordersResult.kind === "not-connected"
            ? "The booking database is not connected on this site yet. Add FIREBASE_SERVICE_ACCOUNT_JSON to the environment."
            : "Bookings could not be loaded right now. Try again in a moment."}
        </div>
      ) : (
        <Overview orders={ordersResult.orders} payments={paymentsResult.kind === "ok" ? paymentsResult.orders : null} />
      )}
    </AdminShell>
  );
}

function Overview({ orders, payments }: { orders: AdminOrder[]; payments: PaymentOrder[] | null }) {
  const today = todayIst();
  const paymentsOk = payments !== null;
  const pay = payments ?? [];
  const k = computeKpis(orders, pay, today);
  const money = (amount: number) => paymentsOk ? formatRupees(amount) : "—";
  const next = nextUp(orders, today);
  const week = collectedByDay(pay, today);
  const route = todaysRoute(orders, today);
  const stages = workshopStages(orders, today);
  const recent = recentOrderRows(orders, 5);

  return (
    <div className="db">
      <section className="db-kpis" aria-label="Key figures">
        <KpiCard icon="card" label="Collected today" value={money(k.collectedToday)}
          sub={paymentsOk ? `${k.paymentsRecordedToday} payment${k.paymentsRecordedToday === 1 ? "" : "s"} recorded` : "Payment data unavailable"} />
        <KpiCard icon="tag" label="Payments due" value={money(k.paymentsDue)}
          sub={paymentsOk ? `${k.ordersWithBalance} order${k.ordersWithBalance === 1 ? "" : "s"} with a balance` : "Payment data unavailable"} />
        <KpiCard icon="layers" label="Open orders" value={String(k.openOrders)}
          sub={`${k.inWorkshop} in workshop · ${k.readyOrders} ready · ${k.toPickUp} to pick up`} />
        <KpiCard icon="truck" label="Pickups left today" value={String(k.pickupsLeftToday)}
          sub={`${k.readyOrders} ready to deliver`} />
      </section>

      <div className="db-ai"><AdminAssistant /></div>
      <p className="db-data-note">Operational figures use the latest 100 bookings. Older historical totals may be incomplete.</p>

      {next && (
        <div className="db-next" role="status">
          <AdminIcon id="truck" className="db-next-icon" />
          <p>
            {next.pickup ? <><strong>Next up:</strong> pickup from {next.pickup.customer.name || next.pickup.reference}
              {next.pickup.pickupWindow ? `, ${next.pickup.pickupWindow}` : ""}
              {next.pickup.pickupDate !== today ? ` (${next.pickup.pickupDate})` : ""}.</>
              : <>No upcoming pickups.</>}
            {next.awaitingConfirmation > 0 && <> <strong>{next.awaitingConfirmation}</strong> booking{next.awaitingConfirmation === 1 ? "" : "s"} awaiting confirmation.</>}
          </p>
          <a className="dash-link" href="/admin/pickups">Open today&apos;s route →</a>
        </div>
      )}

      <div className="db-mid">
        <section className="db-panel" aria-labelledby="db-revenue">
          <div className="db-panel-head"><div><h2 id="db-revenue">Revenue, last 7 days</h2>
            <p>{money(week.total)} collected · {paymentsOk ? "today still open" : "unavailable"}</p></div>
            <a className="dash-link" href="/admin/analytics">Full analytics →</a>
          </div>
          {paymentsOk ? (
            <div className="db-bars" role="img" aria-label={`Collected payments for the last seven days, total ${formatRupees(week.total)}`}>
              {week.days.map((d) => <div key={d.date} className={`db-bar${d.isToday ? " is-today" : ""}`}>
                <span className="db-bar-value">{formatRupees(d.amount)}</span>
                <div className="db-bar-track"><div className="db-bar-fill" style={{ height: `${week.max > 0 ? Math.max(0, (d.amount / week.max) * 100) : 0}%` }} /></div>
                <span className="db-bar-day">{d.isToday ? "Today" : d.label}</span>
              </div>)}
            </div>
          ) : <p className="admin-small">Payment data could not be loaded, so revenue is not shown.</p>}
        </section>

        <section className="db-panel" aria-labelledby="db-route">
          <div className="db-panel-head"><div><h2 id="db-route">Today&apos;s route</h2>
            <p>{route.length} pickup{route.length === 1 ? "" : "s"} today</p></div>
            <a className="dash-link" href="/admin/pickups">Pickups →</a>
          </div>
          {route.length === 0 ? <p className="admin-small">No pickups booked for today.</p> : (
            <ul className="db-route">{route.map((o) => <li key={o.reference}>
              <span className="db-route-time">{o.pickupWindow || "—"}</span>
              <span className="db-route-name">Pickup · {o.customer.name || o.reference}</span>
              <span className={`db-pill ${o.status === "unknown" ? "" : o.status}`.trim()}>{o.statusLabel}</span>
            </li>)}</ul>
          )}
        </section>
      </div>

      <section className="db-panel" style={{ marginTop: 12 }} aria-labelledby="db-pipeline">
        <div className="db-panel-head"><div><h2 id="db-pipeline">Workshop pipeline</h2><p>Orders at each stage</p></div></div>
        <div className="db-stages">{stages.map((s) => <div key={s.id} className={`db-stage${s.count > 0 ? " has-items" : ""}`}>
          <strong>{s.count}</strong><span>{s.label}</span>
        </div>)}</div>
      </section>

      <section className="db-panel" style={{ marginTop: 12 }} aria-labelledby="db-recent">
        <div className="db-panel-head"><div><h2 id="db-recent">Recent orders</h2></div><a className="dash-link" href="/admin/orders">All orders →</a></div>
        {recent.length === 0 ? <p className="admin-small">No bookings yet.</p> : (
          <div className="db-table-wrap"><table className="db-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Service</th><th className="num">Amount</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>{recent.map((r) => <tr key={r.reference}>
              <td><a className="db-ref" href={`/admin/orders?q=${encodeURIComponent(r.reference)}`}>{r.reference}</a></td>
              <td>{r.customer || "—"}</td><td>{r.service}{r.moreServices > 0 && <span className="db-muted"> +{r.moreServices} more</span>}</td>
              <td className="num">{money(r.total)}</td>
              <td><span className={`db-pill ${r.statusId === "unknown" ? "" : r.statusId}`.trim()}>{r.statusLabel}</span></td>
              <td>{dateShort(r.createdAt)}</td>
            </tr>)}</tbody>
          </table></div>
        )}
      </section>
    </div>
  );
}

function KpiCard({ icon, label, value, sub }: { icon: string; label: string; value: string; sub: string }) {
  return <div className="db-kpi"><div className="db-kpi-top"><span className="db-kpi-label">{label}</span>
    <span className="db-kpi-icon"><AdminIcon id={icon} className="" /></span></div>
    <div className="db-kpi-value">{value}</div><div className="db-kpi-sub" title={sub}>{sub}</div>
  </div>;
}
