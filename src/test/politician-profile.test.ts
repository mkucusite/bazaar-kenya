import { describe, expect, it } from "vitest";
import politicians from "@/data/politicians.json";
import { SEATS, getAccuratePoliticianProfile, normalisePosition, realPhoto } from "@/lib/politician-profile";

describe("politician profiles", () => {
  it("gives one name to each seat", () => {
    expect(normalisePosition("Member of Parliament")).toBe("MP");
    expect(normalisePosition("Women Representative")).toBe("Woman Rep");
    expect(normalisePosition("Woman Representative")).toBe("Woman Rep");
    expect(normalisePosition("Constituency")).toBe("");
    expect(normalisePosition(undefined)).toBe("");
  });

  it("only shows photos that belong to the person", () => {
    const wiki = "https://upload.wikimedia.org/wikipedia/commons/3/3e/Raila_Amolo_Odinga_2009_%28cropped%29.jpg";
    expect(realPhoto("Raila Amolo Odinga", wiki)).toBe(wiki);
    expect(realPhoto("Oburu Odinga", wiki)).toBeNull();
    expect(realPhoto("Jane Doe", "https://upload.wikimedia.org/wikipedia/commons/4/49/Flag_of_Kenya.svg")).toBeNull();
    expect(realPhoto("Jane Doe", "https://ui-avatars.com/api/?name=Jane")).toBeNull();
    expect(realPhoto("Jane Doe", "https://www.parliament.go.ke/x.jpg")).toBe("https://www.parliament.go.ke/x.jpg");
  });

  it("has people for every seat the site links to", () => {
    const found = new Set((politicians as any[]).map((p) => getAccuratePoliticianProfile(p).position));
    for (const seat of SEATS) expect(found.has(seat)).toBe(true);
  });
});
