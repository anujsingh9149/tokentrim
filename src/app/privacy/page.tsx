import Link from "next/link";

export const metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12">
      <Link href="/" className="text-sm text-accent-strong underline">Back to TokenTrim</Link>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">Privacy</h1>
      <p className="mt-4">This page describes what the product does today. It will be updated whenever a feature that handles data is added.</p>
      <h2 className="mt-6 text-xl font-semibold">What happens to your inputs</h2>
      <p className="mt-2 text-muted">
        The workload form and the savings calculation run in your browser. Your entries are saved in your browser&apos;s local storage so a reload does not erase them. They are not sent to a server, and there are no accounts. You can clear them at any time by clearing site data in your browser.
      </p>
      <h2 className="mt-6 text-xl font-semibold">The plain-English box</h2>
      <p className="mt-2 text-muted">
        Only if you press &quot;Fill the form from my description&quot;, the text you typed is sent to our server and then to OpenAI so it can extract workload numbers. We do not store the text. To limit abuse we keep a one-way hash of your IP address (not the address itself) with request counts for rate limiting, and a daily total of AI spend.
      </p>
      <h2 className="mt-6 text-xl font-semibold">Saving a report</h2>
      <p className="mt-2 text-muted">
        If you choose to save a report, we store the workloads you entered (models, volumes, token sizes) and the calculated savings, and give them a public link. Anyone with the link can see those numbers. If you also give an email address, we store it with any company, role and spend band you add, in a separate private table that the public page never reads. We use it to email you the link (through Resend) and, for price-drop sign-ups, to tell you about price changes. To have your data removed, reply to the email we sent you.
      </p>
      <h2 className="mt-6 text-xl font-semibold">Accuracy</h2>
      <p className="mt-2 text-muted">
        Savings are estimates based on published list prices and stated assumptions. They are not a quote or financial advice.
      </p>
    </main>
  );
}
