import { Assistant } from "@/components/assistant/Assistant";
import { Faq } from "@/components/home/Faq";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { Services } from "@/components/home/Services";
import { WhyUs } from "@/components/home/WhyUs";
import { ContactBar } from "@/components/site/ContactBar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { MobileBar } from "@/components/site/MobileBar";
import { PrototypeNote } from "@/components/site/PrototypeNote";

export default function HomePage() {
  return (
    <div className="app page-home">
      <ContactBar />
      <Header />
      <main>
        <Hero />
        <Services />
        <HowItWorks />
        <WhyUs />
        <Faq />
      </main>
      <Footer />
      <PrototypeNote />
      <MobileBar />
      <Assistant />
    </div>
  );
}
