// Shared motion helpers — small ports of the utilities the reference
// site used (SplitType char-splitting, promise typewriter, the shared
// Lenis instance, reduced-motion flag).

export const prefersReduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Split an element's text into <span class="word"> and <span class="char">
 *  wrappers (what SplitType did in the reference). Returns the spans. */
export function splitChars(el: HTMLElement): {
  chars: HTMLElement[];
  words: HTMLElement[];
} {
  const words: HTMLElement[] = [];
  const chars: HTMLElement[] = [];
  const text = el.textContent || "";
  el.textContent = "";
  for (const piece of text.split(/(\s+)/)) {
    if (!piece) continue;
    if (/^\s+$/.test(piece)) {
      el.appendChild(document.createTextNode(" "));
      continue;
    }
    const w = document.createElement("span");
    w.className = "word";
    for (const ch of piece) {
      const c = document.createElement("span");
      c.className = "char";
      c.textContent = ch;
      w.appendChild(c);
      chars.push(c);
    }
    el.appendChild(w);
    words.push(w);
  }
  return { chars, words };
}

/** Types text into an element character by character. Resolves when done. */
export function typeInto(
  el: HTMLElement,
  text: string,
  speed = 46
): Promise<void> {
  return new Promise((resolve) => {
    let i = 0;
    const step = () => {
      el.textContent = text.slice(0, i);
      if (i++ <= text.length) {
        window.setTimeout(step, speed + Math.random() * 34);
      } else {
        resolve();
      }
    };
    step();
  });
}

/** The shared Lenis instance lives on window for cross-component use
 *  (nav anchors, hero scroll cue). Set by Providers. */
export function getLenis(): { scrollTo: (target: unknown, opts?: object) => void; stop: () => void; start: () => void } | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as { __lenis?: never }).__lenis ?? null;
}

/** Scroll helper that honours reduced motion + falls back without Lenis. */
export function scrollToTarget(target: string | Element, opts?: { offset?: number; immediate?: boolean }) {
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(target, { duration: opts?.immediate ? 0 : 1.2, offset: opts?.offset, immediate: opts?.immediate });
    return;
  }
  const el = typeof target === "string" ? document.querySelector(target) : target;
  if (el) el.scrollIntoView({ behavior: prefersReduced() ? "auto" : "smooth" });
}
