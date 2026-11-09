"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { getLenis, prefersReduced } from "@/lib/motion";

const FADE_MS = 180; // content fades out before the skip
const GLIDE_MS = 1000; // the visible glide back to the top

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

type LenisLike = {
  scrollTo: (target: number, opts?: object) => void;
};

/** Floating "back to top" button, bottom right. Appears once the hero has
 *  scrolled out of view.
 *
 *  The way up is a glide, but a straight smooth scroll would drag the page
 *  back through every pinned act (tens of thousands of px of scrubbed
 *  animation). So from deep in the page it fades the content out, skips
 *  instantly to the end of the hero (above every pinned act), fades back
 *  in and glides the last screen up to the top. Close to the top it simply
 *  glides. Reduced motion: an instant jump, as before. */
export default function BackToTop() {
  const btnRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const btn = btnRef.current;
    if (!btn) return;
    // a plain position check: a start/end range would switch off at the very
    // bottom (ScrollTrigger's end is exclusive), right where it's needed most
    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => btn.classList.toggle("is-shown", self.scroll() > window.innerHeight),
    });
    return () => {
      st.kill();
      cancelRef.current?.();
    };
  }, []);

  const toTop = () => {
    // the button hides at the top — hand keyboard focus to the start of the page
    document.querySelector<HTMLElement>(".brand")?.focus({ preventScroll: true });
    cancelRef.current?.();

    const lenis = getLenis() as LenisLike | null;
    const jump = (y: number) => {
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo({ top: y, behavior: "auto" });
    };

    if (prefersReduced()) {
      jump(0);
      return;
    }

    const root = document.documentElement;
    const timers: number[] = [];
    let raf = 0;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      timers.forEach((t) => window.clearTimeout(t));
      cancelAnimationFrame(raf);
      root.classList.remove("totop-run", "totop-out");
      removeEventListener("wheel", finish);
      removeEventListener("touchstart", finish);
      removeEventListener("keydown", finish);
      cancelRef.current = null;
    };
    cancelRef.current = finish;

    // the user taking over (wheel, touch, keys) ends the glide where it is
    const listenForTakeover = () => {
      addEventListener("wheel", finish, { passive: true });
      addEventListener("touchstart", finish, { passive: true });
      addEventListener("keydown", finish);
    };

    const glide = () => {
      if (lenis) {
        lenis.scrollTo(0, {
          duration: GLIDE_MS / 1000,
          easing: easeInOutCubic,
          force: true,
          onComplete: finish,
        });
        return;
      }
      // native scroll (phones): a rAF tween, so the duration and the curve
      // are the same on every browser
      const from = window.scrollY;
      const t0 = performance.now();
      const step = (now: number) => {
        if (done) return;
        const t = Math.min(1, (now - t0) / GLIDE_MS);
        window.scrollTo({ top: Math.round(from * (1 - easeInOutCubic(t))), behavior: "auto" });
        if (t < 1) raf = requestAnimationFrame(step);
        else finish();
      };
      raf = requestAnimationFrame(step);
    };

    // the skip lands at the end of the hero: above every pinned act, so
    // the glide from there scrolls one plain screen and scrubs nothing
    const hero = document.getElementById("hero");
    const landing = hero ? hero.offsetTop + hero.offsetHeight : window.innerHeight;

    // listening from the very start, so a wheel or touch during the fade
    // cancels the pending skip instead of being overridden by it
    listenForTakeover();
    // safety net: a glide interrupted by something else (the menu stopping
    // Lenis, a nav jump) never completes, so it would never clean up
    timers.push(window.setTimeout(finish, FADE_MS + GLIDE_MS + 400));

    if (window.scrollY <= landing * 1.5) {
      glide();
      return;
    }

    root.classList.add("totop-run", "totop-out");
    timers.push(
      window.setTimeout(() => {
        jump(landing);
        // every scrubbed timeline is still catching up from its deep-page
        // progress (scrub lag); finish them all so nothing rewinds in view.
        // update() first: a native scrollTo reports its scroll event a frame
        // late, so the triggers must read the new position right now
        ScrollTrigger.update();
        ScrollTrigger.getAll().forEach((st) => {
          // only scrubbed triggers have a catch-up tween; the others return
          // a non-tween value here
          const tween = st.getTween() as unknown as { progress?: (p: number) => unknown } | undefined;
          if (tween && typeof tween.progress === "function") tween.progress(1);
          // the catch-up tween may still aim at the old deep position: put
          // the animation exactly where the new scroll position says
          st.animation?.progress(st.progress);
        });
        // let the sticky stages and scrubs settle on the new position before showing the page
        raf = requestAnimationFrame(() => {
          root.classList.remove("totop-out");
          glide();
        });
      }, FADE_MS)
    );
  };

  return (
    <button ref={btnRef} className="totop" type="button" onClick={toTop} aria-label="Back to top">
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M10 15.5V4.5M5 9.5l5-5 5 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
