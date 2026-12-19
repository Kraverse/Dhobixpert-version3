"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";
import { formatRupees } from "@/lib/pricing";
import { ON_REQUEST } from "@/lib/services";
import { NEW_TAB, whatsappLink } from "@/lib/site";
import { ServiceCard } from "./ServiceCard";

export function Services() {
  const { cart, setQty, quote, services } = useCart();
  const count = quote.lines.length;

  return (
    <section className="section" id="services">
      <div className="wrap">
        <div className="section-head">
          <h2>Services and prices</h2>
          <p className="muted">Rates are estimates. We check the weight or count at pickup.</p>
        </div>
        <ul className="svc-grid">
          {services.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              qty={cart[service.id] ?? 0}
              onChange={(value) => setQty(service.id, value)}
            />
          ))}
          {ON_REQUEST.map((item) => (
            <li className="svc svc-ask" key={item.id}>
              <div className="svc-body">
                <svg
                  viewBox="0 0 24 24"
                  width="40"
                  height="40"
                  fill="none"
                  stroke="#084387"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={item.glyph} />
                </svg>
                <h3>{item.name}</h3>
                <p className="svc-note">{item.note}</p>
                <div className="svc-action">
                  <a
                    className="btn btn-line block"
                    href={whatsappLink(`Hi DhobiXpert, what is your price for ${item.name}?`)}
                    {...NEW_TAB}
                  >
                    Ask for price
                  </a>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <p className="small muted">
          Introductory rates. For special garments,{" "}
          <a href={whatsappLink("Hi DhobiXpert, what is your price for a special garment?")} {...NEW_TAB}>
            ask us on WhatsApp
          </a>
          .
        </p>
        <p className="small muted">
          Learn more about{" "}
          <Link href="/laundry-service-ambernath">laundry service</Link>,{" "}
          <Link href="/dry-cleaning-ambernath">dry cleaning</Link>,{" "}
          <Link href="/ironing-service-ambernath">ironing</Link> and{" "}
          <Link href="/laundry-pickup-delivery-ambernath">pickup and delivery</Link> in Ambernath.
        </p>
        {count > 0 && (
          <div className="basket">
            <p>
              <strong>
                {count} {count === 1 ? "service" : "services"} added
              </strong>{" "}
              Estimated {formatRupees(quote.total)}
            </p>
            <Link className="btn btn-orange" href="/book">
              Choose pickup time
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
