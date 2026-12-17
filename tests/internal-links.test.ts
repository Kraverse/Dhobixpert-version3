import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Every internal link or redirect written in the source must point at a real page or route.
// Route groups such as app/admin/(protected) are transparent, as they are in Next.js.

const ROOT = path.resolve(".");
const APP = path.join(ROOT, "app");

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(tsx?|ts)$/.test(name)) out.push(full);
  }
  return out;
}

/** True when a page.tsx (or route.ts) exists for the given path segments. */
function routeExists(segments: string[], dir = APP): boolean {
  if (segments.length === 0) {
    if (["page.tsx", "route.ts"].some((f) => existsSync(path.join(dir, f)))) return true;
    return readdirSync(dir).some((name) => {
      const next = path.join(dir, name);
      return name.startsWith("(") && statSync(next).isDirectory() && routeExists([], next);
    });
  }
  const [head, ...rest] = segments;
  const candidates = readdirSync(dir).filter(
    (name) => name === head || (name.startsWith("(") && name.endsWith(")")),
  );
  return candidates.some((name) => {
    const next = path.join(dir, name);
    return statSync(next).isDirectory() && routeExists(name.startsWith("(") ? segments : rest, next);
  });
}

function internalTargets(file: string): string[] {
  const found: string[] = [];
  // href="/x", href={"/x"}, redirect("/x"), push("/x"), replace("/x"), assign("/x")
  const pattern = /(?:href=|href:\s*|redirect\(|push\(|replace\(|assign\()\s*[{"'`(]?\s*["'`](\/[^"'`\s)]*)/g;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    // Admin sections marked built: false are listed but rendered as plain text, never as links.
    if (line.includes("built: false")) continue;
    for (const match of line.matchAll(pattern)) found.push(match[1]);
  }
  return found;
}

describe("internal links and redirects", () => {
  const files = [...walk(APP), ...walk(path.join(ROOT, "components")), ...walk(path.join(ROOT, "lib")), path.join(ROOT, "proxy.ts")];

  for (const file of files) {
    const targets = internalTargets(file).filter((t) => !t.startsWith("//"));
    for (const target of targets) {
      const clean = target.split(/[?#]/)[0];
      if (clean === "" || clean === "/") continue;
      if (clean.startsWith("/api/")) continue;
      it(`${path.relative(ROOT, file)} → ${target} resolves to a page`, () => {
        const segments = clean.split("/").filter(Boolean);
        expect(routeExists(segments)).toBe(true);
      });
    }
  }
});
