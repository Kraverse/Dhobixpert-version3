import type { Metadata } from "next";
import { redirect } from "next/navigation";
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

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await currentPageUser();
  if (!user) redirect("/login");
  const { welcome } = await searchParams;
  const loaded = await loadProfile(user.uid);
  const name = loaded?.name || user.name;
  const first = firstName(name);
  const complete = loaded ? isProfileComplete(loaded.profile) : false;

  return (
    <div className="app">
      <ContactBar />
      <Header />
      <main className="flow">
        <div className="wrap narrow">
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
          {loaded === null ? (
            <div className="auth-info" role="status">
              <p>Your profile cannot be shown right now. You can still book a pickup.</p>
            </div>
          ) : (
            <ProfileForm
              initial={{ name: loaded.profile.name || name || "", phone: loaded.profile.phone, address: loaded.profile.address, pin: loaded.profile.pin }}
            />
          )}
        </div>
      </main>
      <Footer />
      <PrototypeNote />
    </div>
  );
}
