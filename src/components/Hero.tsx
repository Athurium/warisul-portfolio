"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { splitChars, typeInto, prefersReduced, scrollToTarget } from "@/lib/motion";

const HEADLINE = "Your idea. Your language. Your rules.";
const TYPED_LINE = " Translated into systems that scale.";
const SUBLINE = "Your business logic, engineered into enterprise systems. Owned by you. Controlled by you. No compromises. No platform dependencies.";

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const plain = section.querySelector<HTMLElement>(".hero__plain");
    const code = section.querySelector<HTMLElement>(".hero__code");
    const typed = section.querySelector<HTMLElement>(".hero__typed");
    const sub = section.querySelector<HTMLElement>(".hero__sub");
    const work = section.querySelector<HTMLElement>(".hero__work");
    const cue = document.querySelector<HTMLElement>(".scrollcue");
    if (!plain || !code || !typed) return;

    const { chars } = splitChars(plain);
    const reduced = prefersReduced();

    if (reduced) {
      typed.textContent = TYPED_LINE;
      gsap.set([code], { opacity: 1 });
      gsap.set(cue, { opacity: 0.8 });
      return;
    }

    let killed = false;
    let ctx: gsap.Context | null = null;

    const start = () => {
      if (killed) return;
      ctx = gsap.context(() => {
        gsap.set(code, { opacity: 0 });
        gsap.set(cue, { opacity: 0 });
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        const mainnav = document.querySelector(".mainnav");
        if (mainnav) tl.from(mainnav, { y: -16, opacity: 0, duration: 0.9 }, 0.15);
        tl.from(
            chars,
            {
              yPercent: 120,
              opacity: 0,
              rotateX: -85,
              transformOrigin: "50% 100% -12px",
              duration: 0.95,
              stagger: 0.02,
            },
            0.25
          )
          .to(code, { opacity: 1, duration: 0.5 }, "-=0.25")
          .add(() => {
            // the machine answers
            typeInto(typed, TYPED_LINE, 55).then(() => {
              if (killed) return;
              const fade = [sub, work].filter(Boolean) as HTMLElement[];
              if (fade.length) gsap.to(fade, { opacity: 1, duration: 0.9, ease: "power2.out" });
              gsap.to(cue, { opacity: 1, duration: 0.8, ease: "power2.out" });
            });
          }, "-=0.1");
      }, section);
    };

    // wait for the display font so char measurements are final
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => window.setTimeout(start, 30));
    } else {
      start();
    }

    return () => {
      killed = true;
      ctx?.revert();
    };
  }, []);

  return (
    <section id="hero" className="hero" aria-label="Home" ref={sectionRef}>
      <div className="hero__inner">
        <h1 className="hero__plain">{HEADLINE}</h1>
        <p className="hero__code" aria-label={`//${TYPED_LINE}`}>
          <span className="tok-comment">{"//"}</span>
          <span className="hero__typed"></span>
          <span className="caret" aria-hidden="true"></span>
        </p>
        <p className="hero__sub">{SUBLINE}</p>
        <a
          className="hero__work"
          href="https://projects.warisul.com/"
          target="_blank"
          rel="noreferrer"
        >
          Browse the projects — past &amp; ongoing <span aria-hidden="true">↗</span>
        </a>
      </div>

      <button
        className="scrollcue"
        type="button"
        onClick={() => scrollToTarget("#akt4")}
        aria-label="Scroll to the first section"
      >
        <span className="scrollcue__glyph">Scroll</span>
        <span className="scrollcue__line" aria-hidden="true"></span>
      </button>
    </section>
  );
}
