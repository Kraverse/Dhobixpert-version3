import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/session";
import { getManagedServiceCatalog } from "@/lib/service-catalog";
import { AdminShell } from "@/components/admin/AdminShell";
import { ServicePricingEditor } from "@/components/admin/ServicePricingEditor";

export const metadata: Metadata = { title: "Services & Pricing · Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const user = await requireAdminPage();
  const result = await getManagedServiceCatalog();

  return (
    <AdminShell email={user.email} current="services">
      <h1>Services & Pricing</h1>
      <p className="admin-small">Manage the services, prices and availability shown on the customer website and booking form.</p>
      {result.kind !== "ok" ? (
        <div className="admin-notice" role="status" style={{ marginTop: 16 }}>
          {result.kind === "not-connected"
            ? "The booking database is not connected. Add FIREBASE_SERVICE_ACCOUNT_JSON to the environment before changing prices."
            : "Service pricing could not be loaded. Try again in a moment."}
        </div>
      ) : <ServicePricingEditor initialServices={result.services} />}
      <section className="admin-section">
        <h2>Price on request</h2>
        <p className="admin-small">Iron & Press is not part of the fixed-rate catalogue. Customers are asked to contact DhobiXpert for a quote.</p>
      </section>
    </AdminShell>
  );
}
