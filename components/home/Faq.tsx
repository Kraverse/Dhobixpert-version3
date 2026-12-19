import { NEW_TAB, SITE, whatsappLink } from "@/lib/site";

const QUESTIONS = [
  [
    "Where do you pick up?",
    `We serve ${SITE.areaName}, ${SITE.state}, PIN ${SITE.pinCodes.join(", ")}. If you're nearby, message us and we'll tell you.`,
  ],
  [
    "When can you collect and deliver?",
    `Pickup is ${SITE.pickupWindow} and delivery is ${SITE.deliveryWindow}. You choose the days while booking.`,
  ],
  [
    "What if my laundry weighs more or less than I entered?",
    "The total you see is an estimate. We check the actual weight or count at pickup. If the price changes, we contact you for approval before going ahead.",
  ],
  ["How can I pay?", "Pay by cash or UPI when we deliver, or choose online payment while booking."],
  [
    "How long will it take?",
    "It depends on the service. Choose your preferred delivery day and we'll confirm it, or call you if an item needs longer.",
  ],
  [
    "Can I change or cancel a pickup?",
    "Yes. Call or WhatsApp us with your order reference before we collect.",
  ],
  [
    "What services do you offer?",
    "Wash and fold, dry cleaning, stain removal, blazer and shoe cleaning, curtain and carpet cleaning, and ironing on request. The prices are listed above.",
  ],
  ["Is there a minimum order?", "No. There is no minimum order."],
  ["Is delivery free?", "Yes, within 5 km of our shop in Ambernath*. Additional charges may apply beyond 5 km. *T&C apply."],
  [
    "पिकअप कैसे बुक करें?",
    "वेबसाइट पर सेवाएं चुनें और पिकअप का दिन चुनें। इसके लिए अकाउंट की ज़रूरत नहीं है। सवाल हो तो WhatsApp पर पूछें।",
  ],
];

export function Faq() {
  return (
    <section className="section soft" id="faq">
      <div className="wrap split">
        <div>
          <h2>Questions</h2>
          <p className="muted">
            Something else?{" "}
            <a href={whatsappLink("Hi DhobiXpert, I have a question.")} {...NEW_TAB}>
              Message us on WhatsApp
            </a>
            .
          </p>
        </div>
        <div>
          {QUESTIONS.map(([question, answer]) => (
            <details className="faq" key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
