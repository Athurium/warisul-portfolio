"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { getLenis } from "@/lib/motion";

/** Floating "back to top" button, bottom right. Appears once the hero has
 *  scrolled out of view. The jump is immediate, like the nav anchors: a
 *  smooth scroll would scrub every pinned act backwards on the way up. */
export default function BackToTop() {
  const btnRef = useRef<HTMLButtonElement>(null);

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
    return () => st.kill();
  }, []);

  const toTop = () => {
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(0, { immediate: true });
    else window.scrollTo({ top: 0, behavior: "auto" });
    // the button hides at the top — hand keyboard focus to the start of the page
    document.querySelector<HTMLElement>(".brand")?.focus({ preventScroll: true });
  };

  return (
    <button ref={btnRef} className="totop" type="button" onClick={toTop} aria-label="Back to top">
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M10 15.5V4.5M5 9.5l5-5 5 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
