import { describe, expect, it } from "vitest";
import {
  ensureAccountIn,
  loadProfileIn,
  saveProfileIn,
  signInOutcome,
  type AccountDb,
  type AccountResult,
  type VerifiedUser,
} from "@/lib/customer-accounts-core";

type Doc = Record<string, unknown>;

/**
 * In-memory stand-in for the Firestore calls used here. Each operation yields once before it
 * acts, so concurrent calls interleave the way they can on the server. create() is atomic:
 * the check and the write happen together, as in Firestore.
 */
function fakeDb(seed: Record<string, Doc> = {}, opts: { failReads?: boolean; failWrites?: boolean } = {}) {
  const store = new Map<string, Doc>(Object.entries(seed).map(([id, d]) => [id, structuredClone(d)]));
  const writes: string[] = [];
  const yieldOnce = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
  const readFail = () => {
    throw Object.assign(new Error("UNAVAILABLE"), { code: 14 });
  };
  const writeFail = () => {
    throw Object.assign(new Error("UNAVAILABLE"), { code: 14 });
  };

  const db: AccountDb = {
    collection() {
      return {
        doc(id: string) {
          return {
            async get() {
              await yieldOnce();
              if (opts.failReads) readFail();
              const d = store.get(id);
              return { exists: d !== undefined, data: () => (d ? structuredClone(d) : undefined) };
            },
            async create(data: Doc) {
              await yieldOnce();
              if (opts.failWrites) writeFail();
              if (store.has(id)) throw Object.assign(new Error("ALREADY_EXISTS"), { code: 6 });
              store.set(id, structuredClone(data));
              writes.push(`create:${id}`);
            },
            async update(data: Doc) {
              await yieldOnce();
              if (opts.failWrites) writeFail();
              const d = store.get(id);
              if (!d) throw Object.assign(new Error("NOT_FOUND"), { code: 5 });
              Object.assign(d, structuredClone(data));
              writes.push(`update:${id}`);
            },
          };
        },
        async get() {
          await yieldOnce();
          if (opts.failReads) readFail();
          const docs = [...store.entries()].map(([id, d]) => ({ id, data: () => structuredClone(d) }));
          return { docs };
        },
      };
    },
  } as unknown as AccountDb;

  return { db, store, writes };
}

const asha: VerifiedUser = { uid: "supa-asha", email: "Asha@Example.com", name: "Asha Rao", picture: null };
const legacy = (over: Doc = {}): Doc => ({
  uid: "firebase-old",
  email: "asha@example.com",
  name: "Asha",
  phone: "9876543210",
  address: "Flat 4, Ambernath East",
  pin: "421501",
  lastLoginAt: new Date("2025-01-01T00:00:00Z"),
  ...over,
});

describe("ensureAccountIn: existing profile", () => {
  it("refreshes only lastLoginAt and never overwrites edited fields", async () => {
    const edited: Doc = { uid: "supa-asha", email: "asha@example.com", name: "Asha Edited", phone: "9123456780", address: "New address 9", pin: "421502", createdAt: new Date("2025-01-01") };
    const { db, store, writes } = fakeDb({ "supa-asha": edited });
    const r = await ensureAccountIn(db, asha, "login", new Date("2026-12-16T00:00:00Z"));
    expect(r).toEqual({
      kind: "existing",
      profile: { name: "Asha Edited", phone: "9123456780", address: "New address 9", pin: "421502" },
      name: "Asha Edited",
    });
    expect(writes).toEqual(["update:supa-asha"]);
    const after = store.get("supa-asha")!;
    expect(after.name).toBe("Asha Edited");
    expect(after.phone).toBe("9123456780");
    expect(after.address).toBe("New address 9");
    expect(after.pin).toBe("421502");
  });
});

describe("ensureAccountIn: legacy profile linking", () => {
  it("links a legacy profile whose stored email has different casing", async () => {
    const old = legacy({ email: "Asha@Example.COM" });
    const { db, store } = fakeDb({ "firebase-old": old });
    const r = await ensureAccountIn(db, asha, "login", new Date("2026-12-16T00:00:00Z"));
    expect(r.kind).toBe("linked");
    expect(store.get("supa-asha")!.linkedFromProfileId).toBe("firebase-old");
  });

  it("links a legacy profile whose stored email has stray surrounding whitespace", async () => {
    const old = legacy({ email: "  asha@example.com " });
    const { db, store } = fakeDb({ "firebase-old": old });
    const r = await ensureAccountIn(db, asha, "login", new Date("2026-12-16T00:00:00Z"));
    expect(r.kind).toBe("linked");
    expect(store.get("supa-asha")!.linkedFromProfileId).toBe("firebase-old");
  });

  it("treats two legacy profiles that differ only by email casing as ambiguous and writes nothing", async () => {
    const { db, store, writes } = fakeDb({
      "firebase-a": legacy({ email: "asha@example.com" }),
      "firebase-b": legacy({ email: "ASHA@example.com", address: "Other flat 22" }),
    });
    const before = structuredClone(store);
    const r = await ensureAccountIn(db, asha, "login", new Date("2026-12-16T00:00:00Z"));
    expect(r).toEqual({ kind: "ambiguous", matches: 2 });
    expect(writes).toEqual([]);
    expect(store).toEqual(before);
  });

  it("still does not match a legacy profile whose email differs in more than case", async () => {
    const { db, writes } = fakeDb({ "firebase-x": legacy({ email: "asha.rao@example.com" }) });
    const r = await ensureAccountIn(db, asha, "login", new Date("2026-12-16T00:00:00Z"));
    expect(r.kind).toBe("no-account");
    expect(writes).toEqual([]);
  });


  it("links automatically when exactly one legacy profile matches, and leaves it byte-for-byte unchanged", async () => {
    const old = legacy();
    const { db, store, writes } = fakeDb({ "firebase-old": old });
    const before = structuredClone(store.get("firebase-old"));
    const r = await ensureAccountIn(db, asha, "login", new Date("2026-12-16T00:00:00Z"));
    expect(r.kind).toBe("linked");
    expect(writes).toEqual(["create:supa-asha"]);
    expect(store.get("firebase-old")).toEqual(before);
    const created = store.get("supa-asha")!;
    expect(created.phone).toBe("9876543210");
    expect(created.address).toBe("Flat 4, Ambernath East");
    expect(created.linkedFromProfileId).toBe("firebase-old");
  });

  it("returns ambiguous and writes nothing when two legacy profiles match", async () => {
    const { db, store, writes } = fakeDb({
      "firebase-a": legacy({ phone: "9876543210" }),
      "firebase-b": legacy({ phone: "9123456780", address: "Other flat 22" }),
    });
    const before = structuredClone([...store.entries()]);
    const r = await ensureAccountIn(db, asha, "signup");
    expect(r).toEqual({ kind: "ambiguous", matches: 2 });
    expect(writes).toEqual([]);
    expect([...store.entries()]).toEqual(before);
    expect(store.has("supa-asha")).toBe(false);
  });

  it("stays ambiguous for signup too, and never picks the more complete profile", async () => {
    const { db, writes } = fakeDb({
      "firebase-complete": legacy({ phone: "9876543210" }),
      "firebase-empty": legacy({ phone: "", address: "" }),
    });
    expect(await ensureAccountIn(db, asha, "signup")).toEqual({ kind: "ambiguous", matches: 2 });
    expect(writes).toEqual([]);
  });

  it("ignores a legacy document that has the same uid as the signed-in user", async () => {
    const { db } = fakeDb({ "supa-asha": legacy({ uid: "supa-asha" }) });
    // Own document exists, so the existing path runs, not the legacy path.
    const r = await ensureAccountIn(db, asha, "login");
    expect(r.kind).toBe("existing");
  });

  it("does not match a different email", async () => {
    const { db } = fakeDb({ "firebase-other": legacy({ email: "someone.else@example.com" }) });
    expect(await ensureAccountIn(db, asha, "login")).toEqual({ kind: "no-account" });
  });
});

describe("ensureAccountIn: login and signup", () => {
  it("login never creates a profile for an unknown email", async () => {
    const { db, store, writes } = fakeDb();
    expect(await ensureAccountIn(db, asha, "login")).toEqual({ kind: "no-account" });
    expect(writes).toEqual([]);
    expect(store.size).toBe(0);
  });

  it("signup creates a blank profile when nothing matches", async () => {
    const { db, store, writes } = fakeDb();
    const r = await ensureAccountIn(db, asha, "signup");
    expect(r).toEqual({ kind: "created", profile: { name: "Asha Rao", phone: "", address: "", pin: "" }, name: "Asha Rao" });
    expect(writes).toEqual(["create:supa-asha"]);
    expect(store.get("supa-asha")!.linkedFromProfileId).toBeUndefined();
  });
});

describe("ensureAccountIn: concurrent requests", () => {
  it("two signups for the same uid create one profile; the second uses it and does not overwrite", async () => {
    const { db, store, writes } = fakeDb();
    const [a, b] = await Promise.all([ensureAccountIn(db, asha, "signup"), ensureAccountIn(db, asha, "signup")]);
    expect([a.kind, b.kind].sort()).toEqual(["created", "existing"]);
    expect(writes.filter((w) => w.startsWith("create:"))).toEqual(["create:supa-asha"]);
    expect(store.size).toBe(1);
  });

  it("a signup racing an edit keeps the edited values", async () => {
    const { db, store } = fakeDb({ "supa-asha": { uid: "supa-asha", email: "asha@example.com", name: "Asha", phone: "9876543210", address: "Flat 4 edited", pin: "421501" } });
    await Promise.all([ensureAccountIn(db, asha, "signup"), ensureAccountIn(db, asha, "signup")]);
    expect(store.get("supa-asha")!.address).toBe("Flat 4 edited");
  });

  it("two different uids linking the same single legacy profile both link, and the legacy document is unchanged", async () => {
    const { db, store } = fakeDb({ "firebase-old": legacy() });
    const before = structuredClone(store.get("firebase-old"));
    const other: VerifiedUser = { uid: "supa-second", email: "asha@example.com", name: "Asha", picture: null };
    const results = await Promise.all([ensureAccountIn(db, asha, "login"), ensureAccountIn(db, other, "login")]);
    expect(results.map((r) => r.kind)).toEqual(["linked", "linked"]);
    expect(store.get("firebase-old")).toEqual(before);
  });

  it("concurrent logins with two legacy matches are both ambiguous and write nothing", async () => {
    const { db, writes } = fakeDb({ "firebase-a": legacy(), "firebase-b": legacy({ address: "Other" }) });
    const results = await Promise.all([ensureAccountIn(db, asha, "login"), ensureAccountIn(db, asha, "login")]);
    expect(results.every((r) => r.kind === "ambiguous")).toBe(true);
    expect(writes).toEqual([]);
  });
});

describe("ensureAccountIn: Firebase unavailable", () => {
  it("returns unavailable when reads fail, and creates nothing", async () => {
    const { db, store, writes } = fakeDb({ "firebase-old": legacy() }, { failReads: true });
    expect(await ensureAccountIn(db, asha, "signup")).toEqual({ kind: "unavailable" });
    expect(writes).toEqual([]);
    expect(store.has("supa-asha")).toBe(false);
  });

  it("returns unavailable when the write fails, so no blank profile is left behind", async () => {
    const { db, store } = fakeDb({ "firebase-old": legacy() }, { failWrites: true });
    expect(await ensureAccountIn(db, asha, "login")).toEqual({ kind: "unavailable" });
    expect(store.has("supa-asha")).toBe(false);
    expect(store.get("firebase-old")!.phone).toBe("9876543210");
  });

  it("an existing profile is not changed when the login-time update fails", async () => {
    const existing: Doc = { uid: "supa-asha", email: "asha@example.com", name: "Asha", phone: "9876543210", address: "Flat 4", pin: "421501" };
    const { db, store } = fakeDb({ "supa-asha": existing }, { failWrites: true });
    expect(await ensureAccountIn(db, asha, "login")).toEqual({ kind: "unavailable" });
    expect(store.get("supa-asha")).toEqual(existing);
  });
});

describe("loadProfileIn", () => {
  it("returns ok with the saved fields", async () => {
    const { db } = fakeDb({ "supa-asha": { name: "Asha", email: "asha@example.com", phone: "9876543210", address: "Flat 4", pin: "421501" } });
    expect(await loadProfileIn(db, "supa-asha")).toEqual({
      kind: "ok",
      name: "Asha",
      email: "asha@example.com",
      profile: { name: "Asha", phone: "9876543210", address: "Flat 4", pin: "421501" },
    });
  });

  it("returns missing, not unavailable, when there is no profile", async () => {
    const { db } = fakeDb();
    expect(await loadProfileIn(db, "nobody")).toEqual({ kind: "missing" });
  });

  it("returns unavailable when the read fails, so the page never shows a blank form as if it were real", async () => {
    const { db } = fakeDb({ "supa-asha": { name: "Asha" } }, { failReads: true });
    expect(await loadProfileIn(db, "supa-asha")).toEqual({ kind: "unavailable" });
  });
});

describe("saveProfileIn", () => {
  const values = { name: "Asha Rao", phone: "9876543210", address: "Flat 4, Ambernath East", pin: "421501" };

  it("updates only the editable fields and keeps email and uid", async () => {
    const { db, store } = fakeDb({ "supa-asha": { uid: "supa-asha", email: "asha@example.com", name: "Old", phone: "", address: "", pin: "" } });
    expect(await saveProfileIn(db, "supa-asha", values)).toEqual({ kind: "ok" });
    const d = store.get("supa-asha")!;
    expect(d.email).toBe("asha@example.com");
    expect(d.uid).toBe("supa-asha");
    expect(d.name).toBe("Asha Rao");
  });

  it("never creates a document: a missing profile reports missing", async () => {
    const { db, store } = fakeDb();
    expect(await saveProfileIn(db, "nobody", values)).toEqual({ kind: "missing" });
    expect(store.size).toBe(0);
  });

  it("reports unavailable and changes nothing when the write fails", async () => {
    const original: Doc = { uid: "supa-asha", email: "asha@example.com", name: "Old", phone: "1", address: "2", pin: "421501" };
    const { db, store } = fakeDb({ "supa-asha": original }, { failWrites: true });
    expect(await saveProfileIn(db, "supa-asha", values)).toEqual({ kind: "unavailable" });
    expect(store.get("supa-asha")).toEqual(original);
  });
});

describe("signInOutcome: what the callback does with each result", () => {
  const profile = { name: "", phone: "", address: "", pin: "" };
  const cases: [AccountResult, ReturnType<typeof signInOutcome>][] = [
    [{ kind: "created", profile, name: "" }, { action: "session", welcomeNew: true, retryLater: false }],
    [{ kind: "linked", profile, name: "" }, { action: "session", welcomeNew: false, retryLater: false }],
    [{ kind: "existing", profile, name: "" }, { action: "session", welcomeNew: false, retryLater: false }],
    [{ kind: "unavailable" }, { action: "session", welcomeNew: false, retryLater: true }],
    [{ kind: "no-account" }, { action: "refuse", reason: "no-account" }],
    [{ kind: "ambiguous", matches: 2 }, { action: "refuse", reason: "account-review" }],
  ];
  for (const [result, expected] of cases) {
    it(`${result.kind} → ${expected.action}${"reason" in expected ? ` (${expected.reason})` : ""}`, () => {
      expect(signInOutcome(result)).toEqual(expected);
    });
  }
});

describe("POST /api/account/retry guard", () => {
  it("refuses a request from another site", async () => {
    const { POST } = await import("@/app/api/account/retry/route");
    const { NextRequest } = await import("next/server");
    const r = await POST(new NextRequest("https://dhobixpert.example/api/account/retry", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    }));
    expect(r.status).toBe(403);
  });

  it("refuses a same-site request with no login, and creates nothing", async () => {
    const { POST } = await import("@/app/api/account/retry/route");
    const { NextRequest } = await import("next/server");
    const r = await POST(new NextRequest("https://dhobixpert.example/api/account/retry", {
      method: "POST",
      headers: { origin: "https://dhobixpert.example" },
    }));
    expect(r.status).toBe(401);
  });
});
