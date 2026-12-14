import Link from "next/link";
import { NEW_TAB, SITE, whatsappLink } from "@/lib/site";

/** Stand-in for screens that are built in a later phase. */
export function ComingSoon({
  title,
  text,
  message,
  children,
}: {
  title: string;
  text: string;
  /** Pre-typed WhatsApp message */
  message: string;
  children?: React.ReactNode;
}) {
  return (
    <main className="flow">
      <div className="wrap narrow">
        <h1>{title}</h1>
        <p className="lead">{text}</p>
        {children}
        <div className="soon-actions">
          <a className="btn btn-orange" href={whatsappLink(message)} {...NEW_TAB}>
            WhatsApp us
          </a>
          <a className="btn btn-line" href={SITE.phoneHref}>
            Call {SITE.phoneDisplay}
          </a>
          <Link className="btn btn-line" href="/">
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
