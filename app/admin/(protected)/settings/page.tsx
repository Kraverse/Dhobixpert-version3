import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/session";
import { AdminShell } from "@/components/admin/AdminShell";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Settings · Admin", robots: { index: false, follow: false } };

function Setting({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="admin-card">
      <div className="label">{label}</div>
      <div className="value" style={{ fontSize: 19, overflowWrap: "anywhere" }}>{value}</div>
      {detail ? <p className="admin-small">{detail}</p> : null}
    </div>
  );
}

export default async function SettingsPage() {
  const user = await requireAdminPage();

  return (
    <AdminShell email={user.email} current="settings">
      <h1>Settings</h1>
      <p className="admin-small">Current business and website configuration. Values below reflect the configuration currently used by the customer website.</p>

      <h2 className="admin-section">Business details</h2>
      <div className="admin-cards">
        <Setting label="Business name" value={SITE.name} />
        <Setting label="Support phone" value={SITE.phoneDisplay} />
        <Setting label="Support email" value={SITE.email} />
        <Setting label="Service area" value={`${SITE.areaName}, ${SITE.state}`} />
        <Setting label="PIN codes served" value={SITE.pinCodes.join(", ")} />
        <Setting label="Delivery fee" value={`₹${SITE.deliveryFee}`} />
        <Setting label="Pickup window" value={SITE.pickupWindow} />
        <Setting label="Delivery window" value={SITE.deliveryWindow} />
      </div>

      <h2 className="admin-section">Website and operations</h2>
      <div className="admin-cards">
        <Setting label="Admin account" value={user.email} detail={user.isOwner ? "Owner access" : "Admin access"} />
        <Setting label="Payment gateway" value="Not connected" detail="No automatic Razorpay payment verification is configured." />
        <Setting label="Service prices" value="Managed separately" detail="Edit active services and rates in Services & Pricing." />
        <Setting label="Customer support inbox" value="Not configured" detail="Support requests are handled through phone, WhatsApp and email; no ticket inbox is stored on the website." />
      </div>

      <section className="dash-panel admin-section">
        <h2>Configuration editing</h2>
        <p className="admin-small">Business contact details, service area, delivery fee and pickup/delivery windows are currently defined in the website configuration file. They are displayed here for reference and are not editable from this page yet. No changes have been made to live settings.</p>
        <a className="admin-btn admin-btn-orange" href="/admin/services">Manage service pricing</a>
      </section>
    </AdminShell>
  );
}
