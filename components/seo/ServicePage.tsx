import Link from "next/link";
import { ContactBar } from "@/components/site/ContactBar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { MobileBar } from "@/components/site/MobileBar";
import { formatRupees } from "@/lib/pricing";
import { SERVICES } from "@/lib/services";
import { SEO_PAGES, SEO_STEPS, type SeoPage } from "@/lib/seo-pages";
import { NEW_TAB, SITE, whatsappLink } from "@/lib/site";

/** Shared layout for the local service pages. The copy and FAQs come from lib/seo-pages.ts. */
export function ServicePage({ page }: { page: SeoPage }) {
  const rates = SERVICES.filter((service) => page.serviceIds.includes(service.id));
  const related = SEO_PAGES.filter((item) => page.related.includes(item.path));

  const actions = (
    <div className="seo-actions">
      <Link className="btn btn-orange" href="/book">
        Book pickup
      </Link>
      <a className="btn btn-line" href={whatsappLink(page.whatsappMessage)} {...NEW_TAB}>
        Ask on WhatsApp
      </a>
      <a className="btn btn-line" href={SITE.phoneHref}>
        Call {SITE.phoneDisplay}
      </a>
    </div>
  );

  return (
    <div className="app page-seo">
      <ContactBar />
      <Header />
      <main className="seo-page">
        <div className="wrap seo-wrap">
          <nav className="seo-crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link> <span aria-hidden="true">›</span> <span>{page.shortName}</span>
          </nav>
          <h1>{page.h1}</h1>
          {page.intro.map((text) => (
            <p className="lead" key={text}>
              {text}
            </p>
          ))}
          {actions}

          {rates.length > 0 && (
            <section className="seo-section" aria-labelledby="rates">
              <h2 id="rates">Estimated rates</h2>
              <ul className="seo-rates">
                {rates.map((service) => (
                  <li key={service.id}>
                    <strong>{service.name}</strong>
                    <span>
                      {formatRupees(service.rate)} per {service.unit}
                    </span>
                    <small>{service.examples}</small>
                  </li>
                ))}
              </ul>
              <p className="small muted">Rates are estimates. We check the weight or count at pickup.</p>
            </section>
          )}

          {page.sections.map((section) => (
            <section className="seo-section" key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs?.map((text) => (
                <p key={text}>{text}</p>
              ))}
              {section.bullets && (
                <ul className="seo-list">
                  {section.bullets.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <section className="seo-section" aria-labelledby="how">
            <h2 id="how">How it works</h2>
            <ol className="seo-steps">
              {SEO_STEPS.map(([title, text]) => (
                <li key={title}>
                  <strong>{title}.</strong> {text}
                </li>
              ))}
            </ol>
          </section>

          <section className="seo-section" aria-labelledby="questions">
            <h2 id="questions">Questions</h2>
            {page.faqs.map(([question, answer]) => (
              <details className="faq" key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </section>

          <section className="seo-section" aria-labelledby="related">
            <h2 id="related">Other services in Ambernath</h2>
            <ul className="seo-list">
              {related.map((item) => (
                <li key={item.path}>
                  <Link href={item.path}>{item.shortName} in Ambernath</Link>
                </li>
              ))}
            </ul>
          </section>

          {actions}
        </div>
      </main>
      <Footer />
      <MobileBar />
    </div>
  );
}
