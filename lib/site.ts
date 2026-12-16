/** Business details used across the website. Change them here only. */
export const SITE = {
  name: "DhobiXpert",
  phoneDisplay: "+91 93230 25779",
  phoneHref: "tel:+919323025779",
  whatsapp: "https://wa.me/919323025779",
  instagram: "https://www.instagram.com/dhobixpert",
  facebook: "https://www.facebook.com/share/19bMHruDQL/",
  email: "dhobixpert@gmail.com",
  areaName: "Ambernath (East)",
  state: "Maharashtra",
  pinCodes: ["421501"],
  deliveryFee: 0,
  pickupWindow: "10 AM – 12 PM",
  deliveryWindow: "5 PM – 7 PM",
};

/** WhatsApp chat link with the message already typed. */
export const whatsappLink = (message: string) =>
  `${SITE.whatsapp}?text=${encodeURIComponent(message)}`;

export const BOOK_ON_WHATSAPP = whatsappLink("Hi DhobiXpert, I'd like to book a pickup.");

export const NEW_TAB = { target: "_blank", rel: "noreferrer" } as const;
