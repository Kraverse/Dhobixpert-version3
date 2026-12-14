import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";
import { Header } from "@/components/site/Header";
import { PrototypeNote } from "@/components/site/PrototypeNote";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="app">
      <Header />
      <ComingSoon
        title="Log in"
        text="Customer accounts are coming in a later phase. You will not need an account to book a pickup."
        message="Hi DhobiXpert, I have a question about my account."
      />
      <PrototypeNote />
    </div>
  );
}
