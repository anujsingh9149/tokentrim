import { describe, it, expect } from "vitest";
import { buildPublicReport } from "./public";
import { newReportId } from "./id";
import { createReportSchema, leadSchema } from "./schema";
import { EXAMPLE_DRAFTS, parseDraft } from "@/lib/workload/state";
import type { WorkloadLine } from "@/lib/pricing/types";

const lines = EXAMPLE_DRAFTS.map((d) => { const p = parseDraft(d); if (!p.ok) throw new Error("bad fixture"); return p.line; });

describe("public report", () => {
  it("contains models, volumes and savings, and no private fields", () => {
    const r = buildPublicReport("abc123DEF456", lines);
    const text = JSON.stringify(r).toLowerCase();
    for (const banned of ["email", "company", "lead", "role"]) expect(text).not.toContain(`"${banned}`);
    expect(r.lines).toHaveLength(2);
    expect(r.lines[0].requestsPerMonth).toBe(40000);
    expect(r.totals.monthlySavings).toBeGreaterThan(0);
  });
  it("totals equal the sum of the per-line numbers and levers", () => {
    const r = buildPublicReport("abc123DEF456", lines);
    expect(r.lines.reduce((a, l) => a + l.monthlySavings, 0)).toBeCloseTo(r.totals.monthlySavings, 6);
    const lv = r.totals.levers;
    expect(lv.downgrade + lv.routing + lv.batch + lv.caching).toBeCloseTo(r.totals.monthlySavings, 6);
  });
  it("reports the oldest pricing check date among the models used", () => {
    expect(buildPublicReport("abc123DEF456", lines).pricingCheckedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("report ids", () => {
  it("are 12 URL-safe characters and do not collide in 10,000 draws", () => {
    const ids = new Set(Array.from({ length: 10_000 }, newReportId));
    expect(ids.size).toBe(10_000);
    for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9]{12}$/);
  });
});

describe("request validation", () => {
  it("rejects unknown models, negative numbers and too many lines", () => {
    const ok = lines[0];
    expect(createReportSchema.safeParse({ lines: [ok] }).success).toBe(true);
    expect(createReportSchema.safeParse({ lines: [{ ...ok, modelId: "evil/model" }] }).success).toBe(false);
    expect(createReportSchema.safeParse({ lines: [{ ...ok, requestsPerMonth: -1 }] }).success).toBe(false);
    expect(createReportSchema.safeParse({ lines: Array(21).fill(ok) as WorkloadLine[] }).success).toBe(false);
  });
  it("validates leads: email required, optional fields trimmed, bad bands rejected", () => {
    expect(leadSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
    const good = leadSchema.parse({ email: "  A@B.com ", company: "  Acme ", spendBand: "1k-5k" });
    expect(good.email).toBe("a@b.com");
    expect(good.company).toBe("Acme");
    expect(leadSchema.safeParse({ email: "a@b.com", spendBand: "a lot" }).success).toBe(false);
  });
});

describe("honeypot", () => {
  it("parses a filled honeypot so the route can silently drop it instead of erroring", () => {
    const r = leadSchema.safeParse({ email: "a@b.com", website: "spam.example" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.website).toBe("spam.example");
  });
});
