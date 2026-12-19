import Link from "next/link";
import { BOOK_ON_WHATSAPP, NEW_TAB, SITE } from "@/lib/site";
import { Icon, type IconName } from "./Icon";

const CONTACTS: [IconName, string, string][] = [
  ["whatsapp", "WhatsApp", BOOK_ON_WHATSAPP],
  ["phone", SITE.phoneDisplay, SITE.phoneHref],
  ["mail", SITE.email, `mailto:${SITE.email}`],
  ["insta", "Instagram", SITE.instagram],
  ["facebook", "Facebook", SITE.facebook],
];

export function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="wrap footer-grid">
        <div>
          <img src="/images/logo.png" alt="DhobiXpert" className="footer-logo" width={480} height={177} />
          <p>
            Laundry and dry cleaning with doorstep pickup and delivery in {SITE.areaName}, {SITE.state}.
          </p>
          <p>
            {SITE.address.streetAddress}, {SITE.address.locality}, {SITE.address.region} {SITE.address.postalCode}
          </p>
        </div>
        <div>
          <h2>Contact us</h2>
          <ul>
            {CONTACTS.map(([icon, label, href]) => (
              <li key={icon}>
                <a href={href} {...(href.startsWith("http") ? NEW_TAB : {})}>
                  <Icon name={icon} />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>Your order</h2>
          <ul>
            <li>
              <Link href="/book">Book a pickup</Link>
            </li>
            <li>
              <Link href="/track">Track an order</Link>
            </li>
            <li>
              <Link href="/#services">See prices</Link>
            </li>
            <li>
              <a href={SITE.googleReviewsUrl} {...NEW_TAB}>Customer reviews on Google</a>
            </li>
            <li>
              <a href={SITE.googleWriteReviewUrl} {...NEW_TAB}>Write a Google review</a>
            </li>
          </ul>
        </div>
      </div>
      <p className="wrap small muted footer-note">
        © 2026 DhobiXpert. <Link href="/terms">Terms and conditions</Link>. Privacy policy to be published before launch.
      </p>
    </footer>
  );
}
