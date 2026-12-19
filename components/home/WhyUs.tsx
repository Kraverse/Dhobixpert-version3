import { Icon } from "@/components/site/Icon";
import { FREE_DELIVERY_TERMS, SITE } from "@/lib/site";

const REASONS = [
  ["We handle it ourselves", "A family-run service. Our own people look after pickup, cleaning and delivery."],
  [
    "Prices before you book",
    "See each rate and your estimated total up front. Any change is agreed with you by phone.",
  ],
  ["Free pickup and delivery*", `Free within 5 km of our shop, with no minimum order. ${FREE_DELIVERY_TERMS}`],
  ["Easy to reach", "Call or WhatsApp us about your order. You'll be talking to the people handling it."],
];

export function WhyUs() {
  return (
    <section className="section" id="why">
      <div className="wrap split">
        <h2>Why choose DhobiXpert</h2>
        <dl className="reasons">
          {REASONS.map(([title, text]) => (
            <div key={title}>
              <dt>
                <Icon name="check" />
                {title}
              </dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
