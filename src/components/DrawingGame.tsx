"use client";

import { useEffect, useRef } from "react";
import { deferSetup } from "@/lib/setup";
import type { QDForward, QDLoadedModel } from "@/lib/qd";
import { palette, THEME_EVENT } from "@/lib/theme";

/* =============================================================
   Draw with the AI — a real convolutional net (qd_model.js +
   qd_infer.js, loaded in the browser) recognises your doodles
   live while you draw. The page picks a word, you sketch it,
   the net guesses along. If it names your word in time, the
   round is won.
   ============================================================= */

const DURATION = 24; // seconds per round
const WIN = 0.55; // probability at which the word counts as recognised
const MIN_EXT = 0.25; // the drawing must fill at least this much of the area
const INFER_MS = 90; // minimum gap between two recognitions
const RES = 112; // resolution of the preprocessing canvas (shrunk to 28)

/* Curated word list — indices into the model's 124 categories:
   house, tree, car, cat, dog, fish, bird, flower, sun, star,
   pizza, guitar, crown, airplane, cactus */
const WORDS = [0, 1, 2, 4, 5, 6, 7, 14, 16, 17, 26, 45, 46, 47, 21];

export default function DrawingGame() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const vizRef = useRef<HTMLCanvasElement>(null);
  const wordRef = useRef<HTMLElement>(null);
  const scoreRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const guessWrapRef = useRef<HTMLDivElement>(null);
  const guessWordRef = useRef<HTMLSpanElement>(null);
  const guessListRef = useRef<HTMLUListElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const resultHeadRef = useRef<HTMLParagraphElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const clearRef = useRef<HTMLButtonElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => deferSetup(() => {
    const stage = stageRef.current!;
    const canvas = canvasRef.current!;
    const vizCanvas = vizRef.current!;
    const wordEl = wordRef.current!;
    const scoreEl = scoreRef.current!;
    const barEl = barRef.current!;
    const guessEl = guessWrapRef.current!;
    const guessWordEl = guessWordRef.current!;
    const guessListEl = guessListRef.current!;
    const hintEl = hintRef.current;
    const resultEl = resultRef.current!;
    const resultHead = resultHeadRef.current!;
    const nextBtn = nextRef.current!;
    const clearBtn = clearRef.current!;
    const skipBtn = skipRef.current!;
    if (
      !stage || !canvas || !vizCanvas || !wordEl || !scoreEl || !barEl || !guessEl ||
      !guessWordEl || !guessListEl || !resultEl || !resultHead || !nextBtn || !clearBtn || !skipBtn
    )
      return;

    let destroyed = false;
    const cleanups: (() => void)[] = [];

    const loadAndInit = async () => {
      // Tell the user the net is still warming up; newWord() overwrites
      // this with a real word once the model is ready.
      wordEl.textContent = "Loading…";
      try {
        // load the net (pure JS CNN) + the trained weights
        const inferModule: { default?: unknown } & Record<string, unknown> = await import("@/lib/qd/qd_infer.js");
        await import("@/lib/qd/qd_model.js");
        if (destroyed) return;
        const QDNet = (inferModule.default ?? inferModule) as NonNullable<typeof window.QDNet>;
        const model = QDNet.loadModel(window.QD_MODEL) as QDLoadedModel;
        const cats = model.cats;
        const label = (c: string) => c; // QuickDraw categories are English already
        const PROMPTS = WORDS.filter((i) => i < cats.length);

        const ctx = canvas.getContext("2d")!;
        const vctx = vizCanvas.getContext("2d")!;

        /* ---- canvas / drawing ------------------------------------------- */
        let dpr = 1,
          W = 0,
          H = 0,
          VW = 0,
          VH = 0,
          lastActs: QDForward | null = null;
        let strokes: { x: number; y: number }[][] = []; // strokes in CSS px
        let cur: { x: number; y: number }[] | null = null;
        let drawing = false;

        // offscreen canvas for painting feature maps before scaling
        const fmCanvas = document.createElement("canvas");
        const fmctx = fmCanvas.getContext("2d")!;

        function redraw() {
          ctx.clearRect(0, 0, W, H);
          ctx.strokeStyle = palette().ink;
          ctx.lineWidth = Math.max(3.5, W * 0.012);
          ctx.lineJoin = "round";
          ctx.lineCap = "round";
          for (const s of strokes) {
            if (!s.length) continue;
            ctx.beginPath();
            ctx.moveTo(s[0].x, s[0].y);
            for (let i = 1; i < s.length; i++) ctx.lineTo(s[i].x, s[i].y);
            if (s.length === 1) ctx.lineTo(s[0].x + 0.1, s[0].y + 0.1);
            ctx.stroke();
          }
        }
        function pos(e: PointerEvent) {
          const r = canvas.getBoundingClientRect();
          return { x: e.clientX - r.left, y: e.clientY - r.top };
        }

        /* ---- preprocessing: strokes -> 28x28 (like the training set) ---- */
        const tmp = document.createElement("canvas");
        tmp.width = RES;
        tmp.height = RES;
        const tg = tmp.getContext("2d")!;
        const small = document.createElement("canvas");
        small.width = 28;
        small.height = 28;
        const sg = small.getContext("2d")!;

        function toInput() {
          let minx = Infinity,
            miny = Infinity,
            maxx = -Infinity,
            maxy = -Infinity,
            n = 0;
          for (const s of strokes)
            for (const p of s) {
              if (p.x < minx) minx = p.x;
              if (p.y < miny) miny = p.y;
              if (p.x > maxx) maxx = p.x;
              if (p.y > maxy) maxy = p.y;
              n++;
            }
          if (n < 2) return null;
          const bw = Math.max(1, maxx - minx),
            bh = Math.max(1, maxy - miny);
          const pad = RES * 0.14;
          const scale = (RES - 2 * pad) / Math.max(bw, bh); // fit longest side
          const ox = (RES - bw * scale) / 2 - minx * scale; // centre the bbox
          const oy = (RES - bh * scale) / 2 - miny * scale;
          tg.fillStyle = "#000";
          tg.fillRect(0, 0, RES, RES);
          tg.strokeStyle = "#fff";
          tg.lineWidth = RES * 0.055;
          tg.lineJoin = "round";
          tg.lineCap = "round";
          for (const s of strokes) {
            if (!s.length) continue;
            tg.beginPath();
            tg.moveTo(s[0].x * scale + ox, s[0].y * scale + oy);
            for (let i = 1; i < s.length; i++) tg.lineTo(s[i].x * scale + ox, s[i].y * scale + oy);
            if (s.length === 1) tg.lineTo(s[0].x * scale + ox + 0.1, s[0].y * scale + oy + 0.1);
            tg.stroke();
          }
          sg.clearRect(0, 0, 28, 28);
          sg.imageSmoothingEnabled = true;
          sg.drawImage(tmp, 0, 0, 28, 28);
          const im = sg.getImageData(0, 0, 28, 28).data;
          const x = new Float32Array(784);
          for (let i = 0; i < 784; i++) x[i] = im[i * 4] / 255; // white strokes -> high value
          return x;
        }

        // how much of the area does the drawing fill (0..1)? anti instant-win
        function extent() {
          let minx = Infinity,
            miny = Infinity,
            maxx = -Infinity,
            maxy = -Infinity,
            n = 0;
          for (const s of strokes)
            for (const p of s) {
              if (p.x < minx) minx = p.x;
              if (p.y < miny) miny = p.y;
              if (p.x > maxx) maxx = p.x;
              if (p.y > maxy) maxy = p.y;
              n++;
            }
          if (n < 2) return 0;
          return Math.max(maxx - minx, maxy - miny) / Math.max(W, H);
        }

        /* ---- x-ray view into the real net ------------------------------- */
        function chanMeans(act: QDForward["c1"]) {
          const area = act.dims.h * act.dims.w,
            C = act.dims.c;
          const out = new Float32Array(C);
          for (let ch = 0; ch < C; ch++) {
            let s = 0;
            for (let i = 0; i < area; i++) s += act.data[i * C + ch];
            out[ch] = s / area;
          }
          let mx = 0;
          for (const v of out) if (v > mx) mx = v;
          if (mx > 0) for (let i = 0; i < C; i++) out[i] /= mx;
          return out;
        }
        function topEnergy(act: QDForward["c1"], k: number) {
          const area = act.dims.w * act.dims.h,
            C = act.dims.c,
            e: [number, number][] = [];
          for (let ch = 0; ch < C; ch++) {
            let s = 0;
            for (let i = 0; i < area; i++) {
              const v = act.data[i * C + ch];
              s += v * v;
            }
            e.push([s, ch]);
          }
          e.sort((a, b) => b[0] - a[0]);
          return e.slice(0, k).map((x) => x[1]);
        }
        function topVals(arr: ArrayLike<number>, k: number) {
          let mx = 0;
          for (let i = 0; i < arr.length; i++) if (arr[i] > mx) mx = arr[i];
          const idx = Array.from({ length: arr.length }, (_, i) => i)
            .sort((a, b) => arr[b] - arr[a])
            .slice(0, k);
          return idx.map((i) => (mx > 0 ? arr[i] / mx : 0));
        }
        function drawFeatureMap(act: QDForward["c1"], ch: number, dx: number, dy: number, size: number) {
          const w = act.dims.w,
            h = act.dims.h,
            C = act.dims.c,
            area = w * h;
          let mx = 0;
          for (let i = 0; i < area; i++) {
            const v = act.data[i * C + ch];
            if (v > mx) mx = v;
          }
          fmCanvas.width = w;
          fmCanvas.height = h;
          const id = fmctx.createImageData(w, h);
          // activation ramp: panel (silent) → accent (firing)
          const P = palette();
          const [r0, g0, b0] = P.panel2Rgb.split(",").map(Number);
          const [r1, g1, b1] = P.accentRgb.split(",").map(Number);
          for (let i = 0; i < area; i++) {
            const t = mx > 0 ? act.data[i * C + ch] / mx : 0;
            id.data[i * 4] = r0 + (((r1 - r0) * t) | 0);
            id.data[i * 4 + 1] = g0 + (((g1 - g0) * t) | 0);
            id.data[i * 4 + 2] = b0 + (((b1 - b0) * t) | 0);
            id.data[i * 4 + 3] = 255;
          }
          fmctx.putImageData(id, 0, 0);
          vctx.imageSmoothingEnabled = true;
          vctx.drawImage(fmCanvas, dx, dy, size, size);
          vctx.strokeStyle = "rgba(" + P.inkRgb + ",0.10)";
          vctx.lineWidth = 1;
          vctx.strokeRect(dx + 0.5, dy + 0.5, size - 1, size - 1);
        }
        function vnode(x: number, y: number, r: number, v: number) {
          const P = palette();
          vctx.beginPath();
          vctx.arc(x, y, r, 0, 6.2832);
          vctx.fillStyle = v > 0.05 ? "rgba(" + P.accentRgb + "," + (0.2 + v * 0.8) + ")" : "rgb(" + P.panel2Rgb + ")";
          vctx.fill();
          vctx.lineWidth = 1;
          vctx.strokeStyle = "rgba(" + P.inkRgb + ",0.28)";
          vctx.stroke();
        }
        function renderViz(acts: QDForward | null) {
          const P = palette();
          vctx.clearRect(0, 0, VW, VH);
          const padTop = 4,
            labelH = 14,
            gTop = padTop,
            gH = VH - labelH - padTop - 2;
          const Lw = VW * 0.44,
            aw = VW * 0.08,
            Rx = Lw + aw,
            Rw = VW - Rx;

          // left: convolution as feature maps (top conv1, bottom conv2)
          const c1 = acts && acts.c1,
            c2 = acts && acts.c2;
          const cols = 3,
            rows = 2,
            gm = 3;
          const mSize = Math.min((Lw - (cols - 1) * gm - 2) / cols, (gH - (rows - 1) * gm) / rows);
          const gw = cols * mSize + (cols - 1) * gm,
            gh = rows * mSize + (rows - 1) * gm;
          const ox = (Lw - gw) / 2,
            oy = gTop + (gH - gh) / 2;
          const t1 = c1 ? topEnergy(c1, 3) : [],
            t2 = c2 ? topEnergy(c2, 3) : [];
          for (let k = 0; k < 6; k++) {
            const dx = ox + (k % 3) * (mSize + gm),
              dy = oy + ((k / 3) | 0) * (mSize + gm);
            if (k < 3 && c1) drawFeatureMap(c1, t1[k], dx, dy, mSize);
            else if (k >= 3 && c2) drawFeatureMap(c2, t2[k - 3], dx, dy, mSize);
            else {
              vctx.fillStyle = "rgba(" + P.inkRgb + ",0.05)";
              vctx.fillRect(dx, dy, mSize, mSize);
            }
          }

          // arrow
          const ay = gTop + gH / 2;
          vctx.strokeStyle = "rgba(" + P.inkRgb + ",0.3)";
          vctx.lineWidth = 1.2;
          vctx.beginPath();
          vctx.moveTo(Lw + 2, ay);
          vctx.lineTo(Rx - 2, ay);
          vctx.stroke();
          vctx.beginPath();
          vctx.moveTo(Rx - 6, ay - 3);
          vctx.lineTo(Rx - 2, ay);
          vctx.lineTo(Rx - 6, ay + 3);
          vctx.stroke();

          // right: classification as a fully connected neuron diagram
          const counts = [6, 8, 5];
          const vals = acts
            ? [
                topVals(chanMeans(acts.c3), 6),
                topVals(acts.d1, 8),
                (function () {
                  const pr = acts.probs;
                  let pmx = 0;
                  for (const v of pr) if (v > pmx) pmx = v;
                  return Array.from(pr.keys())
                    .sort((a, b) => pr[b] - pr[a])
                    .slice(0, 5)
                    .map((i) => (pmx > 0 ? pr[i] / pmx : 0));
                })(),
              ]
            : [new Array(6).fill(0), new Array(8).fill(0), new Array(5).fill(0)];
          const nr = Math.max(2.5, Math.min(Rw / 13, gH / 18));
          const colX = [Rx + Rw * 0.14, Rx + Rw * 0.5, Rx + Rw * 0.86];
          const yOf = (i: number, count: number) => gTop + nr + (gH - 2 * nr) * (count > 1 ? i / (count - 1) : 0.5);
          vctx.strokeStyle = "rgba(" + P.inkRgb + ",0.10)";
          vctx.lineWidth = 1;
          for (let s = 0; s < 2; s++)
            for (let i = 0; i < counts[s]; i++)
              for (let j = 0; j < counts[s + 1]; j++) {
                vctx.beginPath();
                vctx.moveTo(colX[s], yOf(i, counts[s]));
                vctx.lineTo(colX[s + 1], yOf(j, counts[s + 1]));
                vctx.stroke();
              }
          for (let s = 0; s < 3; s++) for (let i = 0; i < counts[s]; i++) vnode(colX[s], yOf(i, counts[s]), nr, vals[s][i]);

          // labels
          vctx.fillStyle = "rgba(" + P.mutedRgb + ",0.9)";
          vctx.font = "600 9px Inter, system-ui, sans-serif";
          vctx.textAlign = "center";
          vctx.textBaseline = "alphabetic";
          vctx.fillText("Convolution", Lw / 2, VH - 3);
          vctx.fillText("Classification", Rx + Rw / 2, VH - 3);
        }

        /* ---- game state --------------------------------------------------- */
        let targetIdx = -1,
          score = 0;
        let active = false,
          finished = false,
          timerStarted = false;
        let startT = 0,
          raf = 0,
          dirty = false,
          lastInfer = 0,
          best: [number, number] | null = null,
          pausedAt = 0;

        function pick() {
          let i: number;
          do {
            i = PROMPTS[(Math.random() * PROMPTS.length) | 0];
          } while (i === targetIdx && PROMPTS.length > 1);
          return i;
        }

        function newWord() {
          targetIdx = pick();
          wordEl.textContent = label(cats[targetIdx]);
          strokes = [];
          cur = null;
          drawing = false;
          best = null;
          dirty = false;
          redraw();
          lastActs = null;
          renderViz(null);
          resultEl.hidden = true;
          guessEl.dataset.state = "idle";
          guessWordEl.textContent = "…";
          guessListEl.innerHTML = "";
          hintEl?.classList.remove("is-gone");
          active = true;
          finished = false;
          timerStarted = false;
          pausedAt = 0;
          barEl.style.width = "100%";
          barEl.classList.remove("is-low");
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(loop);
        }

        function loop(now: number) {
          if (!active) return;
          if (timerStarted) {
            // the clock only runs from the first stroke
            const left = Math.max(0, DURATION - (now - startT) / 1000);
            barEl.style.width = (left / DURATION) * 100 + "%";
            barEl.classList.toggle("is-low", left < 6);
            if (left <= 0) {
              lose();
              return;
            }
          }
          if (dirty && now - lastInfer >= INFER_MS) {
            lastInfer = now;
            dirty = false;
            infer();
          }
          raf = requestAnimationFrame(loop);
        }

        function infer() {
          const x = toInput();
          if (!x) {
            guessWordEl.textContent = "…";
            guessListEl.innerHTML = "";
            lastActs = null;
            renderViz(null);
            return;
          }
          const fr = QDNet.forward(model, x) as QDForward;
          lastActs = fr;
          const p = fr.probs;
          const order = p.map((v, i) => [v, i] as [number, number]).sort((a, b) => b[0] - a[0]);
          best = order[0];
          const topIdx = order[0][1];
          guessEl.dataset.state = topIdx === targetIdx ? "hot" : "on";
          guessWordEl.textContent = label(cats[topIdx]) + " · " + Math.round(order[0][0] * 100) + "\u00a0%";
          guessListEl.innerHTML = "";
          for (let k = 1; k < 4; k++) {
            const li = document.createElement("li");
            li.textContent = label(cats[order[k][1]]) + " " + Math.round(order[k][0] * 100) + "\u00a0%";
            guessListEl.appendChild(li);
          }
          renderViz(fr);
          if (topIdx === targetIdx && order[0][0] >= WIN && extent() >= MIN_EXT) win();
        }

        function stop() {
          active = false;
          cancelAnimationFrame(raf);
        }

        function win() {
          if (finished) return;
          finished = true;
          stop();
          score++;
          scoreEl.textContent = String(score);
          const secs = Math.max(1, Math.round((performance.now() - startT) / 1000));
          guessEl.dataset.state = "hot";
          resultHead.innerHTML =
            "Guessed: <strong>" + label(cats[targetIdx]) + "</strong><span>in " + secs + "\u00a0s</span>";
          resultEl.hidden = false;
        }

        function lose() {
          if (finished) return;
          finished = true;
          stop();
          barEl.style.width = "0%";
          const sawTxt = best ? label(cats[best[1]]) : "?";
          resultHead.innerHTML = "Time's up.<span>The AI mostly saw: " + sawTxt + "</span>";
          resultEl.hidden = false;
        }

        /* ---- input -------------------------------------------------------- */
        function down(e: PointerEvent) {
          if (!active || finished) return;
          e.preventDefault();
          drawing = true;
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch {
            /* noop */
          }
          const p = pos(e);
          cur = [p];
          strokes.push(cur);
          ctx.strokeStyle = palette().ink;
          ctx.lineWidth = Math.max(3.5, W * 0.012);
          ctx.lineJoin = "round";
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          hintEl?.classList.add("is-gone");
          if (!timerStarted) {
            timerStarted = true;
            startT = performance.now();
          }
          dirty = true;
        }
        function move(e: PointerEvent) {
          if (!drawing || !cur) return;
          e.preventDefault();
          const p = pos(e);
          cur.push(p);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          dirty = true;
        }
        function up() {
          if (!drawing) return;
          drawing = false;
          dirty = true;
        }
        canvas.addEventListener("pointerdown", down);
        canvas.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
        canvas.addEventListener("pointercancel", up);
        cleanups.push(() => {
          canvas.removeEventListener("pointerdown", down);
          canvas.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
          canvas.removeEventListener("pointercancel", up);
        });

        const onClear = () => {
          if (finished) return;
          strokes = [];
          cur = null;
          drawing = false;
          best = null;
          dirty = false;
          redraw();
          guessEl.dataset.state = "idle";
          guessWordEl.textContent = "…";
          guessListEl.innerHTML = "";
          lastActs = null;
          renderViz(null);
          hintEl?.classList.remove("is-gone");
        };
        clearBtn.addEventListener("click", onClear);
        skipBtn.addEventListener("click", newWord);
        nextBtn.addEventListener("click", newWord);
        cleanups.push(() => {
          clearBtn.removeEventListener("click", onClear);
          skipBtn.removeEventListener("click", newWord);
          nextBtn.removeEventListener("click", newWord);
        });

        /* ---- fit + resize -------------------------------------------------- */
        function fit() {
          dpr = Math.min(window.devicePixelRatio || 1, 2);
          const r = canvas.getBoundingClientRect();
          W = r.width;
          H = r.height;
          canvas.width = Math.round(W * dpr);
          canvas.height = Math.round(H * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const vr = vizCanvas.getBoundingClientRect();
          VW = vr.width;
          VH = vr.height;
          vizCanvas.width = Math.round(VW * dpr);
          vizCanvas.height = Math.round(VH * dpr);
          vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          redraw();
          renderViz(lastActs);
        }
        let rt = 0;
        const onResize = () => {
          window.clearTimeout(rt);
          rt = window.setTimeout(fit, 150);
        };
        window.addEventListener("resize", onResize);
        // strokes and the net diagram are painted in theme colors — repaint
        const onTheme = () => {
          redraw();
          renderViz(lastActs);
        };
        window.addEventListener(THEME_EVENT, onTheme);
        cleanups.push(() => {
          window.removeEventListener("resize", onResize);
          window.removeEventListener(THEME_EVENT, onTheme);
          window.clearTimeout(rt);
        });

        /* ---- start on scroll-in; pause while off screen ------------------- */
        let started = false;
        const io = new IntersectionObserver(
          (ents) => {
            const vis = ents[0].isIntersecting;
            if (vis) {
              if (!started) {
                started = true;
                fit();
                newWord();
                return;
              }
              if (active && !raf) {
                if (timerStarted && pausedAt) startT += performance.now() - pausedAt;
                pausedAt = 0;
                raf = requestAnimationFrame(loop);
              }
            } else if (raf) {
              cancelAnimationFrame(raf);
              raf = 0;
              pausedAt = performance.now();
            }
          },
          { threshold: 0.35 }
        );
        io.observe(stage);
        cleanups.push(() => {
          io.disconnect();
          stop();
        });
      } catch (e) {
        console.error("Drawing game model failed to load", e);
        wordEl.textContent = "Failed to load";
        canvas.style.pointerEvents = "none";
      }
    };

    // Load the net only when the game nears the viewport (rootMargin 200px)
    // instead of on page load — and only once.
    let modelLoaded = false;
    const lazyIO = new IntersectionObserver(
      (ents) => {
        if (ents[0].isIntersecting && !modelLoaded) {
          modelLoaded = true;
          void loadAndInit();
        }
      },
      { rootMargin: "200px" }
    );
    lazyIO.observe(stage);
    cleanups.push(() => lazyIO.disconnect());

    return () => {
      destroyed = true;
      cleanups.forEach((fn) => fn());
    };
  }), []);

  return (
    <section id="game" className="game draw" aria-label="Game – drawing with AI" ref={sectionRef}>
      <header className="game__head">
        <h2 className="game__title">Can the AI guess your drawing?</h2>
        <p className="game__desc">
          Draw the given word while the AI guesses along. Can you both make it before time runs out?
          <button className="oracle__info" type="button" aria-label="Show rules">
            ?
            <span className="oracle__tip" role="tooltip">
              A real neural network, right here in your browser, trained on thousands of doodles. It
              guesses along as your strokes appear. Can you get it to recognise your word before time
              runs out? Trained on the &ldquo;Quick, Draw!&rdquo; dataset by Google (CC BY 4.0).
            </span>
          </button>
        </p>
      </header>

      <div className="game__stage draw__stage" id="drawStage" ref={stageRef}>
        <div className="draw__top">
          <div className="draw__task">
            Draw{" "}
            <strong ref={wordRef} id="drawWord">
              …
            </strong>
          </div>
          <div className="draw__score">
            <strong ref={scoreRef} id="drawScore">
              0
            </strong>{" "}
            guessed
          </div>
        </div>

        <div className="draw__timer" aria-hidden="true">
          <span ref={barRef} id="drawTimerBar"></span>
        </div>

        <div className="draw__canvas-wrap">
          <canvas ref={canvasRef} id="drawCanvas" className="draw__canvas" aria-label="Drawing area"></canvas>
          <span className="draw__hint" ref={hintRef} id="drawHint">
            Draw here
          </span>
          <div className="draw__result" ref={resultRef} id="drawResult" hidden>
            <p className="draw__result-head" ref={resultHeadRef} id="drawResultHead"></p>
            <button className="oracle__again" ref={nextRef} id="drawNext" type="button">
              Next word
            </button>
          </div>
        </div>

        {/* x-ray view into the real net: convolution layers + classification
            fire live */}
        <div className="draw__net" aria-hidden="true">
          <canvas ref={vizRef} id="drawViz" className="draw__viz"></canvas>
        </div>

        <div className="draw__guess" ref={guessWrapRef} id="drawGuess" data-state="idle">
          <span className="draw__guess-label">The AI sees</span>
          <span className="draw__guess-word" ref={guessWordRef} id="drawGuessWord" aria-live="polite">
            …
          </span>
          <ul className="draw__guess-list" ref={guessListRef} id="drawGuessList" aria-hidden="true"></ul>
        </div>

        <div className="draw__tools">
          <button className="draw__tool" ref={clearRef} id="drawClear" type="button">
            Clear
          </button>
          <button className="draw__tool" ref={skipRef} id="drawSkip" type="button">
            New word
          </button>
        </div>
      </div>
    </section>
  );
}
