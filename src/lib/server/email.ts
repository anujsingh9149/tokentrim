import "server-only";
import { Resend } from "resend";
import { money } from "@/lib/format";

/** Returns true if sent. Never throws: a failed email must not lose the lead. */
export async function sendReportEmail(to: string, reportUrl: string | null, monthlySavings: number | null): Promise<boolean> {
  const key = process.env.RESEND_API_KEY, from = process.env.RESEND_FROM_EMAIL;
  if (!key || !from) return false;
  try {
    const subject = reportUrl ? "Your TokenTrim savings report" : "You're on the TokenTrim price-drop list";
    const body = reportUrl
      ? `<p>Thanks for using TokenTrim.</p><p>Your report${monthlySavings !== null ? ` (estimated savings ${money(monthlySavings)}/month)` : ""} is saved here:</p><p><a href="${reportUrl}">${reportUrl}</a></p><p>Anyone with this link can see the models, volumes and savings, but never your email or company.</p>`
      : `<p>Thanks! We will email you when prices change in a way that matters for your stack.</p>`;
    const { error } = await new Resend(key).emails.send({ from, to, subject, html: body });
    return !error;
  } catch {
    return false;
  }
}
