import { describe, expect, it } from "vitest";
import { descriptionToText, type DirectoryProfile } from "./directory";
import { listingSchema } from "./listing-schema";

const p = (over: Partial<DirectoryProfile>) => ({ kind: "hotel", name: "Lodge", description: "<p>Near the lake</p>", county: "Nakuru", details: {}, ...over }) as DirectoryProfile;

describe("listingSchema", () => {
  it("calls a hotel a lodging business, not a person", () => {
    const s: any = listingSchema(p({}), "u");
    expect(s["@type"]).toBe("LodgingBusiness");
    expect(s.description).toBe("Near the lake");
  });
  it("uses Google's names for job types", () => {
    const s: any = listingSchema(p({ kind: "job", details: { job_type: "Part-time" } }), "u");
    expect([s["@type"], s.employmentType]).toEqual(["JobPosting", "PART_TIME"]);
  });
});

describe("descriptionToText", () => {
  it("turns stored markup back into plain lines and drops scripts", () => {
    expect(descriptionToText("<p>One<br />two</p><p>Three &amp; four</p><script>alert(1)</script>")).toBe("One\ntwo\n\nThree & four");
  });
});
