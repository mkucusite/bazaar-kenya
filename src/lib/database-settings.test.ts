import { expect, it } from "vitest";
import { DATABASE, pickDatabase } from "./database-settings";

const key = (ref: string) => `h.${btoa(JSON.stringify({ ref }))}.s`;

it("ignores old, missing or mismatched database settings", () => {
  expect(pickDatabase()).toBe(DATABASE);
  expect(pickDatabase("https://ygwtyyitntauqdghykuf.supabase.co", key("ygwtyyitntauqdghykuf"))).toBe(DATABASE);
  expect(pickDatabase(DATABASE.url, key("ygwtyyitntauqdghykuf"))).toBe(DATABASE);
  expect(pickDatabase("https://another.supabase.co", key("another")).url).toBe("https://another.supabase.co");
  expect(DATABASE.url).toContain(DATABASE.id);
});
