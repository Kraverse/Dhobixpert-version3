"use client";

import Link from "next/link";
import { Icon } from "@/components/site/Icon";
import { useCart } from "@/lib/cart";
import { formatRupees } from "@/lib/pricing";
import { QUICK_PICK_IDS, SERVICES, startingQuantity } from "@/lib/services";
import { NEW_TAB, SITE, whatsappLink } from "@/lib/site";

const QUICK_PICKS = SERVICES.filter((s) => QUICK_PICK_IDS.includes(s.id));

/** The booking box in the hero: tick services, then continue to booking. */
export function StartPickup() {
  const { cart, setQty, quote } = useCart();
  return (
    <div className="start">
      <p className="area-note">
        <Icon name="pin" size={18} />
        <span>
          We pick up in {SITE.areaName}, PIN {SITE.pinCodes.join(", ")}. Not sure?
        </span>
        <a href={whatsappLink("Hi DhobiXpert, do you pick up from my area?")} {...NEW_TAB}>
          Ask on WhatsApp
        </a>
      </p>
      <h2>Start your pickup</h2>
      <div className="chips" role="group" aria-label="What do you need cleaned?">
        {QUICK_PICKS.map((service) => (
          <label key={service.id} className="chip">
            <input
              type="checkbox"
              checked={!!cart[service.id]}
              onChange={(e) => setQty(service.id, e.target.checked ? startingQuantity(service.unit) : 0)}
            />
            <strong>{service.name}</strong>
            <span>
              {formatRupees(service.rate)} per {service.unit}
            </span>
          </label>
        ))}
      </div>
      <Link className="btn btn-orange block" href="/book">
        {quote.lines.length ? "Choose pickup time" : "Book pickup"}
      </Link>
      <p className="small muted">No account needed. Pickup {SITE.pickupWindow}.</p>
    </div>
  );
}
