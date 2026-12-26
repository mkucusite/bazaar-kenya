import { describe, expect, it } from "vitest";
import { promotedFirst } from "./promotion";

describe("promotedFirst", () => {
  const now = new Date("2027-01-10").getTime();
  const items = [
    { id: "plain", at: 1 },
    { id: "ended", at: 2, promoted_until: "2027-01-01", promotion_amount: 9000 },
    { id: "small", at: 3, promoted_until: "2027-02-01", promotion_amount: 500 },
    { id: "big", at: 4, promoted_until: "2027-01-15", promotion_amount: 1000 },
  ];
  it("puts running promotions first by amount and forgets ended ones", () => {
    expect(promotedFirst(items, (a, b) => a.at - b.at, now).map((i) => i.id)).toEqual(["big", "small", "plain", "ended"]);
  });
});
