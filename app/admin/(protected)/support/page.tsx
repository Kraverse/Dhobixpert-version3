import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/session";
import { AdminShell } from "@/components/admin/AdminShell";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Support · Admin", robots: { index: false, follow: false } };

export default async function SupportPage() {
  const user = await requireAdminPage();
  const whatsapp = `${SITE.whatsapp}?text=${encodeURIComponent("Hi DhobiXpert, I need help with an order. Reference: ")}`;

  return (
    <AdminShell email={user.email} current="support">
      <h1>Support</h1>
      <p className="admin-small">Contact channels for customer questions and order issues.</p>

      <div className="admin-cards" style={{ marginTop: 16 }}>
        <section className="admin-card">
          <div className="label">Call support</div>
          <div className="value" style={{ fontSize: 20 }}>{SITE.phoneDisplay}</div>
          <p className="admin-small">Speak to the DhobiXpert team.</p>
          <a className="admin-btn" href={SITE.phoneHref}>Call now</a>
        </section>
        <section className="admin-card">
          <div className="label">WhatsApp</div>
          <div className="value" style={{ fontSize: 20 }}>Chat with us</div>
          <p className="admin-small">Share the booking reference and describe the issue.</p>
          <a className="admin-btn admin-btn-orange" href={whatsapp} target="_blank" rel="noreferrer">Open WhatsApp</a>
        </section>
        <section className="admin-card">
          <div className="label">Email support</div>
          <div className="value" style={{ fontSize: 18 }}>{SITE.email}</div>
          <p className="admin-small">Send order details or a general question.</p>
          <a className="admin-btn" href={`mailto:${SITE.email}?subject=${encodeURIComponent("DhobiXpert support request")}`}>Write email</a>
        </section>
      </div>

      <section className="dash-panel admin-section" style={{ marginTop: 18 }}>
        <h2>Handling an order issue</h2>
        <ol>
          <li>Ask the customer for their booking reference and registered phone number.</li>
          <li>Find the booking in <a href="/admin/orders">Orders</a> and verify its current status.</li>
          <li>Check payment entries in <a href="/admin/payments">Payments</a> if the question is about a balance.</li>
          <li>Use the existing order and payment records when responding. Do not promise a change until it has been confirmed.</li>
        </ol>
      </section>

      <div className="admin-notice" role="note" style={{ marginTop: 16 }}>
        This page provides the business&apos;s current contact channels. Customer support messages are not stored as tickets in the website yet, so there is no ticket inbox or ticket history to display here.
      </div>
    </AdminShell>
  );
}
