import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPage } from "@/lib/session";
import { listCustomers } from "@/lib/admin-customers";
import { firstParam, isValidCursor, matchesCustomerQuery, type AdminCustomer } from "@/lib/admin-customers-core";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = { title: "Customers · Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const dateOnly = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(iso)) : "—";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; after?: string | string[] }>;
}) {
  const user = await requireAdminPage();
  const params = await searchParams;
  const q = firstParam(params.q);
  const after = firstParam(params.after);
  const cursor = isValidCursor(after) ? after : undefined;
  const result = await listCustomers({ after: cursor });

  return (
    <AdminShell email={user.email} current="customers">
      <h1>Customers</h1>
      <p className="admin-small">Saved customer profiles, 50 per page. Customers edit their own details; this list is read-only.</p>
      {result.kind !== "ok" ? (
        <div className="admin-notice" role="status" style={{ marginTop: 16 }}>
          {result.kind === "not-connected"
            ? "The database is not connected on this site yet. Add FIREBASE_SERVICE_ACCOUNT_JSON to the environment."
            : "Customers could not be loaded right now. Try again in a moment."}
        </div>
      ) : (
        <CustomerPage customers={result.customers} total={result.total} nextCursor={result.nextCursor} cursor={cursor} query={q} />
      )}
    </AdminShell>
  );
}

function CustomerPage({
  customers,
  total,
  nextCursor,
  cursor,
  query,
}: {
  customers: AdminCustomer[];
  total: number;
  nextCursor: string | null;
  cursor: string | undefined;
  query: string;
}) {
  const shown = customers.filter((c) => matchesCustomerQuery(c, query));
  return (
    <>
      <form method="get" className="admin-filters" role="search">
        <input name="q" defaultValue={query} placeholder="Filter this page: name, email, phone or PIN" aria-label="Filter customers on this page" />
        <button type="submit" className="admin-btn">Filter</button>
      </form>
      <p className="admin-small">
        {total} profiles in total. Showing {customers.length} on this page
        {query.trim() ? `, ${shown.length} matching “${query.trim()}”` : ""}.
        {query.trim() ? " Search covers only the profiles on this page." : ""}
      </p>
      {shown.length === 0 ? (
        <div className="admin-notice" role="status" style={{ marginTop: 16 }}>No customers match on this page.</div>
      ) : (
        <div className="admin-table-wrap" style={{ marginTop: 12 }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Address</th>
                <th>Joined</th>
                <th>Last login</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((c) => (
                <tr key={c.id}>
                  <td data-label="Name">{c.name || "—"}{c.linked && <><br /><span className="badge muted">Linked from old profile</span></>}</td>
                  <td data-label="Email">{c.email}</td>
                  <td data-label="Phone">{c.phone ? <a href={`tel:+91${c.phone}`}>{c.phone}</a> : "—"}</td>
                  <td data-label="Address"><span className="admin-small">{c.address || "—"}{c.pin ? `, ${c.pin}` : ""}</span></td>
                  <td data-label="Joined">{dateOnly(c.createdAt)}</td>
                  <td data-label="Last login">{dateOnly(c.lastLoginAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <nav className="admin-filters" aria-label="Customer pages" style={{ marginTop: 16 }}>
        {cursor && <Link href="/admin/customers">First page</Link>}
        {nextCursor && <Link href={`/admin/customers?after=${encodeURIComponent(nextCursor)}`}>Next page</Link>}
      </nav>
    </>
  );
}
