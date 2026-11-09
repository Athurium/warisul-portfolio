"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { splitChars, typeInto, prefersReduced, scrollToTarget } from "@/lib/motion";

/* The first view spells the full name; the nav brand (Nav.tsx BRAND) is
   "SM Warisul A. Rafin". During the glide "lam" collapses and a "." grows in
   (two small inline spans, scrubbed with the glide), so the big name lands on
   the brand as the same text in the same face: one motion, no crossfade
   between two strings. The h1 reads "SM Warisul Alam Rafin" to assistive tech
   (aria-label; the visual spans are aria-hidden) and in the HTML. */
const NAME_FULL = "SM Warisul Alam Rafin";
const NAME_HEAD = "SM Warisul A";
const NAME_LAM = "lam";
const NAME_TAIL = " Rafin";
const ROLE = "Chief Visionary Officer";
const WORKSHOP_URL = "https://projects.warisul.com/";
const ORG_URL = "https://orpheusit.com";
const HEADLINE = "Your idea. Your language. Your rules.";
const TYPED_LINE = " Translated into systems that scale.";
const SUBLINE = "Your business logic, engineered into enterprise systems. Owned by you. Controlled by you. No compromises. No platform dependencies.";

/* The hero is ONE section, ~1.6 screens tall, with a sticky stage (CSS).
   First view: the name + position. Scrolling is the hero's one dealt moment,
   scrubbed to the scrollbar and fully reversible:
     0 – .66   the name glides to the nav brand spot (FLIP: translate + scale)
     .08 – .42 "lam" collapses, .30 – .44 the "." grows in (Alam → A.)
     .62 – .70 hand-off: the real nav brand takes over
     0 – .22   position line and scroll cue leave
     .30 – .70 the pitch comes in (once, the first time, its headline and the
               typed line play)
   No pin: the stage is `position: sticky`. */
const FLY = 0.66;
const SWAP_AT = 0.62;
const SWAP = 0.08;
const PITCH_AT = 0.3;
const PITCH_PLAY = 0.3; // progress where the pitch is first on screen
const LIVE_AT = 0.6; // the pitch's workshop link is live from here
const LAM_AT = 0.08;
const LAM = 0.34;
const DOT_AT = 0.3;
const DOT = 0.14;

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const stage = section.querySelector<HTMLElement>(".hero__stage");
    const big = section.querySelector<HTMLElement>(".hero__namebig");
    const position = section.querySelector<HTMLElement>(".hero__position");
    const lam = section.querySelector<HTMLElement>(".hero__lam");
    const dot = section.querySelector<HTMLElement>(".hero__dot");
    const pitch = section.querySelector<HTMLElement>(".hero__pitch");
    const plain = section.querySelector<HTMLElement>(".hero__plain");
    const code = section.querySelector<HTMLElement>(".hero__code");
    const typed = section.querySelector<HTMLElement>(".hero__typed");
    const cue = section.querySelector<HTMLElement>(".scrollcue");
    const brand = document.querySelector<HTMLElement>(".brand");
    const brandText = document.querySelector<HTMLElement>(".brand__text");
    const mainnav = document.getElementById("mainnav");
    if (!stage || !big || !lam || !dot || !position || !pitch || !plain || !code || !typed || !cue || !brand || !brandText || !mainnav) return;

    // the hero's own "go": lifts the first-paint hold in globals.css (nav and
    // the pitch). The name is never held: it is painted from the first frame.
    const html = document.documentElement;
    const go = () => html.classList.add("hero-go");

    // Reduced motion: the static stack, as written (CSS shows name, position
    // and pitch one under the other; the typed line is already in the HTML).
    // The nav brand would duplicate the name above it, so it stays hidden
    // (and out of the tab order) while the name is in view: an instant swap.
    if (prefersReduced()) {
      const nameOut = () => big.getBoundingClientRect().bottom <= 64;
      mainnav.classList.toggle("is-brand", nameOut());
      const io = new IntersectionObserver(
        ([e]) => mainnav.classList.toggle("is-brand", !e.isIntersecting),
        { rootMargin: "-64px 0px 0px 0px" } // under the nav row counts as out
      );
      io.observe(big);
      go();
      return () => {
        io.disconnect();
        mainnav.classList.remove("is-brand");
      };
    }

    const { chars } = splitChars(plain);
    typed.textContent = ""; // the pitch is not on screen yet: it types when it arrives
    let played = false;
    let killed = false;
    let playTl: gsap.core.Timeline | null = null;

    const ctx = gsap.context(() => {
      gsap.set(chars, { yPercent: 120, opacity: 0, rotateX: -85, transformOrigin: "50% 100% -12px" });
      gsap.set(code, { opacity: 0 });

      /* ---- measurements (one pass, plain numbers for the tweens) ----
         The big name's end state is "SM Warisul A. Rafin": "lam" collapsed,
         the "." grown in. Layout offsets (not rects) place it, so no
         transform or entrance offset leaks in; the two spans' inline widths are
         saved and restored, so measuring never disturbs the scrubbed state. */
      const m = { lam: 0, dot: 0, dx: 0, dy: 0, s: 1 };
      const measure = () => {
        const sx = Number(gsap.getProperty(big, "scaleX")) || 1;
        const saved = [lam.style.width, dot.style.width];
        lam.style.width = "auto";
        dot.style.width = "auto";
        m.lam = lam.getBoundingClientRect().width / sx;
        m.dot = dot.getBoundingClientRect().width / sx;
        lam.style.width = "0px"; // the name as the brand spells it
        dot.style.width = m.dot + "px";
        let l = 0;
        let t = 0;
        let el: HTMLElement | null = big;
        while (el && el !== stage) {
          l += el.offsetLeft;
          t += el.offsetTop;
          el = el.offsetParent as HTMLElement | null;
        }
        const w = big.getBoundingClientRect().width / sx;
        lam.style.width = saved[0];
        dot.style.width = saved[1];
        const navY = Number(gsap.getProperty(mainnav, "y")) || 0; // nav entrance slide
        const b = brandText.getBoundingClientRect();
        m.dx = b.left - l;
        m.dy = b.top - navY - t;
        m.s = b.width / w;
      };
      measure();

      const tl = gsap.timeline({ defaults: { ease: "none" } });
      tl.fromTo(
        big,
        { x: 0, y: 0, scale: 1 },
        { x: () => m.dx, y: () => m.dy, scale: () => m.s, duration: FLY, ease: "power2.inOut" },
        0
      )
        // Alam → A.: the only layout change, on two small inline spans
        .fromTo(lam, { width: () => m.lam, opacity: 1 }, { width: 0, opacity: 0, duration: LAM, ease: "power2.inOut" }, LAM_AT)
        .fromTo(dot, { width: 0, opacity: 0 }, { width: () => m.dot, opacity: 1, duration: DOT, ease: "power2.out" }, DOT_AT)
        .fromTo(big, { opacity: 1 }, { opacity: 0, duration: SWAP }, SWAP_AT)
        .fromTo(brand, { autoAlpha: 0 }, { autoAlpha: 1, duration: SWAP }, SWAP_AT)
        .fromTo(position, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -12, duration: 0.22, ease: "power2.out" }, 0)
        .fromTo(cue, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.14 }, 0)
        .fromTo(pitch, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1 - PITCH_AT - 0.3, ease: "power3.out" }, PITCH_AT)
        .to({}, { duration: 0.001 }, 0.999); // total length 1: the end of the range is a dwell

      // the first time the pitch is on screen its headline and the typed line
      // play, once (a one-off timeline, not scrubbed)
      const playPitch = () => {
        if (played || killed) return;
        played = true;
        playTl = gsap.timeline({ defaults: { ease: "expo.out" } });
        playTl
          .to(chars, { yPercent: 0, opacity: 1, rotateX: 0, duration: 0.7, stagger: 0.014 }, 0)
          .to(code, { opacity: 1, duration: 0.4, ease: "power2.out" }, 0.35)
          .add(() => {
            if (!killed) typeInto(typed, TYPED_LINE, 55);
          }, 0.5);
      };

      const sync = (self: ScrollTrigger) => {
        // the nav's soft veil would dim the name on its last stretch; it comes
        // back with the real brand
        mainnav.classList.toggle("is-hero", self.progress < SWAP_AT + 0.02);
        // the pitch is in: its workshop link becomes clickable and tabbable
        pitch.classList.toggle("is-live", self.progress >= LIVE_AT);
        if (self.progress > PITCH_PLAY) playPitch();
      };

      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: () => "+=" + Math.max(1, section.offsetHeight - stage.offsetHeight),
        scrub: true,
        animation: tl,
        invalidateOnRefresh: true,
        onRefreshInit: measure, // before the animation is invalidated: fonts, resizes
        onUpdate: sync,
        onRefresh: sync,
        onToggle: (self) => {
          big.style.willChange = self.isActive ? "transform, opacity" : "auto";
        },
      });
    }, section);

    // wait for the display font so the first measurements are final, then
    // lift the hold on the nav (the Providers boot refresh re-measures too)
    const reveal = () => {
      if (killed) return;
      // Past the 700ms safety mark the nav is already on screen (CSS showed it)
      if (html.classList.contains("hero-late")) return;
      go();
      gsap.fromTo(mainnav, { y: -16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "expo.out", delay: 0.15 });
    };
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => window.setTimeout(reveal, 30));
    } else {
      reveal();
    }

    return () => {
      killed = true;
      playTl?.kill();
      ctx.revert();
      mainnav.classList.remove("is-hero");
      pitch.classList.remove("is-live");
      typed.textContent = TYPED_LINE;
    };
  }, []);

  return (
    <section id="hero" className="hero" aria-label="Home" ref={sectionRef}>
      <div className="hero__stage">
        {/* who: the name is the h1, the position sits right under it. Both are
            server-rendered and painted from the first frame. */}
        <div className="hero__intro">
          <h1 className="hero__name" aria-label={NAME_FULL}>
            <span className="hero__namebig" aria-hidden="true">
              {NAME_HEAD}
              <span className="hero__lam">{NAME_LAM}</span>
              <span className="hero__dot"></span>
              {NAME_TAIL}
            </span>
          </h1>
          <p className="hero__position">
            <span className="hero__status" aria-hidden="true"></span>
            <span className="hero__currently">Currently</span>{" "}
            <span className="hero__role">{ROLE}</span>{" "}
            <span className="hero__at">
              at{" "}
              <a className="hero__link" href={ORG_URL} target="_blank" rel="noopener noreferrer">
                Orpheus
                <span className="hero__arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
              ,
            </span>{" "}
            a software &amp; AI studio
          </p>
        </div>

        {/* what: the pitch takes over the same screen as the name leaves */}
        <div className="hero__pitch">
          <p className="hero__plain">{HEADLINE}</p>
          {/* The full line is server-rendered so it reads without JS; the
              effect clears it and types it when the pitch first arrives. */}
          <p className="hero__code">
            <span className="tok-comment" aria-hidden="true">
              {"//"}
            </span>
            <span className="hero__typed">{TYPED_LINE}</span>
            <span className="caret" aria-hidden="true"></span>
          </p>
          <p className="hero__sub">{SUBLINE}</p>
          {/* the workshop: the owner's own subdomain, so rel="noopener" only (his
              analytics see the referral). It rides the pitch's fade; CSS keeps it
              unreachable until the pitch is in (.is-live, set in the trigger). */}
          <a className="hero__work" href={WORKSHOP_URL} target="_blank" rel="noopener">
            Browse the workshop <span aria-hidden="true">↗</span>
          </a>
        </div>

        <button
          className="scrollcue"
          type="button"
          onClick={() => scrollToTarget("#software")}
          aria-label="Scroll to the first section"
        >
          <span className="scrollcue__glyph">Scroll</span>
          <span className="scrollcue__line" aria-hidden="true"></span>
        </button>
      </div>
    </section>
  );
}
