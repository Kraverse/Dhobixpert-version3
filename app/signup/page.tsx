import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/SignupForm";
import { ContactBar } from "@/components/site/ContactBar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { PrototypeNote } from "@/components/site/PrototypeNote";

export const metadata: Metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    <div className="app">
      <ContactBar />
      <Header />
      <main className="flow">
        <div className="wrap narrow auth-page">
          <h1>Create your account</h1>
          <p className="lead">Sign up with Google. After you sign up, we will ask for your mobile number and pickup address once.</p>
          <SignupForm />
        </div>
      </main>
      <Footer />
      <PrototypeNote />
    </div>
  );
}
