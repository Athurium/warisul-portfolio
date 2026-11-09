"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import Nav from "@/components/Nav";
import BackToTop from "@/components/BackToTop";
import { setupsSettled } from "@/lib/setup";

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
    // never restore the old scroll position — the act triggers are not built
    // yet when the browser would apply it
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    if (!location.hash) window.scrollTo(0, 0);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) document.body.classList.add("reduced");
    // Phones and tablets keep native scrolling: no per-frame scroll JS and
    // no touch takeover (Lenis' syncTouch). ScrollTrigger reads the native
    // scroll, and every caller (getLenis) already falls back without Lenis.
    const touch = window.matchMedia("(hover: none) and (pointer: coarse)").matches;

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
    if (!reduced && !touch) {
      // desktop: lerp 0.1 keeps the wheel smooth
      lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
      (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.add(cap);
      gsap.ticker.lagSmoothing(0);
      // Lenis measures page height once — refresh the limit whenever a
      // ScrollTrigger refresh follows a layout change (fonts, resize).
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
      // the act triggers exist now: Nav re-lands a #section link from the URL
      window.dispatchEvent(new Event("site:booted"));
    };
    // The sections build their triggers through deferSetup (one per task),
    // so the boot also waits for that queue to drain. The 1.8s safety net
    // only covers hanging fonts — it never boots before the sections exist.
    // Fonts that were still loading keep the 40ms settle margin after
    // fonts.ready; already-loaded ones need none (a timer would also queue
    // behind the section setups and only delay the boot past the frame
    // where setup.ts hands over). The boot itself runs in the continuation of
    // setupsSettled(); the act triggers are not pinned, so nothing queues a
    // refresh of its own and this one is the only one.
    let timer = 0;
    let cancelled = false;
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : null;
    const fontsLoaded = document.fonts?.status === "loaded";
    const fontsReady = fonts
      ? Promise.race([
          fonts.then(() => (fontsLoaded ? undefined : new Promise<void>((resolve) => window.setTimeout(resolve, 40)))),
          new Promise<void>((resolve) => {
            timer = window.setTimeout(resolve, 1800);
          }),
        ])
      : Promise.resolve();
    Promise.all([fontsReady, setupsSettled()]).then(() => {
      if (!cancelled) boot();
    });
    // The 1.8s cap can fire before the fonts arrive: the boot measured with
    // fallback metrics, so measure once more with the final ones. Only when
    // the boot came first — otherwise the boot refresh already saw them.
    fonts?.then(() => {
      if (booted && !cancelled) ScrollTrigger.refresh();
    });

    return () => {
      cancelled = true;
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
