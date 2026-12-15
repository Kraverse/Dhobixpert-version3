import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/auth/AdminLoginForm";

export const metadata: Metadata = { title: "Admin log in", robots: { index: false, follow: false } };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="app">
      <main className="flow">
        <div className="wrap narrow">
          <h1>Admin log in</h1>
          <p className="lead">Only the DhobiXpert admin account can open this area.</p>
          {error === "forbidden" && (
            <div className="field-error" role="alert">
              <p>This Google account is not allowed to use the admin area.</p>
            </div>
          )}
          <AdminLoginForm />
        </div>
      </main>
    </div>
  );
}
