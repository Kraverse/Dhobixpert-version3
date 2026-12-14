import type { AnchorHTMLAttributes } from "react";

/** Stands in for next/link in the single-file preview, where pages are "#/name". */
export default function Link({
  href,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a {...rest} href={href.startsWith("/#") ? href.slice(1) : `#${href}`} />;
}
