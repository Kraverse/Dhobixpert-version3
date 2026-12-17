import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AccountSetupRetry } from "@/components/account/AccountSetupRetry";
import { ProfileForm } from "@/components/account/ProfileForm";
import { ContactBar } from "@/components/site/ContactBar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { PrototypeNote } from "@/components/site/PrototypeNote";
import { firstName, isProfileComplete } from "@/lib/customers";
import { loadProfile } from "@/lib/customers-server";
import { currentPageUser } from "@/lib/session";

export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Stream the page shell immediately; session and Firestore reads happen inside Suspense. */
export default async function AccountPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { welcome } = await searchParams;

  return (
    <div className="app">
      <ContactBar />
      <Header />
      <main className="flow">
        <div className="wrap narrow">
          <Suspense fallback={<div className="auth-info" role="status">Loading your account…</div>}>
            <AccountContent welcome={welcome} />
          </Suspense>
        </div>
      </main>
      <Footer />
      <PrototypeNote />
    </div>
  );
}

async function AccountContent({ welcome }: { welcome?: string }) {
  const user = await currentPageUser();
  if (!user) redirect("/login");

  const loaded = await loadProfile(user.uid);
  const ready = loaded.kind === "ok" ? loaded : null;
  const name = ready?.name || user.name;
  const first = firstName(name);
  const complete = ready ? isProfileComplete(ready.profile) : false;

  return (
    <>
      <div className="auth-info" role="status" style={{ marginBottom: 20 }}>
        <p>
          <strong>
            {welcome === "new" ? `Welcome${first ? `, ${first}` : ""}!` : `Welcome back${first ? `, ${first}` : ""}.`}
          </strong>{" "}
          {complete
            ? "Your saved details are filled in when you book."
            : "Add your mobile number and pickup address once, and we will fill them in for every booking."}
        </p>
      </div>
      <h1>My account</h1>
      <p className="lead">Logged in as {user.email}.</p>
      {ready ? (
        <ProfileForm
          initial={{ name: ready.profile.name || name || "", phone: ready.profile.phone, address: ready.profile.address, pin: ready.profile.pin }}
        />
      ) : (
        <AccountSetupRetry variant={loaded.kind === "unavailable" ? "unavailable" : "missing"} />
      )}
    </>
  );
}
