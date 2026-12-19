import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";
import { ContactBar } from "@/components/site/ContactBar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { PrototypeNote } from "@/components/site/PrototypeNote";

export const metadata: Metadata = { title: "Log in", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <div className="app">
      <ContactBar />
      <Header />
      <main className="flow">
        <div className="wrap narrow">
          <h1>Log in</h1>
          <p className="lead">Log in with your Google account to see your bookings.</p>
          <LoginForm />
        </div>
      </main>
      <Footer />
      <PrototypeNote />
    </div>
  );
}
