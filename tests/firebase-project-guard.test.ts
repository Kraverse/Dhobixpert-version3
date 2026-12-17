import { describe, expect, it } from "vitest";
import {
  checkFirebaseProject,
  isBrowserFirebaseProjectAllowed,
  PRODUCTION_FIREBASE_PROJECT_ID,
} from "@/lib/firebase-project-guard";

describe("Firebase project safety guard", () => {
  it("allows production only when both configs target the production project", () => {
    expect(checkFirebaseProject({
      vercelEnv: "production",
      publicProjectId: PRODUCTION_FIREBASE_PROJECT_ID,
      serviceAccountProjectId: PRODUCTION_FIREBASE_PROJECT_ID,
    })).toEqual({ ok: true, projectId: PRODUCTION_FIREBASE_PROJECT_ID });
  });

  it("blocks production Firebase credentials outside Vercel Production", () => {
    expect(checkFirebaseProject({
      vercelEnv: "preview",
      publicProjectId: PRODUCTION_FIREBASE_PROJECT_ID,
      serviceAccountProjectId: PRODUCTION_FIREBASE_PROJECT_ID,
    })).toEqual({ ok: false, reason: "non-production-production-project" });
  });

  it("allows a separate matching test project in Preview", () => {
    expect(checkFirebaseProject({
      vercelEnv: "preview",
      publicProjectId: "dhobixpert-test",
      serviceAccountProjectId: "dhobixpert-test",
    })).toEqual({ ok: true, projectId: "dhobixpert-test" });
  });

  it("blocks a service account that belongs to another project", () => {
    expect(checkFirebaseProject({
      vercelEnv: "preview",
      publicProjectId: "dhobixpert-test",
      serviceAccountProjectId: PRODUCTION_FIREBASE_PROJECT_ID,
    })).toEqual({ ok: false, reason: "project-mismatch" });
  });

  it("blocks a non-production project in the Production environment", () => {
    expect(checkFirebaseProject({
      vercelEnv: "production",
      publicProjectId: "dhobixpert-test",
      serviceAccountProjectId: "dhobixpert-test",
    })).toEqual({ ok: false, reason: "production-project-mismatch" });
  });

  it("fails closed when either project ID is missing", () => {
    expect(checkFirebaseProject({ vercelEnv: "preview", publicProjectId: "dhobixpert-test" }))
      .toEqual({ ok: false, reason: "missing-project" });
  });

  it("trims whitespace from project IDs", () => {
    expect(checkFirebaseProject({
      vercelEnv: "preview",
      publicProjectId: " dhobixpert-test ",
      serviceAccountProjectId: "dhobixpert-test",
    })).toEqual({ ok: true, projectId: "dhobixpert-test" });
  });

  it("blocks browser booking writes outside Production when the public project ID is production", () => {
    expect(isBrowserFirebaseProjectAllowed({
      vercelEnv: "preview",
      publicProjectId: PRODUCTION_FIREBASE_PROJECT_ID,
    })).toBe(false);
  });

  it("blocks browser booking writes to the production project in local development too", () => {
    expect(isBrowserFirebaseProjectAllowed({
      publicProjectId: PRODUCTION_FIREBASE_PROJECT_ID,
    })).toBe(false);
  });

  it("allows browser booking writes for the separate Preview test project", () => {
    expect(isBrowserFirebaseProjectAllowed({
      vercelEnv: "preview",
      publicProjectId: "dhobixpert-test",
    })).toBe(true);
  });

  it("allows browser booking writes on the Production deployment", () => {
    expect(isBrowserFirebaseProjectAllowed({
      vercelEnv: "production",
      publicProjectId: PRODUCTION_FIREBASE_PROJECT_ID,
    })).toBe(true);
  });
});
