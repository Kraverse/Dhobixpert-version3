import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/session";
import { LogoutButton } from "@/components/auth/LogoutButton";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminHome() {
  const user = await requireAdminPage();
  return (
    <div className="app">
      <main className="flow">
        <div className="wrap narrow">
          <h1>Admin</h1>
          <p className="lead">Signed in as {user.email}. The admin dashboard is not built yet.</p>
          <LogoutButton />
        </div>
      </main>
    </div>
  );
}
