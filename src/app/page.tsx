import Link from "next/link";

const FAQ = [
  { q: "Is my data stored?", a: "Right now the calculator runs entirely in your browser and keeps your entries in local storage on your own device so a reload does not lose them. Nothing is sent to a server when you calculate. The optional plain-English box is the exception: if you use it, your text goes to our server and OpenAI to extract numbers, and is not stored. If you save a report, its numbers are stored behind a public link, and your email stays private." },
  { q: "How accurate is this?", a: "Costs come from published list prices that we check against each provider's official pricing page, and the date is recorded for every model. Savings depend on assumptions such as cache hit rate and routing split, which are shown on every result. Real bills vary with your actual traffic." },
  { q: "Do you use AI to calculate savings?", a: "No. Every price and every saving comes from plain, tested code. Keeping AI out of the maths is deliberate, so the same input always gives the same answer." },
  { q: "Will switching models hurt my quality?", a: "Recommendations only include models whose quality tier meets the requirement you pick for that task. Tiers are a starting point, not a guarantee, so always test a cheaper model on your own data before switching." },
  { q: "Who is Meterline?", a: "Meterline is a fictional company created for this assignment. It is described as selling committed-use API capacity; the 20% discount shown is an assumption, not a real offer." },
];

const STEPS = [
  { t: "Describe your workloads", d: "Pick your provider and model, then enter volume, token sizes, task type and how much can be cached or batched." },
  { t: "See your real cost", d: "We price your current setup from official per-token prices." },
  { t: "Get the savings plan", d: "Cheaper eligible models, caching, batch and routing, each counted once, with the steps shown." },
];

const FEATURES = [
  ["Six providers", "OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek and hosted open-weight models."],
  ["No double-counting", "Levers are applied in a fixed order so a saving is never counted twice."],
  ["Honest results", "If your setup is already efficient we say so instead of inventing savings."],
  ["Every price sourced", "Each model links to its official pricing page with the date we checked."],
];

export default function Home() {
  return (
    <>
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5">
        <span className="text-xl font-bold tracking-tight">TokenTrim</span>
        <nav aria-label="Main" className="flex gap-5 text-sm">
          <a href="#how" className="underline-offset-4 hover:underline">How it works</a>
          <a href="#faq" className="underline-offset-4 hover:underline">FAQ</a>
          <Link href="/privacy" className="underline-offset-4 hover:underline">Privacy</Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto w-full max-w-5xl px-4 pb-16 pt-10 sm:pt-20">
          <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">Find out what your LLM bill should cost.</h1>
          <p className="mt-5 max-w-2xl text-lg text-muted">
            Enter your models and volumes. Get a deterministic breakdown of cheaper models, caching, batch and routing savings in seconds. No login.
          </p>
          <Link href="/calculator" className="mt-8 inline-block rounded-xl bg-accent-strong px-7 py-4 text-lg font-semibold text-white hover:bg-teal-900">
            Calculate my savings
          </Link>
          <p className="mt-3 text-sm text-muted">Free. Works without an account.</p>
        </section>

        <section aria-labelledby="example" className="border-y border-line bg-white">
          <div className="mx-auto w-full max-w-5xl px-4 py-14">
            <h2 id="example" className="text-2xl font-bold tracking-tight">Example: a support bot and a nightly tagging job</h2>
            <p className="mt-2 text-sm text-muted">Illustrative only. Open the calculator and use &quot;Fill with an example&quot; to see the real numbers.</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[["Most-used lever", "Model downgrade"], ["Then", "Batch pricing"], ["Then", "Prompt caching"]].map(([a, b]) => (
                <div key={b} className="rounded-2xl border border-line bg-background p-5"><p className="text-sm text-muted">{a}</p><p className="mt-1 text-xl font-bold">{b}</p></div>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="mx-auto w-full max-w-5xl px-4 py-16">
          <h2 className="text-2xl font-bold tracking-tight">How it works</h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.t} className="rounded-2xl border border-line bg-card p-5">
                <span className="text-sm font-semibold text-accent-strong">Step {i + 1}</span>
                <h3 className="mt-1 text-lg font-semibold">{s.t}</h3>
                <p className="mt-2 text-muted">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto w-full max-w-5xl px-4 pb-16">
          <h2 className="text-2xl font-bold tracking-tight">Built to be trusted</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {FEATURES.map(([t, d]) => (
              <div key={t} className="rounded-2xl border border-line bg-card p-5"><h3 className="font-semibold">{t}</h3><p className="mt-1 text-muted">{d}</p></div>
            ))}
          </div>
          <p className="mt-6 rounded-2xl bg-teal-50 p-5 text-foreground">
            <strong>Privacy and accuracy:</strong> your entries stay in your browser unless you use the optional plain-English box. Results use published list prices and clearly stated assumptions, so treat them as a well-reasoned estimate, not a quote.
          </p>
        </section>

        <section id="faq" className="mx-auto w-full max-w-3xl px-4 pb-20">
          <h2 className="text-2xl font-bold tracking-tight">Questions</h2>
          <div className="mt-6 divide-y divide-line rounded-2xl border border-line bg-card">
            {FAQ.map((f) => (
              <details key={f.q} className="group p-5">
                <summary className="cursor-pointer font-semibold">{f.q}</summary>
                <p className="mt-2 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted">
          <p>TokenTrim is a take-home project. Meterline is a fictional company.</p>
          <Link href="/privacy" className="underline">Privacy</Link>
        </div>
      </footer>
    </>
  );
}
