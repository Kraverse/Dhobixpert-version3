import { describe, expect, it } from "vitest";
import { firebaseEnvProblems, FIREBASE_REQUIRED_ENV } from "@/lib/firebase-config";
import {
  databaseState,
  ensureAccountFrom,
  loadProfileFrom,
  saveProfileFrom,
  signInOutcome,
  type AccountDb,
  type DbState,
  type VerifiedUser,
} from "@/lib/customer-accounts-core";

/**
 * Regression for: "We cannot reach your customer records right now" on My Account when Firebase
 * was simply not configured on the deployment (production had no FIREBASE_SERVICE_ACCOUNT_JSON).
 * A missing setting must be reported as "not-connected", not as an outage, and must never be
 * treated as a reason to create or overwrite anything.
 */

const asha: VerifiedUser = { uid: "supa-asha", email: "asha@example.com", name: "Asha Rao", picture: null };
const values = { name: "Asha Rao", phone: "9876543210", address: "Flat 4, Ambernath East", pin: "421501" };
const NOT_CONNECTED: DbState = { kind: "not-connected" };
const UNAVAILABLE: DbState = { kind: "unavailable" };

/** Minimal in-memory Firestore for the "ready" state. Every write is recorded. */
function store(seed: Record<string, Record<string, unknown>> = {}) {
  const docs = new Map(Object.entries(seed).map(([id, d]) => [id, structuredClone(d)]));
  const writes: string[] = [];
  const db = {
    collection() {
      return {
        doc(id: string) {
          return {
            async get() {
              const d = docs.get(id);
              return { exists: d !== undefined, data: () => (d ? structuredClone(d) : undefined) };
            },
            async create(data: Record<string, unknown>) {
              if (docs.has(id)) throw Object.assign(new Error("ALREADY_EXISTS"), { code: 6 });
              docs.set(id, structuredClone(data));
              writes.push(`create:${id}`);
            },
            async update(data: Record<string, unknown>) {
              const d = docs.get(id);
              if (!d) throw Object.assign(new Error("NOT_FOUND"), { code: 5 });
              Object.assign(d, structuredClone(data));
              writes.push(`update:${id}`);
            },
          };
        },
        async get() {
          return { docs: [...docs.entries()].map(([id, d]) => ({ id, data: () => structuredClone(d) })) };
        },
      };
    },
  } as unknown as AccountDb;
  return { db, docs, writes };
}

describe("firebaseEnvProblems: which settings are missing", () => {
  const complete = { FIREBASE_SERVICE_ACCOUNT_JSON: "{...}", NEXT_PUBLIC_FIREBASE_PROJECT_ID: "dhobixpert-aab61" };

  it("reports nothing when both settings are present", () => {
    expect(firebaseEnvProblems(complete)).toEqual([]);
  });

  it("reports the service account when it is missing, which is the production case", () => {
    expect(firebaseEnvProblems({ NEXT_PUBLIC_FIREBASE_PROJECT_ID: "dhobixpert-aab61" })).toEqual(["FIREBASE_SERVICE_ACCOUNT_JSON"]);
  });

  it("reports both when neither is set", () => {
    expect(firebaseEnvProblems({})).toEqual([...FIREBASE_REQUIRED_ENV]);
  });

  it("treats a blank or whitespace-only value as missing", () => {
    expect(firebaseEnvProblems({ ...complete, FIREBASE_SERVICE_ACCOUNT_JSON: "   " })).toEqual(["FIREBASE_SERVICE_ACCOUNT_JSON"]);
    expect(firebaseEnvProblems({ ...complete, NEXT_PUBLIC_FIREBASE_PROJECT_ID: "" })).toEqual(["NEXT_PUBLIC_FIREBASE_PROJECT_ID"]);
  });

  it("returns variable names only, never values, so it is safe to log", () => {
    const problems = firebaseEnvProblems({ NEXT_PUBLIC_FIREBASE_PROJECT_ID: "dhobixpert-aab61" });
    expect(problems.join(" ")).not.toContain("dhobixpert-aab61");
  });
});

describe("databaseState: a missing setting is not an outage", () => {
  it("is not-connected when settings are missing, even if a database object exists", () => {
    const { db } = store();
    expect(databaseState({ missing: ["FIREBASE_SERVICE_ACCOUNT_JSON"], db, failed: false })).toEqual({ kind: "not-connected" });
  });

  it("is not-connected when settings are missing, even if starting the database also failed", () => {
    expect(databaseState({ missing: ["FIREBASE_SERVICE_ACCOUNT_JSON"], db: null, failed: true })).toEqual({ kind: "not-connected" });
  });

  it("is not-connected when settings are present but no admin database was produced", () => {
    expect(databaseState({ missing: [], db: null, failed: false })).toEqual({ kind: "not-connected" });
  });

  it("is unavailable only when settings are present and starting the database threw", () => {
    expect(databaseState({ missing: [], db: null, failed: true })).toEqual({ kind: "unavailable" });
  });

  it("is ready when settings are present and a database exists", () => {
    const { db } = store();
    expect(databaseState({ missing: [], db, failed: false })).toEqual({ kind: "ready", db });
  });
});

describe("the production symptom: not-connected must not look like unavailable", () => {
  it("login reports not-connected, and never tries to create anything", async () => {
    expect(await ensureAccountFrom(NOT_CONNECTED, asha, "login")).toEqual({ kind: "not-connected" });
  });

  it("signup reports not-connected, and creates no profile", async () => {
    expect(await ensureAccountFrom(NOT_CONNECTED, asha, "signup")).toEqual({ kind: "not-connected" });
  });

  it("My Account reports not-connected, not missing or unavailable", async () => {
    expect(await loadProfileFrom(NOT_CONNECTED, asha.uid)).toEqual({ kind: "not-connected" });
  });

  it("saving a profile reports not-connected and writes nothing", async () => {
    expect(await saveProfileFrom(NOT_CONNECTED, asha.uid, values)).toEqual({ kind: "not-connected" });
  });

  it("an outage is still reported as unavailable, so the two cases stay distinct", async () => {
    expect(await ensureAccountFrom(UNAVAILABLE, asha, "login")).toEqual({ kind: "unavailable" });
    expect(await loadProfileFrom(UNAVAILABLE, asha.uid)).toEqual({ kind: "unavailable" });
    expect(await saveProfileFrom(UNAVAILABLE, asha.uid, values)).toEqual({ kind: "unavailable" });
  });

  it("keeps the verified Supabase session, but does not refuse or mark the person as new", () => {
    expect(signInOutcome({ kind: "not-connected" })).toEqual({ action: "session", welcomeNew: false, retryLater: true });
  });
});

describe("ready state still behaves exactly as before", () => {
  it("loads an existing profile without changing it", async () => {
    const existing = { uid: "supa-asha", email: "asha@example.com", name: "Asha", phone: "9876543210", address: "Flat 4", pin: "421501" };
    const { db, docs, writes } = store({ "supa-asha": existing });
    const result = await loadProfileFrom({ kind: "ready", db }, "supa-asha");
    expect(result.kind).toBe("ok");
    expect(writes).toEqual([]);
    expect(docs.get("supa-asha")).toEqual(existing);
  });

  it("reports missing, not not-connected, when connected but no profile exists", async () => {
    const { db } = store();
    expect(await loadProfileFrom({ kind: "ready", db }, "nobody")).toEqual({ kind: "missing" });
  });

  it("signup on a connected database creates a blank profile once", async () => {
    const { db, writes } = store();
    const result = await ensureAccountFrom({ kind: "ready", db }, asha, "signup");
    expect(result.kind).toBe("created");
    expect(writes).toEqual(["create:supa-asha"]);
  });

  it("login on a connected database never creates an account for an unknown email", async () => {
    const { db, writes } = store();
    expect(await ensureAccountFrom({ kind: "ready", db }, asha, "login")).toEqual({ kind: "no-account" });
    expect(writes).toEqual([]);
  });
});
