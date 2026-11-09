import { ScrollTrigger } from "@/lib/gsap";

/**
 * Staggered section setup.
 *
 * Every below-the-fold section builds its GSAP timelines and ScrollTriggers
 * in a useEffect. React runs all of those effects in one task, which on a
 * mid-range phone is a single ~700ms main-thread block right after hydration
 * (most of the page's Total Blocking Time).
 *
 * deferSetup() queues a section's setup instead, and the queue runs one
 * setup per task, in the order the effects registered (= document order, so
 * the triggers are still created top to bottom). Nothing is lazy: every
 * section is built a few frames after hydration, long before it can be
 * scrolled to. Providers waits for setupsSettled() before its
 * ScrollTrigger.sort() + refresh(), so the boot sees the same set of
 * triggers as before. The act triggers are not pinned (their stage is
 * `position: sticky`), so creating one queues no refresh of its own: the
 * boot refresh is the only one and the queue simply settles when it is empty.
 *
 * Assumption: setupsSettled() only knows about sections that have called
 * deferSetup() by the time the queue first drains, i.e. every deferred
 * section must mount in the same React commit as Providers (their effects
 * run before Providers' own). A section that mounts later (next/dynamic,
 * Suspense, route change) would be missed by the boot and would have to
 * trigger its own ScrollTrigger refresh once it is built.
 */

type Cleanup = void | (() => void);

const jobs: Array<() => void> = [];
let pumping = false;
let waiters: Array<() => void> = [];

function pump() {
  try {
    jobs.shift()?.();
  } finally {
    if (jobs.length > 0) {
      // yield to the browser between sections: input, paint, other tasks
      window.setTimeout(pump, 0);
    } else {
      pumping = false;
      const done = waiters;
      waiters = [];
      done.forEach((resolve) => resolve());
    }
  }
}

/** onRefresh for an un-pinned, scrubbed act timeline. On refresh ScrollTrigger
 *  only walks an animation start → end → start when the trigger is pinned (it
 *  has to measure the pin that way). With `invalidateOnRefresh` and no pin the
 *  tweens are reverted and only each tween's own time 0 is re-rendered, so a
 *  later from()/fromTo() tween — a staggered one renders just its first
 *  target — never gets its start state back and shows the CSS default until
 *  the playhead reaches it. Do the same walk here, then invalidate softly (as
 *  ScrollTrigger does) so start/end values that depend on layout state the
 *  scrub itself creates — function-based ones — are read when the playhead
 *  really gets there, not during this event-less walk. Then put the playhead
 *  back. */
export function primeTimeline(self: ScrollTrigger) {
  const tl = self.animation;
  if (!tl) return;
  const p = tl.totalProgress();
  tl.render(tl.duration(), true, true);
  tl.render(0, true, true);
  // the typings omit invalidate()'s `soft` flag
  (tl as unknown as { invalidate(soft: boolean): unknown }).invalidate(true);
  tl.totalProgress(p, true);
}

/** Queue a section's setup; returns the effect cleanup. Use as
 *  `useEffect(() => deferSetup(() => { …; return cleanup; }), [])`. */
export function deferSetup(setup: () => Cleanup): () => void {
  let cleanup: Cleanup;
  let cancelled = false;
  jobs.push(() => {
    if (!cancelled) cleanup = setup();
  });
  if (!pumping) {
    pumping = true;
    window.setTimeout(pump, 0);
  }
  return () => {
    cancelled = true;
    if (typeof cleanup === "function") cleanup();
  };
}

/** Resolves once every queued setup has run. */
export function setupsSettled(): Promise<void> {
  if (!pumping && jobs.length === 0) return Promise.resolve();
  return new Promise((resolve) => waiters.push(resolve));
}
