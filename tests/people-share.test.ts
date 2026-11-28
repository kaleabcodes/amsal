import { describe, expect, it } from "vitest";
import { getPerson } from "../src/examples.ts";
import { hasPersonShare, personLink, readPersonShare } from "../src/peopleShare.ts";

const base = "https://example.test/amsal/";

describe("person links", () => {
  it("links a cast member by id and keeps only what differs from the defaults", () => {
    const link = personLink(base, getPerson("mei")!, { state: "done", mood: "neutral", material: "porcelain" });
    expect(link).toBe(`${base}?person=mei&state=done&material=porcelain#/people`);
    const read = readPersonShare(new URL(link).search);
    expect(read.definition?.id).toBe("mei");
    expect(read).toMatchObject({ state: "done", material: "porcelain" });
    expect(read.mood).toBeUndefined();
  });

  it("carries an edited person whole, and round-trips it", () => {
    const edited = { ...getPerson("selam")!, name: "Selam ሰላም", hair: { style: "shuruba" as const, color: "#3a2216", tips: "#c98a3a" } };
    const link = personLink(base, edited, { state: "idle", mood: "happy", material: "flat" });
    expect(link).toContain("pdef=");
    expect(link).not.toContain("person=");
    const read = readPersonShare(new URL(link).search);
    expect(read.definition).toEqual(edited);
    expect(read.mood).toBe("happy");
    expect(hasPersonShare(new URL(link).search)).toBe(true);
  });

  it("opens every finish", () => {
    expect(readPersonShare("?person=mei&material=fluffy").material).toBe("porcelain");
    for (const material of ["flat", "porcelain", "paper"] as const) expect(readPersonShare(`?person=mei&material=${material}`).material).toBe(material);
  });

  it("explains links it cannot open and ignores unknown values", () => {
    expect(readPersonShare("?person=nobody").problem).toContain("nobody");
    expect(readPersonShare("?pdef=%7B%22kind%22%3A%22person%22%7D").problem).toContain("isn’t valid");
    expect(readPersonShare("?person=mei&state=dancing&material=glass")).toEqual({ definition: getPerson("mei") });
    expect(hasPersonShare("?avatar=ghost")).toBe(false);
  });
});
