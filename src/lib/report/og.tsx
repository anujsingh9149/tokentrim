import { ImageResponse } from "next/og";
import { money } from "@/lib/format";
import type { PublicReport } from "./public";

export const OG_SIZE = { width: 1200, height: 630 };

/** Share-preview image. Shows only the savings figure and product name - nothing private. */
export function renderOg(report: PublicReport | null) {
  const big = report ? `${money(report.totals.monthlySavings)}/month` : "LLM cost check";
  const sub = report
    ? `could be saved on LLM spend - ${money(report.totals.annualSavings)} per year`
    : "See what your LLM bill should cost";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#14213d", color: "#ffffff", padding: 72 }}>
        <div style={{ display: "flex", fontSize: 36, fontWeight: 700, color: "#5eead4" }}>TokenTrim</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 110, fontWeight: 800, letterSpacing: -2 }}>{big}</div>
          <div style={{ display: "flex", fontSize: 40, marginTop: 12, color: "#cbd5e1" }}>{sub}</div>
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "#94a3b8" }}>Estimate from published list prices. Check yours free.</div>
      </div>
    ),
    OG_SIZE,
  );
}
