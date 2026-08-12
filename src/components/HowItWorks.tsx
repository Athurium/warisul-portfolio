"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { prefersReduced } from "@/lib/motion";

/* Three stacked sticky panels — the stacking itself is pure CSS
   (position: sticky); GSAP only adds the depth: a panel's content
   dims and lifts while the next panel slides over it. */
const PANELS = [
  {
    num: "01",
    h: "It starts with a conversation.",
    p: "Tell me what you have in mind. That is all it takes to begin.",
    variant: 1,
  },
  {
    num: "02",
    h: "I shape it into something solid.",
    p: "Your world, your words, your way of thinking. I just speak the machine's language.",
    variant: 2,
  },
  {
    num: "03",
    h: "Built to delight.",
    p: "Software, website or app: finished, reliable, a joy to use.",
    variant: 3,
  },
];

export default function HowItWorks() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReduced()) return;

    const ctx = gsap.context(() => {
      const panels = gsap.utils.toArray<HTMLElement>(".stack__panel", section);
      if (panels.length < 2) return;
      panels.forEach((panel, i) => {
        if (i === panels.length - 1) return;
        const inner = panel.querySelector(".stack__inner");
        gsap.to(inner, {
          opacity: 0.2,
          y: -60,
          ease: "none",
          scrollTrigger: {
            trigger: panels[i + 1],
            start: "top bottom",
            end: "top top",
            scrub: true,
          },
        });
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section id="ablauf" className="stack" aria-label="How it works" ref={sectionRef}>
      {PANELS.map((p) => (
        <article key={p.num} className={`stack__panel stack__panel--${p.variant}`}>
          <div className="stack__inner">
            <span className="stack__num">{p.num}</span>
            <h2 className="stack__h">{p.h}</h2>
            <p className="stack__p">{p.p}</p>
          </div>
        </article>
      ))}
    </section>
  );
}
