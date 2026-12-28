"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus } from "lucide-react";

import { FAQS } from "@/components/marketing/faq-data";
import { Frame, SectionHeading } from "@/components/marketing/primitives";
import { Reveal } from "@/components/marketing/reveal";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function LandingFaq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq">
      <Frame className="grid gap-12 px-4 py-20 sm:px-8 md:py-32 lg:grid-cols-[1fr_1.5fr]">
        <Reveal>
          <SectionHeading
            eyebrow="Questions"
            title="The honest answers."
            body={
              <>
                Something missing? Ask on{" "}
                <a
                  href="https://github.com/KunjShah95/EngineerOS/issues"
                  className="text-foreground underline decoration-border-default underline-offset-4 hover:decoration-brand"
                >
                  GitHub
                </a>
                . A person reads every one.
              </>
            }
          />
        </Reveal>

        <Reveal delay={0.06}>
          <ul className="divide-y divide-border-subtle border-y border-border-subtle">
            {FAQS.map((f, i) => {
              const isOpen = open === i;
              return (
                <li key={f.q}>
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`faq-${i}`}
                      onClick={() => setOpen(isOpen ? null : i)}
                      className="flex w-full items-center justify-between gap-6 py-5 text-left text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      {f.q}
                      <Plus
                        className={cn(
                          "size-4 shrink-0 text-faint transition-transform duration-200 ease-out",
                          isOpen && "rotate-45 text-brand-text"
                        )}
                        strokeWidth={1.5}
                      />
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.div
                        id={`faq-${i}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0, transition: { duration: 0.15 } }}
                        transition={{ duration: 0.2, ease: ease.out }}
                        className="overflow-hidden"
                      >
                        <p className="max-w-2xl pb-6 text-[15px] leading-relaxed text-secondary">{f.a}</p>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        </Reveal>
      </Frame>
    </section>
  );
}
