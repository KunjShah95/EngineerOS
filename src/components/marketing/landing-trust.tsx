import { Frame, SectionHeading } from "@/components/marketing/primitives";
import { Reveal } from "@/components/marketing/reveal";

/**
 * Objections, answered as product rules. Each one is enforced in code, which
 * is why the copy can be this flat.
 */
const RULES = [
  {
    k: "Cited or silent",
    title: "Every answer opens into its sources.",
    body: "You see which passage was retrieved, whether it matched by meaning or by keyword, its score, and the exact quoted chunk. Notes it couldn't reconstruct are named, not papered over.",
  },
  {
    k: "Your database",
    title: "Your data stays in your Supabase project.",
    body: "Notes and tasks live in your own Postgres, behind row-level security. Export any time, or self-host the whole thing and pay us nothing.",
  },
  {
    k: "Your key",
    title: "Bring your own AI key and the limit is gone.",
    body: "Nine providers, from OpenAI and Anthropic to Groq and OpenRouter. With your key, assistant usage is billed to you once, never metered twice. With no key, search falls back to local keyword ranking.",
  },
];

export function LandingTrust() {
  return (
    <section>
      <Frame className="px-4 py-20 sm:px-8 md:py-28">
        <Reveal>
          <SectionHeading
            eyebrow="No black box"
            title={
              <>
                A confident wrong answer is worse than none.{" "}
                <em className="font-light text-brand-text italic">So it shows its work.</em>
              </>
            }
          />
        </Reveal>
        <div className="mt-14 grid gap-px overflow-hidden rounded-2xl bg-border-subtle shadow-frame md:grid-cols-3">
          {RULES.map((r, i) => (
            <Reveal key={r.k} delay={i * 0.06} className="h-full">
              <div className="h-full bg-base p-7">
                <p className="font-mono text-[11px] tracking-wider text-brand-text uppercase">{r.k}</p>
                <h3 className="mt-4 text-lg leading-snug font-medium text-foreground">{r.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-secondary">{r.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Frame>
    </section>
  );
}
