import { describe, it, expect } from "vitest";
import { CATALOGUE } from "./catalogue";

describe("pricing catalogue integrity", () => {
  it("covers at least six providers", () => {
    expect(new Set(CATALOGUE.map((m) => m.provider)).size).toBeGreaterThanOrEqual(6);
  });
  it("has unique ids, positive prices, a source URL and a verified date for every model", () => {
    expect(new Set(CATALOGUE.map((m) => m.id)).size).toBe(CATALOGUE.length);
    for (const m of CATALOGUE) {
      expect(m.inputPerM, m.id).toBeGreaterThan(0);
      expect(m.outputPerM, m.id).toBeGreaterThan(0);
      expect(m.sourceUrl, m.id).toMatch(/^https:\/\//);
      expect(m.verifiedOn, m.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
  it("never lets a batch or cache price exceed the normal input price", () => {
    for (const m of CATALOGUE) {
      if (m.batchInputPerM !== null) expect(m.batchInputPerM, m.id).toBeLessThanOrEqual(m.inputPerM);
      if (m.cacheReadPerM !== null) expect(m.cacheReadPerM, m.id).toBeLessThan(m.inputPerM);
    }
  });
});
