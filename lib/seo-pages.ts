export type SeoFaq = [question: string, answer: string];

export type SeoSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

export type SeoPage = {
  path: string;
  /** Short label used in the related-services list. */
  shortName: string;
  title: string;
  description: string;
  h1: string;
  intro: string[];
  whatsappMessage: string;
  /** Service ids from lib/services.ts. Their rates are shown and always match the catalogue. */
  serviceIds: string[];
  sections: SeoSection[];
  faqs: SeoFaq[];
  /** Paths of other service pages to link to. */
  related: string[];
};

/** How booking works, shown on each service page. Same order and wording as the homepage. */
export const SEO_STEPS: [string, string][] = [
  ["Book a pickup", "Choose your services and a pickup day. No account needed."],
  ["We collect and check", "We come to your door and check the weight or count."],
  ["We confirm the price", "If the total changes, we contact you for approval before going ahead."],
  ["We clean", "Washing, drying and ironing as your service needs. Follow the stage online."],
  ["We deliver", "Your clothes come back to your door."],
];

export const SEO_PAGES: SeoPage[] = [
  {
    path: "/laundry-service-ambernath",
    shortName: "Laundry service",
    title: "Laundry Service in Ambernath",
    description:
      "Wash and fold laundry service in Ambernath with pickup and delivery from your door. Estimated rates from ₹85 per kg. Book online or on WhatsApp.",
    h1: "Laundry service in Ambernath",
    intro: [
      "DhobiXpert is a family-run laundry service in Ambernath (East), Maharashtra. We collect your clothes from your door, wash, dry and fold them, and bring them back.",
      "अंबरनाथ में कपड़े धोने की सर्विस, घर से पिकअप और डिलीवरी के साथ।",
      "Looking for kapde dhone ki service in Ambernath? Choose your services, pick a day, and we'll take it from there. We also offer dry cleaning, ironing and stain removal.",
    ],
    whatsappMessage: "Hi DhobiXpert, I'd like to know more about your laundry service in Ambernath.",
    serviceIds: ["wash-fold"],
    sections: [
      {
        heading: "What wash and fold includes",
        bullets: [
          "Everyday clothes such as T-shirts and trousers",
          "Towels and bedsheets",
          "Washed, dried and folded before delivery",
        ],
      },
      {
        heading: "How we price your laundry",
        paragraphs: [
          "Wash and fold is charged by weight, per kg. The rate on this page is an estimate. We weigh your laundry at pickup and confirm the final total with you. If the total changes, we contact you for approval before going ahead.",
        ],
      },
      {
        heading: "Delicate and formal clothes",
        paragraphs: [
          "Shirts, dresses, sarees and suits need more careful handling, so choose dry cleaning for those. You can book wash and fold and dry cleaning in the same pickup.",
        ],
      },
    ],
    faqs: [
      [
        "How much does laundry cost in Ambernath?",
        "Wash and fold starts at an estimated ₹85 per kg. We weigh your clothes at pickup and confirm the final total before we start.",
      ],
      [
        "Do you pick up laundry from my home in Ambernath?",
        "We pick up in Ambernath (East), PIN 421501. Pickup is between 10 AM and 12 PM. If you're not sure we cover your area, ask us on WhatsApp.",
      ],
      ["Is there a minimum order for laundry?", "No. There is no minimum order."],
      [
        "Can I change or cancel my pickup?",
        "Yes. Call or WhatsApp us with your order reference before we collect.",
      ],
    ],
    related: ["/dry-cleaning-ambernath", "/ironing-service-ambernath", "/laundry-pickup-delivery-ambernath"],
  },
  {
    path: "/dry-cleaning-ambernath",
    shortName: "Dry cleaning",
    title: "Dry Cleaning in Ambernath",
    description:
      "Dry cleaning in Ambernath for shirts, dresses, sarees and suits, with pickup and delivery from your door. Estimated rates from ₹149 per piece.",
    h1: "Dry cleaning in Ambernath",
    intro: [
      "DhobiXpert offers dry cleaning in Ambernath (East) for delicate and tailored clothes. Pick the items you want cleaned, and we collect them from your home and deliver them back.",
      "अंबरनाथ में ड्राई क्लीनिंग, घर से कपड़े लेकर और वापस पहुंचाकर।",
      "Searching for a dry cleaner in Ambernath? Book online, or message us on WhatsApp with what you need cleaned.",
    ],
    whatsappMessage: "Hi DhobiXpert, I'd like to ask about dry cleaning in Ambernath.",
    serviceIds: ["dry-clean", "blazer", "stain"],
    sections: [
      {
        heading: "What we dry clean",
        bullets: [
          "Shirts, dresses, sarees and suits",
          "Blazers and suit jackets, charged as a separate service",
          "Stain removal for items with a mark",
        ],
      },
      {
        heading: "How we price dry cleaning",
        paragraphs: [
          "Dry cleaning is charged per piece. The rates here are estimates. We check each item at pickup and confirm the final total with you before cleaning starts. If the total changes, we contact you for approval first.",
        ],
      },
      {
        heading: "Dry cleaning or wash and fold?",
        paragraphs: [
          "For everyday cotton clothes and towels, wash and fold is usually the simpler choice. For delicate fabrics and formal wear, choose dry cleaning. Not sure which one you need? Message us on WhatsApp and we'll help you choose.",
        ],
      },
    ],
    faqs: [
      [
        "How much does dry cleaning cost in Ambernath?",
        "Dry cleaning starts at an estimated ₹149 per piece. Blazer cleaning is ₹349 per piece. We check each item at pickup and confirm the final total before cleaning.",
      ],
      [
        "Do you remove stains?",
        "Yes. Stain removal is ₹99 per piece for items with a mark. Tell us about the stain when you book so we can plan the clean.",
      ],
      [
        "Do you clean blazers and suits?",
        "Yes. Blazers and suit jackets are charged as blazer cleaning, at an estimated ₹349 per piece.",
      ],
      [
        "Do you pick up dry cleaning from home?",
        "Yes. We pick up from your home in Ambernath (East), PIN 421501, and deliver the clothes back to your door.",
      ],
    ],
    related: ["/laundry-service-ambernath", "/ironing-service-ambernath", "/laundry-pickup-delivery-ambernath"],
  },
  {
    path: "/ironing-service-ambernath",
    shortName: "Ironing",
    title: "Ironing Service in Ambernath",
    description:
      "Ironing and pressing service in Ambernath with pickup and delivery. Ironing is priced on request, so message us on WhatsApp for a quote.",
    h1: "Ironing and pressing service in Ambernath",
    intro: [
      "Need your clothes ironed or pressed in Ambernath? DhobiXpert offers iron and press as part of our pickup service. Ironing is priced on request, because the price depends on the items.",
      "अंबरनाथ में कपड़े प्रेस करने की सर्विस। कीमत के लिए WhatsApp पर पूछें।",
      "Looking for a dhobi near me that does ironing? Message us with the type and number of items, and we'll reply with a price before pickup.",
    ],
    whatsappMessage: "Hi DhobiXpert, what is your price for ironing and pressing?",
    serviceIds: [],
    sections: [
      {
        heading: "What to tell us when you ask for a price",
        bullets: [
          "The type of clothes, for example shirts, trousers or sarees",
          "Roughly how many pieces you have",
          "Whether you also need wash and fold or dry cleaning",
          "Any delicate fabric or stain that needs extra care",
        ],
      },
      {
        heading: "How ironing is priced",
        paragraphs: [
          "We give you a price on WhatsApp before pickup. At pickup we check the items and confirm the total with you. If anything changes, we contact you for approval before we go ahead.",
        ],
      },
      {
        heading: "Ironing with other services",
        paragraphs: [
          "Many customers book ironing together with wash and fold or dry cleaning in one pickup. Choose the services you need when you book, and we confirm the total.",
        ],
      },
    ],
    faqs: [
      [
        "How much does ironing cost in Ambernath?",
        "Ironing is priced on request because it depends on the items. Message us on WhatsApp with what you need and we'll reply with a price.",
      ],
      [
        "Can I book ironing with washing?",
        "Yes. You can book iron and press together with wash and fold or dry cleaning in one pickup.",
      ],
      [
        "Do you pick up and deliver ironing?",
        "We pick up and deliver for our services in Ambernath (East), PIN 421501. Ask us on WhatsApp if you're not sure about your area.",
      ],
      ["Is there a minimum order for ironing?", "No. There is no minimum order."],
    ],
    related: ["/laundry-service-ambernath", "/dry-cleaning-ambernath", "/laundry-pickup-delivery-ambernath"],
  },
  {
    path: "/laundry-pickup-delivery-ambernath",
    shortName: "Pickup and delivery",
    title: "Laundry Pickup and Delivery in Ambernath",
    description:
      "Laundry pickup and delivery from your home in Ambernath, PIN 421501. Free within 5 km* with pickup 10 AM to 12 PM and delivery 5 PM to 7 PM.",
    h1: "Laundry pickup and delivery in Ambernath",
    intro: [
      "Skip the trip to the laundry shop. DhobiXpert collects your clothes from your home in Ambernath (East), PIN 421501, and delivers them back when they're ready.",
      "अंबरनाथ में घर से कपड़े लेकर धुलाई के बाद वापस पहुंचाने की सुविधा।",
      "Ghar se laundry pickup chahiye? Book online or message us on WhatsApp, and choose the day you want us to collect.",
    ],
    whatsappMessage: "Hi DhobiXpert, I'd like to book a laundry pickup and delivery in Ambernath.",
    serviceIds: ["wash-fold", "dry-clean"],
    sections: [
      {
        heading: "Pickup and delivery times",
        bullets: [
          "Pickup: between 10 AM and 12 PM",
          "Delivery: between 5 PM and 7 PM",
          "You choose the days while booking",
        ],
      },
      {
        heading: "Free pickup and delivery*",
        paragraphs: [
          "Pickup and delivery are free within 5 km of our shop. Additional charges may apply beyond 5 km, and we tell you before you confirm the booking. There is no minimum order, so you can book a small load or a single item. *T&C apply.",
        ],
      },
      {
        heading: "Payment",
        paragraphs: [
          "Pay by cash or UPI when we deliver, or choose online payment while booking.",
        ],
      },
    ],
    faqs: [
      [
        "What time do you collect laundry?",
        "Pickup is between 10 AM and 12 PM on the day you choose.",
      ],
      [
        "When is delivery?",
        "Delivery is between 5 PM and 7 PM. You choose the days while booking.",
      ],
      ["Do you charge for delivery?", "Delivery is free within 5 km of our shop*. Additional charges may apply beyond 5 km. *T&C apply."],
      [
        "Which areas do you cover?",
        "We pick up in Ambernath (East), Maharashtra, PIN 421501. If you're not sure we cover your area, ask us on WhatsApp.",
      ],
      [
        "Can I change or cancel a pickup?",
        "Yes. Call or WhatsApp us with your order reference before we collect.",
      ],
    ],
    related: ["/laundry-service-ambernath", "/dry-cleaning-ambernath", "/ironing-service-ambernath"],
  },
];

export const SEO_PAGE_PATHS = SEO_PAGES.map((page) => page.path);

export function getSeoPage(path: string): SeoPage {
  const page = SEO_PAGES.find((item) => item.path === path);
  if (!page) throw new Error(`Unknown SEO page: ${path}`);
  return page;
}
