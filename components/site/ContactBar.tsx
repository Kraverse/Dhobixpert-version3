import { BOOK_ON_WHATSAPP, NEW_TAB, SITE } from "@/lib/site";
import { Icon, type IconName } from "./Icon";

const LINKS: { icon: IconName; label: string; href: string; external: boolean }[] = [
  { icon: "whatsapp", label: "WhatsApp", href: BOOK_ON_WHATSAPP, external: true },
  { icon: "insta", label: "Instagram", href: SITE.instagram, external: true },
  { icon: "facebook", label: "Facebook", href: SITE.facebook, external: true },
  { icon: "mail", label: SITE.email, href: `mailto:${SITE.email}`, external: false },
];

export function ContactBar() {
  return (
    <div className="contact-bar">
      <div className="wrap contact-row">
        <p className="contact-note">Prototype: bookings and payments are simulated.</p>
        <a className="call-pill" href={SITE.phoneHref} aria-label={`Call us on ${SITE.phoneDisplay}`}>
          <Icon name="phone" />
          <span className="call-label">Call us</span>
          <strong>{SITE.phoneDisplay}</strong>
        </a>
        <ul className="contact-links">
          {LINKS.map((link) => (
            <li key={link.icon}>
              <a
                className="contact-link"
                href={link.href}
                aria-label={link.label}
                {...(link.external ? NEW_TAB : {})}
              >
                <Icon name={link.icon} size={21} />
                <span>{link.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
