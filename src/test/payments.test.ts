// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { normalisePhone, settle } from "../../api/_payments";

const pending = { id: "p1", payment_status: "pending", amount: 500, provider_ref: "tx1", updated_at: "2026-01-01T00:00:00Z", fulfilled_at: null };

const fakeDb = () => {
  const calls: string[] = [];
  const chain = (values: any): any => ({
    eq: () => chain(values),
    then: (done: any) => { if (values.payment_status) calls.push(values.payment_status); return Promise.resolve({ error: null }).then(done); },
  });
  return { calls, from: () => ({ update: chain }), rpc: async (name: string) => { calls.push(name); return { error: null }; } };
};
const provider = (tx: object, ok = true) => vi.stubGlobal("fetch", vi.fn(async () => ({ ok, json: async () => ({ data: tx }) })));

describe("payments", () => {
  vi.stubEnv("PALPLUSS_API_KEY", "test");
  vi.stubEnv("PALPLUSS_CHANNEL_ID", "test");
  afterEach(() => vi.unstubAllGlobals());

  it("hands over only after the provider confirms the full amount", async () => {
    provider({ status: "SUCCESS", amount: 500 });
    const db = fakeDb();
    expect(await settle(db, pending)).toBe("completed");
    expect(db.calls).toEqual(["completed", "fulfil_payment"]);
  });
  it("ignores a payment that is too small, unknown or still open", async () => {
    for (const [tx, ok] of [[{ status: "SUCCESS", amount: 5 }, true], [{ status: "PROCESSING", amount: 500 }, true], [{}, false]] as const) {
      provider(tx, ok);
      const db = fakeDb();
      expect(await settle(db, pending)).toBe("pending");
      expect(db.calls).toEqual([]);
    }
  });
  it("records a cancelled payment and gives nothing", async () => {
    provider({ status: "CANCELLED", amount: 500 });
    const db = fakeDb();
    expect(await settle(db, pending)).toBe("failed");
    expect(db.calls).toEqual(["failed"]);
  });
  it("does not hand over twice", async () => {
    const db = fakeDb();
    await settle(db, { ...pending, payment_status: "completed", fulfilled_at: "2026-01-01" });
    expect(db.calls).toEqual([]);
  });
  it("reads Kenyan phone numbers", () => {
    expect(["0712345678", "+254 712 345 678", "0112345678", "712345678"].map(normalisePhone)).toEqual(["254712345678", "254712345678", "254112345678", "254712345678"]);
    expect(["12345", "0812345678", ""].map(normalisePhone)).toEqual([null, null, null]);
  });
});
