"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";
import { formatRupees } from "@/lib/pricing";
import { BOOK_ON_WHATSAPP, NEW_TAB, SITE } from "@/lib/site";
import { Icon } from "./Icon";

/** Call, WhatsApp and Book buttons pinned to the bottom on phones. */
export function MobileBar() {
  const { quote } = useCart();
  return (
    <div className="mobile-bar">
      <a className="btn btn-line icon-btn" href={SITE.phoneHref} aria-label="Call us">
        <Icon name="phone" size={22} />
      </a>
      <a className="btn btn-line icon-btn" href={BOOK_ON_WHATSAPP} aria-label="WhatsApp us" {...NEW_TAB}>
        <Icon name="whatsapp" size={22} />
      </a>
      <Link className="btn btn-orange" href="/book">
        Book pickup{quote.lines.length ? ` · ${formatRupees(quote.total)}` : ""}
      </Link>
    </div>
  );
}
