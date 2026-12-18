import { describe, expect, it } from "vitest";
import { readJsonBody } from "@/lib/read-json-body";

const request = (body: string, headers: Record<string, string> = {}) =>
  new Request("https://example.test/api", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body,
  });

describe("readJsonBody", () => {
  it("parses valid JSON within the byte limit", async () => {
    expect(await readJsonBody(request('{"ok":true}'), 32)).toEqual({ kind: "ok", value: { ok: true } });
  });

  it("rejects a declared oversized body before reading it", async () => {
    expect(await readJsonBody(request("{}", { "content-length": "100" }), 16)).toEqual({ kind: "too-large" });
  });

  it("rejects oversized chunked bodies without relying on Content-Length", async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"payload":"'));
        controller.enqueue(new TextEncoder().encode("x".repeat(40)));
        controller.close();
      },
    });
    const req = new Request("https://example.test/api", { method: "POST", body, duplex: "half" } as RequestInit);
    expect(await readJsonBody(req, 16)).toEqual({ kind: "too-large" });
  });

  it("rejects malformed JSON and invalid UTF-8", async () => {
    expect(await readJsonBody(request("{"), 16)).toEqual({ kind: "invalid" });
    const req = new Request("https://example.test/api", {
      method: "POST",
      body: new Uint8Array([0xff, 0xfe]),
    });
    expect(await readJsonBody(req, 16)).toEqual({ kind: "invalid" });
  });

  it("rejects malformed Content-Length and invalid limits", async () => {
    expect(await readJsonBody(request("{}", { "content-length": "-1" }), 16)).toEqual({ kind: "invalid" });
    await expect(readJsonBody(request("{}"), 0)).rejects.toThrow(RangeError);
  });
});
