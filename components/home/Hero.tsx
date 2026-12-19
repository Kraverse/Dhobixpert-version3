import { Icon } from "@/components/site/Icon";
import { formatRupees } from "@/lib/pricing";
import { SERVICES } from "@/lib/services";
import { FREE_DELIVERY_TERMS, SITE } from "@/lib/site";
import { Orbit } from "./Orbit";
import { StartPickup } from "./StartPickup";

const PERKS = ["Free pickup and delivery*", "No minimum order", "Cash, UPI or online"];

const rateOf = (id: string) => formatRupees(SERVICES.find((s) => s.id === id)!.rate);

export function Hero() {
  return (
    <section className="hero">
      <div className="wrap hero-grid">
        <div className="hero-text">
          <h1>Laundry picked up from your door in {SITE.areaName}</h1>
          <p className="lead">
            Wash and fold from {rateOf("wash-fold")} per kg. Dry cleaning from {rateOf("dry-clean")} per
            piece. We collect, clean and deliver.
          </p>
        </div>
        <div className="hero-art">
          <Orbit />
        </div>
        <ul className="perks">
          {PERKS.map((perk) => (
            <li key={perk}>
              <Icon name="check" size={18} />
              {perk}
            </li>
          ))}
          <li className="perks-terms">{FREE_DELIVERY_TERMS}</li>
        </ul>
        <StartPickup />
      </div>
    </section>
  );
}
