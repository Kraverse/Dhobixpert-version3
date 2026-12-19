/** Business details used across the website. Change them here only. */
export const SITE = {
  name: "DhobiXpert",
  url: "https://dhobixpert.com",
  phoneDisplay: "082370 25779",
  phoneHref: "tel:+918237025779",
  whatsapp: "https://wa.me/918237025779",
  instagram: "https://www.instagram.com/dhobixpert",
  facebook: "https://www.facebook.com/share/19bMHruDQL/",
  email: "dhobixpert@gmail.com",
  address: {
    streetAddress: "Shop No. 13, Telange Prestige, Navare Nagar",
    locality: "Ambernath",
    region: "Maharashtra",
    postalCode: "421501",
    country: "IN",
  },
  /** Pickup and delivery are free within this distance of the shop. */
  freeRadiusKm: 5,
  areaName: "Ambernath (East)",
  state: "Maharashtra",
  pinCodes: ["421501"],
  deliveryFee: 0,
  pickupWindow: "10 AM – 12 PM",
  deliveryWindow: "5 PM – 7 PM",
};

/** Shown wherever free pickup and delivery is advertised. */
export const FREE_DELIVERY_TERMS =
  "*T&C apply. Free pickup and delivery within 5 km of our shop. Additional charges may apply beyond 5 km.";

/** WhatsApp chat link with the message already typed. */
export const whatsappLink = (message: string) =>
  `${SITE.whatsapp}?text=${encodeURIComponent(message)}`;

export const BOOK_ON_WHATSAPP = whatsappLink("Hi DhobiXpert, I'd like to book a pickup.");

export const NEW_TAB = { target: "_blank", rel: "noreferrer" } as const;

/** Links that leave the site: open in a new tab without giving the new page access to this one. */
export const EXTERNAL_LINK = { target: "_blank", rel: "noopener noreferrer" } as const;

/** DhobiXpert's Google Business profile and review form. */
export const GOOGLE_MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=DHOBI%20XPERT&query_place_id=ChIJO3WnJdCT5zsR78OU9rKeCqc";
export const GOOGLE_WRITE_REVIEW_URL =
  "https://search.google.com/local/writereview?placeid=ChIJO3WnJdCT5zsR78OU9rKeCqc";
