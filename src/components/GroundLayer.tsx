"use client";

import { useEffect, useRef } from "react";

/**
 * The page's ground: a huge off-centre "horizon" arc, fixed behind everything,
 * rendered as a static dither (stipple) — printed halftone on paper, embers
 * on ink. Two layers that look the same on purpose:
 *
 *  1. `.hz--css`  pure CSS (Bayer-dithered rings, globals.css). Server-
 *     rendered, painted with the first frame, and the whole ground when JS
 *     is off or the painter bails out.
 *  2. `.hz--cv`   this canvas. Painted ONCE after load, in an idle callback,
 *     time-sliced so no task runs long; a hash-stipple version of the same
 *     arc (same geometry, same colours, same falloff) that cross-fades over
 *     the CSS layer. Never animated: it repaints only on a theme switch
 *     (synchronously, so the swap is atomic) or a real width change.
 *
 * One source of truth for colour and geometry: the `--h-*` custom properties
 * in globals.css (colour recipes are color-mix() of --accent/--ochre/--bg/
 * --fg). Custom properties resolve lazily, so the painter reads them through
 * a probe element's computed `color` and a 1×1 canvas.
 *
 * The crest line itself (`.hz--rim`) is a third, CSS-only element on top of
 * both: a smooth anti-aliased arc that is identical before and after the
 * hand-over. The dither only draws the body and the dust.
 *
 * The falloff curves below must match the generated CSS rings: run
 * `node scripts/ground/gen-horizon.mjs --check` (see scripts/ground/README.md).
 */

const CELL = 2; // css px per dither cell
const DIN = 1800; // how far the body reaches inside the arc (css px)
const DOUT = 900; // how far the dust drifts outside (css px)
const SLICE_MS = 6; // time-slice budget while painting after load
const SEED = 7;
const MAX_CELLS = 1_400_000; // safety cap on the bitmap (about 2800×1000 css px)

// fill probability inside the arc / dust probability outside, by distance
// from the rim in css px. Three exponential bands (short / mid / long); the
// body is softly saturated (1 - e^-x, see TI below) so it never goes solid.
const inside = (d: number) =>
  0.55 * Math.exp(-d / 14) + 0.4 * Math.exp(-d / 120) + 0.3 * Math.exp(-d / 600);
const outside = (d: number) =>
  0.3 * Math.exp(-d / 16) + 0.07 * Math.exp(-d / 100) + 0.005 * Math.exp(-d / 500);

function hash(x: number, y: number, s: number): number {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
}

type Tokens = {
  hi: number;
  mid: number;
  lo: number;
  dust: number;
  k: number;
  kd: number;
  cx: number;
  cy: number;
  r: number;
};

const TOKEN_COLORS = ["hi", "mid", "lo", "dust"] as const; // the rim is pure CSS (.hz--rim)

/** Resolve the `--h-*` tokens for the current theme into packed ABGR pixels. */
function readTokens(probe: HTMLElement, px: CanvasRenderingContext2D): Tokens | null {
  const root = getComputedStyle(document.documentElement);
  const num = (name: string) => parseFloat(root.getPropertyValue(name));
  const t = {
    k: num("--h-k"),
    kd: num("--h-kd"),
    cx: num("--h-cx"),
    cy: num("--h-cy"),
    r: num("--h-r"),
  } as Tokens;
  if ([t.k, t.kd, t.cx, t.cy, t.r].some((v) => Number.isNaN(v))) return null;
  for (const name of TOKEN_COLORS) {
    probe.style.color = `var(--h-${name})`;
    const css = getComputedStyle(probe).color;
    px.clearRect(0, 0, 1, 1);
    px.fillStyle = "#000";
    px.fillStyle = css; // any CSS colour syntax the browser itself produced
    px.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = px.getImageData(0, 0, 1, 1).data;
    if (a === 0) return null; // token did not resolve (no color-mix support)
    t[name] = (((a << 24) | (b << 16) | (g << 8) | r) >>> 0) as number;
  }
  return t;
}

type Job = { cw: number; ch: number; img: ImageData; step: (budgetMs: number) => boolean };

/** Prepare one paint. `step(budget)` draws until the budget is spent and
 *  returns true once the bitmap is complete. */
function makeJob(w: number, h: number, t: Tokens): Job | null {
  const cw = Math.ceil(w / CELL);
  const ch = Math.ceil(h / CELL);
  if (cw < 1 || ch < 1 || cw * ch > MAX_CELLS) return null;
  const img = new ImageData(cw, ch);
  const px = new Uint32Array(img.data.buffer);

  // circle centre / radius: offsets from the bottom-right corner, in vw
  const unit = w / 100 / CELL; // cells per vw
  const R = t.r * unit;
  const cx = cw + t.cx * unit;
  const cy = ch + t.cy * unit;

  // lookup tables by whole-cell distance from the rim
  const nIn = Math.ceil(DIN / CELL);
  const nOut = Math.ceil((w <= 700 ? 400 : DOUT) / CELL); // phones: shorter tail, copy spans the width
  const TI = new Float32Array(nIn);
  const TO = new Float32Array(nOut);
  for (let i = 0; i < nIn; i++) TI[i] = 1 - Math.exp(-t.k * inside(i * CELL));
  for (let i = 0; i < nOut; i++) TO[i] = t.kd * outside(i * CELL);
  const imax = 1 - Math.exp(-t.k * 1.25);
  const rIn = R - nIn;
  const rOut = R + nOut;
  const rIn2 = rIn <= 0 ? -1 : rIn * rIn;
  const rOut2 = rOut * rOut;

  let y = 0;
  const step = (budgetMs: number): boolean => {
    const t0 = performance.now();
    for (; y < ch; y++) {
      const dy = y - cy;
      const row = y * cw;
      for (let x = 0; x < cw; x++) {
        const dx = x - cx;
        const r2 = dx * dx + dy * dy;
        if (r2 < rIn2 || r2 > rOut2) continue;
        const d = R - Math.sqrt(r2);
        if (d >= 0) {
          const p = TI[d | 0];
          if (hash(x, y, SEED) < p) {
            const s = (p / imax) * 1.15 + (hash(x, y, SEED + 1) - 0.5) * 0.45;
            px[row + x] = s > 0.72 ? t.hi : s > 0.38 ? t.mid : t.lo;
          }
        } else if (hash(x, y, SEED + 2) < TO[(-d) | 0]) {
          px[row + x] = t.dust;
        }
      }
      if ((y & 15) === 15 && performance.now() - t0 > budgetMs) {
        y++;
        return false;
      }
    }
    return true;
  };
  return { cw, ch, img, step };
}

export default function GroundLayer() {
  const cssRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = cvRef.current;
    const layer = cssRef.current;
    if (!cv || !layer) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    // no color-mix(): the CSS layer has no colours either; nothing to refine
    if (!CSS.supports("color", "color-mix(in oklab, red, blue)")) return;

    const probe = document.createElement("span");
    probe.style.cssText = "position:fixed;left:0;top:0;visibility:hidden;pointer-events:none";
    probe.setAttribute("aria-hidden", "true");
    document.body.appendChild(probe);
    const px = document.createElement("canvas");
    px.width = px.height = 1;
    const pctx = px.getContext("2d", { willReadFrequently: true });
    if (!pctx) {
      probe.remove();
      return;
    }

    let token = 0; // bumped by every paint request: older ones stop
    let timer = 0;
    let idle = 0;
    let paintedW = 0;
    let alive = true;

    const finish = (job: Job, w: number) => {
      cv.width = job.cw; // resizing clears the bitmap, so only now,
      cv.height = job.ch; // in the same task as the draw: no blank frame
      ctx.putImageData(job.img, 0, 0);
      paintedW = w;
      cv.classList.add("is-ready"); // fades in…
      layer.classList.add("is-off"); // …while the CSS layer fades out
    };

    /** sliced = idle paint after load / resize; sync = theme switch (atomic) */
    const paint = (sliced: boolean) => {
      const mine = ++token;
      window.clearTimeout(timer);
      const w = cv.clientWidth;
      const h = cv.clientHeight; // the canvas is 100lvh tall
      const tokens = readTokens(probe, pctx);
      if (!tokens) return;
      const job = makeJob(w, h, tokens);
      if (!job) return;
      if (!sliced) {
        job.step(Infinity);
        finish(job, w);
        return;
      }
      const run = () => {
        if (!alive || mine !== token) return;
        if (job.step(SLICE_MS)) finish(job, w);
        else timer = window.setTimeout(run, 0);
      };
      run();
    };

    const start = () => {
      idle = 0;
      if (alive) paint(true);
    };
    // after the page has settled, off the critical path
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number })
      .requestIdleCallback;
    const queue = () => {
      if (ric) idle = ric(start, { timeout: 1500 });
      else timer = window.setTimeout(start, 200);
    };
    if (document.readyState === "complete") queue();
    else window.addEventListener("load", queue, { once: true });

    // theme switch: tokens changed — repaint at once, in one task
    const mo = new MutationObserver(() => {
      if (cv.classList.contains("is-ready") || token > 0) paint(false);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    // real width changes only (a mobile URL-bar resize is not one)
    let rt = 0;
    const onResize = () => {
      window.clearTimeout(rt);
      rt = window.setTimeout(() => {
        if (!paintedW) return;
        if (Math.abs(cv.clientWidth - paintedW) > 48) paint(true);
      }, 250);
    };
    window.addEventListener("resize", onResize);

    return () => {
      alive = false;
      token++;
      window.clearTimeout(timer);
      window.clearTimeout(rt);
      if (idle && "cancelIdleCallback" in window) window.cancelIdleCallback(idle);
      window.removeEventListener("load", queue);
      window.removeEventListener("resize", onResize);
      mo.disconnect();
      probe.remove();
    };
  }, []);

  return (
    <>
      <div className="hz hz--css" ref={cssRef} aria-hidden="true">
        {Array.from({ length: 15 }, (_, i) => (
          <i key={i} className={`g${i}`} />
        ))}
      </div>
      <canvas className="hz hz--cv" ref={cvRef} aria-hidden="true" />
      {/* the crest line: always CSS, so it is anti-aliased and never changes at the hand-over */}
      <div className="hz hz--rim" aria-hidden="true" />
    </>
  );
}
