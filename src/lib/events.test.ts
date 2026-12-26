import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { eventImages, eventState, safeLink } from "./events";

const at = (iso: string) => new Date(iso).getTime();

describe("events", () => {
  it("knows whether an event is coming, on or over", () => {
    const e = { start_at: "2027-03-06T17:00:00Z", end_at: "2027-03-06T23:00:00Z" };
    expect(eventState(e, at("2027-03-06T16:59:00Z"))).toBe("upcoming");
    expect(eventState(e, at("2027-03-06T18:00:00Z"))).toBe("live");
    expect(eventState(e, at("2027-03-06T23:00:00Z"))).toBe("ended");
  });
  it("ends an event without an end time after six hours", () => {
    const e = { start_at: "2027-03-06T17:00:00Z", end_at: null };
    expect(eventState(e, at("2027-03-06T22:00:00Z"))).toBe("live");
    expect(eventState(e, at("2027-03-06T23:30:00Z"))).toBe("ended");
  });
  it("opens only web links", () => {
    expect(safeLink("meet.google.com/abc")).toBe("https://meet.google.com/abc");
    expect(safeLink("javascript:alert(1)")).toBeNull();
    expect(safeLink("  ")).toBeNull();
  });
  it("uses the cover when there is no gallery", () => {
    expect(eventImages({ gallery_images: [], cover_image: "a" })).toEqual(["a"]);
    expect(eventImages({ gallery_images: ["b", "c"], cover_image: "a" })).toEqual(["b", "c"]);
  });
});
