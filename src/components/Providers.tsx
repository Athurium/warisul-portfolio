"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import Nav from "@/components/Nav";
import BackToTop from "@/components/BackToTop";

/**
 * App-wide motion provider:
 *  - Lenis smooth scrolling wired into GSAP's ticker (+ downward speed cap)
 *  - body.reduced when the OS asks for reduced motion
 *  - boot: after fonts are ready, ScrollTrigger measurements settle and the
 *    first paint (nav + hero) is revealed via body.booted
 *  - the scroll progress bar at the top of the viewport
 */
export default function Providers({ children }: { children: React.ReactNode }) {
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    // never restore the old scroll position — pinned sections are not built
    // yet when the browser would apply it
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    if (!location.hash) window.scrollTo(0, 0);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) document.body.classList.add("reduced");

    let lenis: Lenis | null = null;
    const tick = (t: number) => lenis?.raf(t * 1000);
    const cap = () => {
      if (!lenis) return;
      // Downward speed limit: hard wheel flicks would otherwise let the
      // scroll target run far ahead and shoot through whole acts.
      const limit = window.innerHeight * 0.55;
      if (lenis.scroll - lenis.animatedScroll > limit) {
        lenis.scrollTo(lenis.animatedScroll + limit, { immediate: true });
      }
    };
    if (!reduced) {
      // syncTouch: Lenis takes over touch too; lerp 0.1 keeps it smooth,
      // touchMultiplier 1.3 dials back the mobile swipe overshoot
      lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true, syncTouch: true, touchMultiplier: 1.3 });
      (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.add(cap);
      gsap.ticker.lagSmoothing(0);
      // Lenis measures page height once — refresh the limit whenever the
      // pin spacers change the document height.
      ScrollTrigger.addEventListener("refresh", () => lenis?.resize());
    }

    // scroll progress bar
    const bar = barRef.current;
    const st = bar
      ? ScrollTrigger.create({
          start: 0,
          end: "max",
          onUpdate: (self) => {
            bar.style.width = (self.progress * 100).toFixed(2) + "%";
          },
        })
      : null;

    // boot: children (the sections) have registered their ScrollTriggers in
    // their own effects already — sort them into document order, refresh
    // with final font metrics, then reveal the first paint.
    let booted = false;
    const boot = () => {
      if (booted) return;
      booted = true;
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
      document.body.classList.add("booted");
    };
    let timer = 0;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => window.setTimeout(boot, 40));
      timer = window.setTimeout(boot, 1800); // safety net if fonts hang
    } else {
      boot();
    }

    return () => {
      window.clearTimeout(timer);
      gsap.ticker.remove(tick);
      gsap.ticker.remove(cap);
      st?.kill();
      lenis?.destroy();
      delete (window as unknown as { __lenis?: Lenis }).__lenis;
      document.body.classList.remove("booted", "reduced", "menu-open");
    };
  }, []);

  return (
    <>
      <div className="scroll-progress" aria-hidden="true">
        <span ref={barRef} />
      </div>
      <Nav />
      {children}
      <BackToTop />
    </>
  );
}
