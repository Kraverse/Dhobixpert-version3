import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/session";
import { listOrdersSince } from "@/lib/admin-orders";
import {
  ANALYTICS_ROW_LIMIT,
  analyzeOrders,
  istDay,
  istDayStartIso,
  windowStartDay,
} from "@/lib/admin-orders-core";
import { formatRupees } from "@/lib/pricing";
import { TRACK_STEPS } from "@/lib/tracking";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = { title: "Analytics · Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const WINDOW_DAYS = 14;
const STAGE_LABEL = Object.fromEntries(TRACK_STEPS.map((s) => [s.id, s.label])) as Record<string, string>;

export default async function AnalyticsPage() {
  const user = await requireAdminPage();
  const today = istDay(new Date().toISOString());
  // Totals cover the trailing window from the start of its first IST day, not just the latest rows.
  const since = new Date(istDayStartIso(windowStartDay(today, WINDOW_DAYS)));
  const result = await listOrdersSince(since, ANALYTICS_ROW_LIMIT);

  return (
    <AdminShell email={user.email} current="analytics">
      <h1>Analytics</h1>
      <p className="admin-small">
        Last {WINDOW_DAYS} days, by booking date (Asia/Kolkata). Revenue is the booking total, including delivery.
      </p>
      {result.kind !== "ok" ? (
        <div className="admin-notice" role="status" style={{ marginTop: 16 }}>
          {result.kind === "not-connected"
            ? "The booking database is not connected on this site yet. Add FIREBASE_SERVICE_ACCOUNT_JSON to the environment."
            : "Analytics could not be loaded right now. Try again in a moment."}
        </div>
      ) : (
        <>
          {result.truncated && (
            <div className="admin-notice" role="status" style={{ marginTop: 16 }}>
              This window has more than {ANALYTICS_ROW_LIMIT.toLocaleString("en-IN")} bookings. Only the newest {ANALYTICS_ROW_LIMIT.toLocaleString("en-IN")} are counted, so these totals are incomplete.
            </div>
          )}
          <Report orders={result.orders} today={today} />
        </>
      )}
    </AdminShell>
  );
}

function Report({ orders, today }: { orders: Parameters<typeof analyzeOrders>[0]; today: string }) {
  const a = analyzeOrders(orders, today, WINDOW_DAYS);
  const maxDaily = Math.max(1, ...a.daily.map((d) => d.revenue));
  const maxService = Math.max(1, ...a.byService.map((s) => s.revenue));
  const maxStage = Math.max(1, ...a.byStage.map((s) => s.orders));

  return (
    <>
      <div className="admin-cards" style={{ marginTop: 16 }}>
        <div className="admin-card accent"><div className="label">Revenue, last {WINDOW_DAYS} days</div><div className="value">{formatRupees(a.revenue)}</div></div>
        <div className="admin-card accent"><div className="label">Orders, last {WINDOW_DAYS} days</div><div className="value">{a.orders}</div></div>
        <div className="admin-card"><div className="label">Average order</div><div className="value">{formatRupees(a.averageOrder)}</div></div>
      </div>

      <section className="admin-section">
        <h2>Revenue by day</h2>
        <div className="admin-bars">
          {a.daily.map((d) => (
            <div className="admin-bar-row" key={d.date}>
              <span>{d.date.slice(5)}</span>
              <div className="admin-bar-track"><div className="admin-bar-fill" style={{ width: `${(d.revenue / maxDaily) * 100}%` }} /></div>
              <span className="num">{formatRupees(d.revenue)} · {d.orders}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-section">
        <h2>Services</h2>
        {a.byService.length === 0 ? (
          <div className="admin-notice" role="status">No items in this window.</div>
        ) : (
          <div className="admin-bars">
            {a.byService.map((s) => (
              <div className="admin-bar-row" key={`${s.name}|${s.unit}`}>
                <span>{s.name}</span>
                <div className="admin-bar-track"><div className="admin-bar-fill" style={{ width: `${(s.revenue / maxService) * 100}%` }} /></div>
                <span className="num">{formatRupees(s.revenue)} · {s.qty} {s.unit}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="admin-section">
        <h2>Orders by stage (this window)</h2>
        <div className="admin-bars">
          {a.byStage.map((s) => (
            <div className="admin-bar-row" key={s.stage}>
              <span>{STAGE_LABEL[s.stage] ?? s.stage}</span>
              <div className="admin-bar-track"><div className="admin-bar-fill" style={{ width: `${(s.orders / maxStage) * 100}%` }} /></div>
              <span className="num">{s.orders}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
