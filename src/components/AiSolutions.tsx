"use client";

import { useEffect, useRef } from "react";
import { deferSetup, primeTimeline } from "@/lib/setup";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { prefersReduced } from "@/lib/motion";
import { palette, THEME_EVENT } from "@/lib/theme";

const HEADLINE = "Systems that learn as you work.";

/* the question that walks visibly through the net */
const T1 = "What can AI";
const T2 = " do for my business?";

const TOKENS = [
  { t: "What", id: 3923 },
  { t: "can", id: 649 },
  { t: "AI", id: 15837 },
  { t: "do", id: 466 },
  { t: "for", id: 329 },
  { t: "my", id: 1820 },
  { t: "busi", id: 26722, sub: true },
  { t: "ness", id: 1108, sub: true },
  { t: "?", id: 30 },
] as const;
const N = TOKENS.length;

/* self-attention: who looks at whom (query, key, head 0–2) */
const ARCS = [
  { a: 2, b: 3, h: 0 },
  { a: 2, b: 6, h: 0 },
  { a: 0, b: 3, h: 1 },
  { a: 1, b: 3, h: 1 },
  { a: 5, b: 6, h: 2 },
  { a: 6, b: 7, h: 2 },
  { a: 4, b: 7, h: 2 },
] as const;
/* attention-head colors: CSS tokens for DOM cells; the canvas resolves
   the same three per frame (palette() follows the theme) */
const HEAD_VARS = ["var(--ink)", "var(--accent)", "var(--ochre)"];

/* feed-forward block: three node layers, edges between neighbours */
const FLC = [4, 6, 5];
const EMB_CELLS = 12; // rows of the embedding column / matrix row

const CARDS = [
  { fn: "Automation", meta: "Repetitive work runs itself." },
  { fn: "Self-learning systems", meta: "Sharper with every dataset." },
  { fn: "Forecasts", meta: "See tomorrow's demand today." },
  { fn: "AI assistants", meta: "Answers for customers and team, around the clock." },
  { fn: "Custom models", meta: "Trained on your data, shaped to your work." },
];
/* generation: the card titles are emitted token by token */
const CARD_TOKENS = [
  ["Auto", "mation"],
  ["Self-", "learn", "ing sys", "tems"],
  ["Fore", "casts"],
  ["AI ", "assis", "tants"],
  ["Custom", " mod", "els"],
];
/* candidates for the first token of each card (the model "decides") */
const CANDS = [
  [["Auto", 84], ["Process", 9], ["Work", 4]],
  [["Self-", 78], ["Adap", 12], ["Learn", 6]],
  [["Fore", 81], ["Pre", 11], ["Trend", 5]],
  [["AI ", 88], ["Chat", 7], ["Voice", 3]],
  [["Custom", 83], ["Bespoke", 10], ["Special", 4]],
] as const;

export default function AiSolutions() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => deferSetup(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const actTitle = section.querySelector<HTMLElement>(".act-title");
      const editor = section.querySelector<HTMLElement>(".ai__editor");
      const typed = section.querySelector<HTMLElement>(".ai__typed");
      const ghost = section.querySelector<HTMLElement>(".ai__ghost");
      const hint = section.querySelector<HTMLElement>(".ai__hint");
      const promptEl = section.querySelector<HTMLElement>(".ai__prompt");
      const markAi = section.querySelector<HTMLElement>(".ai__mark");
      const aiLine = section.querySelector<HTMLElement>(".ai__line");
      const caretAi = section.querySelector<HTMLElement>(".caret--ai");
      const tf = section.querySelector<HTMLElement>(".tf");
      const net = section.querySelector<HTMLElement>(".tf__net");
      const canvas = section.querySelector<HTMLCanvasElement>(".tf__canvas");
      const cards = gsap.utils.toArray<HTMLElement>(".tf-card", section);
      const fns = cards.map((c) => c.querySelector<HTMLElement>(".tf-card__fn")!);
      const metas = cards.map((c) => c.querySelector<HTMLElement>(".tf-card__meta")!);
      if (!editor || !typed || !ghost || !tf || !net || !canvas || !cards.length) return;
      const ctx2d = canvas.getContext("2d")!;
      const reduced = prefersReduced();

      /* ================= DOM pieces ================= */
      // embedding columns: each token as a column of numbers. Final
      // landing zone is ONE row at the bottom of the net.
      const vecs = TOKENS.map((_tok, i) => {
        const el = document.createElement("span");
        el.className = "tf__vec";
        for (let k = 0; k < EMB_CELLS; k++) {
          const c = document.createElement("i");
          c.className = "c";
          const hot = (i * 5 + k * 3) % 7 < 2;
          if (hot) c.classList.add("on");
          c.style.opacity = (hot ? 0.55 + ((i + k) % 3) * 0.15 : 0.14 + ((i * 2 + k) % 4) * 0.1).toFixed(2);
          el.appendChild(c);
        }
        net.appendChild(el);
        return el;
      });

      let chips: HTMLElement[] = [];
      let mat: HTMLElement | null = null;
      let matRows: HTMLElement[] = [];
      let cands: HTMLElement[] = [];
      if (!reduced) {
        // token chips (they dissolve into the matrix later)
        chips = TOKENS.map((tok) => {
          const el = document.createElement("span");
          el.className = "tf__tok" + ("sub" in tok && tok.sub ? " tf__tok--sub" : "");
          const b = document.createElement("b");
          b.textContent = tok.t;
          const i = document.createElement("i");
          i.textContent = String(tok.id);
          el.append(b, i);
          net.appendChild(el);
          return el;
        });
        // embedding matrix: 9 rows × 12 cells, colours deterministic so
        // scrubbing re-renders identically
        mat = document.createElement("span");
        mat.className = "tf__mat";
        matRows = TOKENS.map((tok, i) => {
          const r = document.createElement("span");
          r.className = "r";
          for (let k = 0; k < EMB_CELLS; k++) {
            const c = document.createElement("i");
            c.className = "c";
            c.style.backgroundColor = HEAD_VARS[(tok.id + k) % 3];
            c.style.opacity = (0.12 + ((i * 7 + k * 11) % 5) * 0.125).toFixed(2);
            r.appendChild(c);
          }
          mat!.appendChild(r);
          return r;
        });
        net.appendChild(mat);
        // candidates: the model weighs the first token of every card
        cands = CARDS.map((_c, j) => {
          const el = document.createElement("span");
          el.className = "tf__cands";
          CANDS[j].forEach(([w, p], ci) => {
            const s = document.createElement("span");
            if (ci === 0) s.className = "is-win";
            const em = document.createElement("em");
            em.textContent = p + "%";
            s.appendChild(document.createTextNode(w + " "));
            s.appendChild(em);
            el.appendChild(s);
          });
          cards[j].appendChild(el);
          return el;
        });
      }

      // phase labels + layer counter
      const mkTag = (text: string) => {
        const el = document.createElement("span");
        el.className = "tf__tag";
        el.textContent = text;
        net.appendChild(el);
        return el;
      };
      const tagTok = mkTag("Tokens");
      const tagEmb = mkTag("Embedding");
      const tagAtt = mkTag("Self-Attention");
      const tagFfn = mkTag("Feed-Forward");
      const tagLoop = mkTag("Autoregressive");
      const layerchip = document.createElement("span");
      layerchip.className = "tf__layerchip";
      layerchip.textContent = "layer 01/12";
      net.appendChild(layerchip);

      // centring anchors (gsap owns x/y from here on)
      const anchored = [...vecs, ...chips, ...(mat ? [mat] : [])];
      gsap.set(anchored, { xPercent: -50, yPercent: -50 });
      gsap.set([tagTok, tagEmb, tagAtt, tagFfn, tagLoop], { xPercent: -50 });
      gsap.set(layerchip, { xPercent: -100 });

      /* ================= FFN graph (positioned in measure) ================= */
      type FfnNode = { l: number; fx: number; fy: number; ph: number; x: number; y: number };
      const ffnNodes: FfnNode[] = [];
      FLC.forEach((count, l) => {
        for (let i = 0; i < count; i++) {
          ffnNodes.push({
            l,
            fx: 0.16 + 0.34 * l,
            fy: 0.12 + 0.76 * ((i + 0.5) / count),
            ph: Math.random() * Math.PI * 2,
            x: 0,
            y: 0,
          });
        }
      });
      const ffnEdges: { a: FfnNode; b: FfnNode; l: number; ph: number }[] = [];
      for (let l = 0; l < FLC.length - 1; l++) {
        const A = ffnNodes.filter((n) => n.l === l);
        const B = ffnNodes.filter((n) => n.l === l + 1);
        A.forEach((a) => B.forEach((b) => ffnEdges.push({ a, b, l, ph: Math.random() })));
      }

      /* ================= geometry (recomputed on resize/refresh) =================
         Everything lives in net-local coordinates; X() projects to canvas. */
      const G = {
        chip: [] as { x: number; y: number }[],
        chipShift: 0,
        tokStart: { x: 0, y: 0 },
        vec: [] as { x: number; y: number }[],
        vecH: 60,
        matIn: { x: 0, y: 0 },
        matOut: { x: 0, y: 0 },
        ffn: { x: 0, y: 0, w: 0, h: 0 },
        card: [] as { x: number; y: number }[], // canvas coords
      };
      let W = 0;
      let H = 0;
      let dpr = 1;
      let NO = { x: 0, y: 0 };
      let NW = 0;
      let NH = 0;

      const measure = () => {
        const tr = tf.getBoundingClientRect();
        const nr = net.getBoundingClientRect();
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = tr.width;
        H = tr.height;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        NO = { x: nr.left - tr.left, y: nr.top - tr.top };
        NW = nr.width;
        NH = nr.height;
        const compact = NW < 700;
        const topRowY = compact ? 46 : NH * 0.07 + 14;
        let chipsBottom = topRowY + 20;

        // token chips: ONE row centre-aligned if they fit, otherwise
        // two rows split front/back by cumulative width — every landing
        // spot is computed from the chip's real width
        if (chips.length) {
          const gap = 8;
          const ws = chips.map((c) => c.offsetWidth);
          const total = ws.reduce((a, b) => a + b, 0) + gap * (N - 1);
          const rows: number[][] = [[], []];
          if (total <= NW * 0.96) {
            rows[0] = TOKENS.map((_t, i) => i);
          } else {
            let cum = 0;
            TOKENS.forEach((_t, i) => {
              rows[cum + ws[i] / 2 > total / 2 ? 1 : 0].push(i);
              cum += ws[i] + gap;
            });
          }
          // landing zone: compact docks the chips just below the bubble
          // (its bottom edge stays visible for the word flight), then
          // G.chipShift docks them at the net's top edge once the bubble
          // dissolves; desktop lands at the net's top edge directly
          const er0 = editor.getBoundingClientRect();
          const belowY = Math.min(er0.bottom - nr.top + 28, NH - 96);
          const baseY = compact ? belowY : topRowY;
          G.chipShift = compact ? baseY - topRowY : 0;
          const rowGap = compact ? 46 : 36;
          rows.forEach((row, ri) => {
            if (!row.length) return;
            const wsum = row.reduce((a, i) => a + ws[i], 0) + gap * (row.length - 1);
            let x = (NW - wsum) / 2;
            row.forEach((i) => {
              G.chip[i] = { x: x + ws[i] / 2, y: baseY + ri * rowGap };
              gsap.set(chips[i], { x: G.chip[i].x, y: G.chip[i].y });
              x += ws[i] + gap;
            });
          });
          chipsBottom = topRowY + (rows[1].length ? rowGap : 0) + 20;
        }

        G.vecH = vecs[0].offsetHeight || 60;

        // ONE row of embedding columns at the bottom of the net,
        // evenly distributed across the width
        const vecY = compact ? NH - G.vecH / 2 - 28 : NH * 0.84;
        G.vec = TOKENS.map((_t, i) => {
          const p = { x: NW * (0.06 + 0.74 * (i / (N - 1))), y: vecY };
          gsap.set(vecs[i], { x: p.x, y: p.y });
          return p;
        });

        // embedding matrix, centred at .47NH; compact clamps between
        // chip rows and the vec row
        if (mat) {
          const mw = mat.offsetWidth;
          const mh = mat.offsetHeight;
          const mx = NW * 0.5;
          const my = compact
            ? Math.min(Math.max(NH * 0.47, chipsBottom + 26 + mh / 2), vecY - G.vecH / 2 - 10 - mh / 2)
            : NH * 0.47;
          gsap.set(mat, { x: mx, y: my });
          G.matIn = { x: mx, y: my - mh / 2 - 8 };
          G.matOut = { x: mx, y: my + mh / 2 + 8 };
          // label: below the matrix on desktop, LEFT of it on mobile so
          // it can't collide with chips or the vec row
          if (compact) gsap.set(tagEmb, { x: mx - mw / 2 - 42, y: my - 7 });
          else gsap.set(tagEmb, { x: mx, y: my + mh / 2 + 14 });
        }

        // feed-forward block: upper-middle, ABOVE the vec row
        G.ffn.x = NW * 0.5;
        G.ffn.y = NH * 0.34;
        G.ffn.w = Math.min(NW * (compact ? 0.68 : 0.52), compact ? 300 : 320);
        G.ffn.h = Math.min(NH * (compact ? 0.45 : 0.42), 170);
        ffnNodes.forEach((n) => {
          n.x = G.ffn.x - G.ffn.w / 2 + G.ffn.w * n.fx;
          n.y = G.ffn.y - G.ffn.h / 2 + G.ffn.h * n.fy;
        });

        // phase labels sit next to their stage's zone
        gsap.set(tagTok, { x: NW * 0.5, y: Math.max(2, topRowY - 40) });
        const attY = compact ? vecY + G.vecH / 2 + 12 : Math.min(NH - 12, vecY + 44);
        const loopY = compact ? vecY - G.vecH / 2 - 24 : attY;
        gsap.set(tagAtt, { x: NW * 0.4, y: attY });
        gsap.set(tagLoop, { x: NW * 0.8, y: loopY });
        gsap.set(tagFfn, { x: G.ffn.x, y: G.ffn.y + G.ffn.h / 2 + 12 });
        gsap.set(layerchip, { x: G.ffn.x + G.ffn.w / 2, y: G.ffn.y - G.ffn.h / 2 - 26 });

        // card centres (canvas coords), any in-flight tween factored out
        cards.forEach((card, j) => {
          const r = card.getBoundingClientRect();
          const cx = (gsap.getProperty(card, "x") as number) || 0;
          const cy = (gsap.getProperty(card, "y") as number) || 0;
          G.card[j] = { x: r.left - cx - tr.left, y: r.top + r.height / 2 - cy - tr.top };
        });

        // chip take-off fallback: the editor's bottom-centre, current
        // in-flight tween values factored out (net-local coords)
        const er = editor.getBoundingClientRect();
        const ex = (gsap.getProperty(editor, "x") as number) || 0;
        const ey = (gsap.getProperty(editor, "y") as number) || 0;
        G.tokStart = {
          x: er.left + er.width / 2 - ex - nr.left,
          y: er.bottom - ey - nr.top + 8,
        };
      };

      /* ================= canvas rendering =================
         seq: sequence baseline + emitted ticks · att/attOut: attention arcs
         ffnA: block panel · fin: feeding · ffn: wave · lay: layers · gen:
         pulse per card (fraction = progress of the active card) */
      const S = { seq: 0, att: 0, attOut: 0, ffnA: 0, fin: 0, ffn: 0, lay: 0, gen: 0 };
      const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
      const X = (p: { x: number; y: number }) => ({ x: NO.x + p.x, y: NO.y + p.y });
      const qBez = (
        a: { x: number; y: number },
        c: { x: number; y: number },
        b: { x: number; y: number },
        t: number
      ) => {
        const u = 1 - t;
        return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
      };
      const cBez = (
        a: { x: number; y: number },
        c1: { x: number; y: number },
        c2: { x: number; y: number },
        b: { x: number; y: number },
        t: number
      ) => {
        const u = 1 - t;
        return {
          x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x,
          y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y,
        };
      };
      const strokeCurve = (fn: (t: number) => { x: number; y: number }, t0: number, t1: number, steps = 22) => {
        ctx2d.beginPath();
        for (let s = 0; s <= steps; s++) {
          const p = fn(t0 + (t1 - t0) * (s / steps));
          if (s) ctx2d.lineTo(p.x, p.y);
          else ctx2d.moveTo(p.x, p.y);
        }
        ctx2d.stroke();
      };
      const glowDot = (p: { x: number; y: number }, r: number, col: string, blur = 6) => {
        ctx2d.fillStyle = col;
        ctx2d.shadowColor = col;
        ctx2d.shadowBlur = blur;
        ctx2d.beginPath();
        ctx2d.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.shadowBlur = 0;
      };
      const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
        ctx2d.beginPath();
        ctx2d.moveTo(x + r, y);
        ctx2d.arcTo(x + w, y, x + w, y + h, r);
        ctx2d.arcTo(x + w, y + h, x, y + h, r);
        ctx2d.arcTo(x, y + h, x, y, r);
        ctx2d.arcTo(x, y, x + w, y, r);
        ctx2d.closePath();
      };

      let lastLayer = -1;
      const render = () => {
        const t = performance.now();
        const P = palette();
        const HC = [P.ink, P.accent, P.ochre];
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx2d.clearRect(0, 0, W, H);
        if (!G.vec.length) return;
        const vp = G.vec.map((p) => X(p));
        const seqTop = (i: number) => ({ x: vp[i].x, y: vp[i].y - G.vecH / 2 - 5 });
        const shimmer = (ph: number) => 0.82 + 0.18 * Math.sin(t * 0.0016 + ph);

        /* sequence baseline + the tokens emitted so far */
        if (S.seq > 0) {
          const done = Math.min(cards.length, Math.floor(S.gen + 1e-6));
          const endX = vp[N - 1].x + done * 13;
          ctx2d.strokeStyle = "rgba(" + P.inkRgb + "," + (0.12 * S.seq).toFixed(3) + ")";
          ctx2d.lineWidth = 1;
          ctx2d.beginPath();
          ctx2d.moveTo(vp[0].x, vp[0].y);
          ctx2d.lineTo(endX, vp[0].y);
          ctx2d.stroke();
          for (let k = 0; k < done; k++) {
            const gx = vp[N - 1].x + (k + 1) * 13;
            ctx2d.globalAlpha = 0.55;
            ctx2d.fillStyle = "rgba(" + P.accentRgb + ",.28)";
            ctx2d.strokeStyle = "rgba(" + P.accentRgb + ",.55)";
            roundRect(gx - 3.5, vp[0].y - 14, 7, 28, 2);
            ctx2d.fill();
            ctx2d.stroke();
            ctx2d.globalAlpha = 1;
          }
        }

        /* Self-Attention: arcs between the columns (bottom row), 3 heads */
        if (S.att > 0 && S.attOut < 1) {
          const m = 1 - S.attOut;
          ARCS.forEach(({ a, b, h }, idx) => {
            const p = clamp01((S.att - (idx / ARCS.length) * 0.55) / 0.45);
            if (p <= 0) return;
            const A = seqTop(a);
            const B = seqTop(b);
            const lift = 30 + Math.abs(B.x - A.x) * 0.18 + h * 18;
            const c = { x: (A.x + B.x) / 2, y: Math.max(NO.y + 8, Math.min(A.y, B.y) - lift) };
            const col = HC[h];
            ctx2d.strokeStyle = col;
            ctx2d.lineWidth = 1.3;
            ctx2d.globalAlpha = (p < 1 ? 0.75 : 0.4) * m;
            strokeCurve((tt) => qBez(A, c, B, tt), 0, p);
            if (p > 0 && p < 1) {
              ctx2d.globalAlpha = 0.95 * m;
              glowDot(qBez(A, c, B, p), 2.4, col);
            }
            // the involved columns glow while their arc is active
            const g = Math.sin(Math.PI * Math.min(p, 1)) * 0.45 * m;
            if (g > 0.02) {
              [A, B].forEach((pt) => {
                ctx2d.globalAlpha = g;
                glowDot({ x: pt.x, y: pt.y + 3 }, 3, col, 8);
              });
            }
            ctx2d.globalAlpha = 1;
          });
        }

        /* Feed-forward block: echo stack, panel, feeding, wave, nodes */
        if (S.ffnA > 0) {
          const A = S.ffnA;
          const Fq = G.ffn;
          const fx = NO.x + Fq.x;
          const fy = NO.y + Fq.y;
          for (let k = 2; k >= 1; k--) {
            const ea = A * 0.3 * clamp01(S.lay * 3 - k * 0.9);
            if (ea <= 0) continue;
            ctx2d.globalAlpha = ea;
            ctx2d.strokeStyle = "rgba(" + P.inkRgb + ",.4)";
            ctx2d.lineWidth = 1;
            roundRect(fx - Fq.w / 2 + k * 8, fy - Fq.h / 2 - k * 8, Fq.w, Fq.h, 12);
            ctx2d.stroke();
            ctx2d.globalAlpha = 1;
          }
          ctx2d.globalAlpha = A;
          ctx2d.fillStyle = "rgba(" + P.panelRgb + ",.94)";
          ctx2d.strokeStyle = "rgba(" + P.inkRgb + ",.16)";
          ctx2d.lineWidth = 1;
          roundRect(fx - Fq.w / 2, fy - Fq.h / 2, Fq.w, Fq.h, 12);
          ctx2d.fill();
          ctx2d.stroke();

          // feeding: each column hands its numbers UP to the block's
          // bottom edge (the block sits above the vec row)
          const col = HC[1];
          for (let i = 0; i < N; i++) {
            const p = clamp01(S.fin * 1.35 - i * 0.04);
            if (p <= 0 || p >= 1) continue;
            const a = seqTop(i);
            const b = {
              x: fx - Fq.w / 2 + Fq.w * (0.15 + 0.7 * (i / (N - 1))),
              y: fy + Fq.h / 2,
            };
            const c = { x: a.x, y: (a.y + b.y) / 2 + 24 };
            ctx2d.strokeStyle = col;
            ctx2d.lineWidth = 1.2;
            ctx2d.globalAlpha = 0.3 * A;
            strokeCurve((tt) => qBez(a, c, b, tt), Math.max(0, p - 0.2), p, 8);
            ctx2d.globalAlpha = 0.9 * A;
            glowDot(qBez(a, c, b, p), 2.2, col);
            ctx2d.globalAlpha = 1;
          }

          // edges + the wave of activation travelling left to right
          const dw = S.ffn * 2;
          ffnEdges.forEach((e) => {
            const prog = clamp01(dw - e.l);
            const ea = X({ x: e.a.x, y: e.a.y });
            const eb = X({ x: e.b.x, y: e.b.y });
            ctx2d.lineWidth = 1;
            ctx2d.strokeStyle = "rgba(" + P.inkRgb + "," + ((0.05 + 0.08 * prog) * A).toFixed(3) + ")";
            ctx2d.beginPath();
            ctx2d.moveTo(ea.x, ea.y);
            ctx2d.lineTo(eb.x, eb.y);
            ctx2d.stroke();
            if (prog > 0.02 && prog < 0.98) {
              const pp = clamp01(prog + (e.ph - 0.5) * 0.12);
              const c = HC[Math.min(2, e.l + 1)];
              const lx = ea.x + (eb.x - ea.x) * pp;
              const ly = ea.y + (eb.y - ea.y) * pp;
              const tx = ea.x + (eb.x - ea.x) * Math.max(0, pp - 0.18);
              const ty = ea.y + (eb.y - ea.y) * Math.max(0, pp - 0.18);
              ctx2d.strokeStyle = c;
              ctx2d.globalAlpha = 0.35 * A;
              ctx2d.lineWidth = 1.4;
              ctx2d.beginPath();
              ctx2d.moveTo(tx, ty);
              ctx2d.lineTo(lx, ly);
              ctx2d.stroke();
              ctx2d.globalAlpha = 0.9 * A;
              glowDot({ x: lx, y: ly }, 2, c, 8);
              ctx2d.globalAlpha = 1;
            }
          });
          ffnNodes.forEach((n) => {
            const act = n.l === 0 ? clamp01(S.fin * 1.35) : clamp01((dw - n.l + 0.3) / 0.3);
            const np = X({ x: n.x, y: n.y });
            const c = HC[Math.min(2, n.l)];
            ctx2d.globalAlpha = (0.14 + 0.86 * act * shimmer(n.ph)) * A;
            ctx2d.fillStyle = c;
            if (act > 0.35) {
              ctx2d.shadowColor = c;
              ctx2d.shadowBlur = 5 * act;
            }
            ctx2d.beginPath();
            ctx2d.arc(np.x, np.y, 3.5, 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.shadowBlur = 0;
            ctx2d.globalAlpha = 1;
          });

          // layer counter
          const L = 1 + Math.round(S.lay * 11);
          if (L !== lastLayer) {
            lastLayer = L;
            layerchip.textContent = "layer " + String(L).padStart(2, "0") + "/12";
          }
        }

        // keep the layer label truthful even outside the FFN beat
        if (S.ffnA <= 0.001 && lastLayer !== 1) {
          lastLayer = 1;
          layerchip.textContent = "layer 01/12";
        }

        /* Generation: pulse FFN → card, then the autoregressive loop back
           to the end of the sequence (the context grows by one token) */
        if (S.gen > 0 && S.gen < cards.length) {
          const j = Math.floor(S.gen);
          const u = S.gen - j;
          const Fq = G.ffn;
          const from = { x: NO.x + Fq.x + Fq.w / 2, y: NO.y + Fq.y };
          const to = G.card[j] || { x: W, y: H / 2 };
          const c1 = { x: from.x + 46, y: from.y };
          const c2 = { x: to.x - 46, y: to.y };
          const pu = clamp01(u / 0.22);
          if (pu > 0 && pu < 1) {
            ctx2d.strokeStyle = HC[2];
            ctx2d.lineWidth = 1.3;
            ctx2d.globalAlpha = 0.35;
            strokeCurve((tt) => cBez(from, c1, c2, to, tt), Math.max(0, pu - 0.18), pu, 12);
            ctx2d.globalAlpha = 0.95;
            glowDot(cBez(from, c1, c2, to, pu), 2.6, HC[2]);
            ctx2d.globalAlpha = 1;
          }
          // loop: card → sequence end (dashed — "feed it back")
          const seqEnd = { x: vp[N - 1].x + (j + 1) * 13, y: vp[0].y };
          const lc = { x: (to.x + seqEnd.x) / 2, y: Math.max(to.y, seqEnd.y) + 56 };
          ctx2d.setLineDash([3, 5]);
          ctx2d.strokeStyle = "rgba(" + P.accentRgb + ",.35)";
          ctx2d.lineWidth = 1;
          strokeCurve((tt) => qBez(to, lc, seqEnd, tt), 0, 1);
          ctx2d.setLineDash([]);
          const lu = clamp01((u - 0.55) / 0.4);
          if (lu > 0 && lu < 1) {
            glowDot(qBez(to, lc, seqEnd, lu), 2.6, HC[2]);
            if (lu > 0.9) {
              ctx2d.globalAlpha = ((lu - 0.9) / 0.1) * 0.6;
              ctx2d.strokeStyle = HC[2];
              ctx2d.beginPath();
              ctx2d.arc(seqEnd.x, seqEnd.y, 12, 0, Math.PI * 2);
              ctx2d.stroke();
              ctx2d.globalAlpha = 1;
            }
          }
        }
      };

      /* ================= Reduced motion: the finished picture ================= */
      if (reduced) {
        typed.textContent = T1;
        ghost.textContent = T2;
        ghost.classList.add("accepted");
        if (caretAi) caretAi.style.display = "none";
        Object.assign(S, { seq: 1, att: 1, attOut: 0, ffnA: 1, fin: 1, ffn: 1, lay: 1, gen: cards.length });
        lastLayer = 0; // let render set "layer 12/12"
        gsap.set(vecs, { opacity: 1 });
        gsap.set(chips, { opacity: 0 }); // the words became numbers already
        gsap.set([tagTok, tagEmb], { opacity: 0 });
        gsap.set([tagAtt, tagFfn, tagLoop], { opacity: 0.7 });
        gsap.set(layerchip, { opacity: 0.8 });
        const draw = () => {
          measure();
          render();
        };
        requestAnimationFrame(draw);
        window.addEventListener("resize", draw);
        window.addEventListener(THEME_EVENT, draw);
        return () => {
          window.removeEventListener("resize", draw);
          window.removeEventListener(THEME_EVENT, draw);
        };
      }

      /* ================= prep ============================================= */
      gsap.set(cards, { opacity: 0 });
      gsap.set(metas, { opacity: 0, y: 6 });
      fns.forEach((f) => (f.textContent = ""));
      chips.forEach((c) => (c.style.opacity = "0"));

      // rAF loop only while the act is on screen
      let visible = false;
      let raf = 0;
      const frame = () => {
        try {
          render();
        } catch {
          /* a frame error never kills the loop */
        }
        raf = visible ? requestAnimationFrame(frame) : 0;
      };

      measure();
      const onRefresh = () => measure();
      ScrollTrigger.addEventListener("refreshInit", onRefresh);
      // the rAF loop only runs while the act is scrubbing — repaint the still frame on a theme switch
      window.addEventListener(THEME_EVENT, render);

      /* ================= timeline ================= */
      const st = { a: 0, b: 0 };
      // No pin: the stage is `position: sticky` and the section is stage +
      // scrub distance tall (--act-k in globals.css), so the scrub range is
      // the section height minus the stage height.
      const pinEl = section.querySelector<HTMLElement>(".act__pin--ai");
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => "+=" + Math.max(1, section.offsetHeight - (pinEl?.offsetHeight ?? 0)),
          scrub: 1,
          invalidateOnRefresh: true,
          onToggle: (self) => {
            visible = self.isActive;
            if (visible && !raf) raf = requestAnimationFrame(frame);
          },
          onRefresh: (self) => {
            primeTimeline(self);
            measure();
            render();
          },
        },
      });

      // opening headline
      tl.fromTo(
        actTitle,
        { opacity: 0, y: 54, scale: 1.09 },
        { opacity: 1, y: 0, scale: 1, duration: 0.85, ease: "power3.out" },
        0
      );
      tl.to(actTitle, { opacity: 0, y: -44, scale: 0.97, filter: "blur(6px)", duration: 0.6, ease: "power2.in" }, 1.5);

      // A · the question types itself, the machine completes it (Tab)
      const T0 = 2.1;
      tl.fromTo(
        editor,
        { opacity: 0, y: 40, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "power3.out" },
        T0
      );
      tl.to(
        st,
        {
          a: T1.length,
          duration: 1.0,
          ease: "none",
          onUpdate: () => {
            typed.textContent = T1.slice(0, Math.round(st.a));
          },
        },
        T0 + 0.25
      );
      tl.to(hint, { opacity: 1, duration: 0.25 }, T0 + 1.3);
      tl.to(
        st,
        {
          b: T2.length,
          duration: 1.1,
          ease: "none",
          onUpdate: () => {
            ghost.textContent = T2.slice(0, Math.round(st.b));
          },
        },
        T0 + 1.35
      );
      tl.addLabel("accept", T0 + 2.65);
      // accent flashes tween --flash (0–1); the CSS mixes the theme colors
      // from it, so a theme switch restyles every state, reversed ones too
      tl.fromTo(ghost, { "--flash": 0 }, { "--flash": 1, duration: 0.3, immediateRender: false }, "accept");
      tl.to(hint, { opacity: 0, duration: 0.3 }, "accept");
      tl.set(caretAi, { display: "none" }, "accept+=0.15");
      tl.to(editor, { y: -8, scale: 0.985, duration: 0.4, ease: "power2.inOut" }, "accept+=0.25");

      // B · tokenisation: the sentence breaks into chips (with token
      // ids). Every chip starts at the position of ITS word in the typed
      // line — measured live via Range; the sentence is complete by
      // take-off and function-based fromTo evaluates only then.
      // Fallback: the editor's bottom edge (G.tokStart).
      const FULL = T1 + T2;
      const tokRange: ([number, number] | null)[] = [];
      {
        let cur = 0;
        TOKENS.forEach((tok) => {
          const at = FULL.indexOf(tok.t, cur);
          tokRange.push(at < 0 || (at < T1.length && at + tok.t.length > T1.length) ? null : [at, at + tok.t.length]);
          if (at >= 0) cur = at + tok.t.length;
        });
      }
      const chipFrom = (i: number) => {
        const r = tokRange[i];
        if (!r) return G.tokStart;
        try {
          const inT1 = r[0] < T1.length;
          const span = inT1 ? typed : ghost;
          const off = inT1 ? r[0] : r[0] - T1.length;
          const node = span ? span.firstChild : null;
          if (!node || (node as Text).length < off + (r[1] - r[0])) return G.tokStart;
          const range = document.createRange();
          range.setStart(node, off);
          range.setEnd(node, off + (r[1] - r[0]));
          const rc = range.getBoundingClientRect();
          if (!rc.width && !rc.height) return G.tokStart;
          const nr2 = net.getBoundingClientRect();
          return { x: rc.left + rc.width / 2 - nr2.left, y: rc.top + rc.height / 2 - nr2.top };
        } catch {
          return G.tokStart;
        }
      };

      const TOK = T0 + 3.1;
      const TSTAG = 0.11; // per token: lift off one after another, readable
      tl.addLabel("tokens", TOK);
      // Mobile keeps the bubble fully covering for the word flight (the
      // chips land below it — overlay css); every WORD of the line
      // vanishes individually as its chip lifts (a twin of word spans —
      // the typed line itself holds only text nodes). Afterwards the
      // bubble dissolves completely and the chips dock at the net's top
      // edge (G.chipShift). Desktop: deliberately only dim.
      const AI_COMPACT = window.matchMedia("(max-width: 720px)").matches;
      let twin: HTMLElement | null = null;
      const twinTok: (HTMLElement | null)[] = [];
      if (AI_COMPACT && aiLine) {
        twin = document.createElement("span");
        twin.className = "ai__twin";
        const piece = (cls: string, text: string) => {
          const s = document.createElement("span");
          s.className = cls;
          s.textContent = text;
          twin!.appendChild(s);
          return s;
        };
        piece("ai__mark", "›");
        const clsAt = (p: number) => (p < T1.length ? "ai__typed" : "ai__ghost accepted");
        const plain = (a: number, b: number) => {
          if (b <= a) return;
          const cut = Math.min(Math.max(a, T1.length), b);
          if (cut > a) piece(clsAt(a), FULL.slice(a, cut));
          if (b > cut) piece(clsAt(cut), FULL.slice(cut, b));
        };
        let cur = 0;
        TOKENS.forEach((_tok, i) => {
          const r = tokRange[i];
          twinTok[i] = null;
          if (!r || r[0] < cur) return;
          plain(cur, r[0]);
          twinTok[i] = piece(clsAt(r[0]), FULL.slice(r[0], r[1]));
          cur = r[1];
        });
        plain(cur, FULL.length);
        aiLine.appendChild(twin);
      }
      if (!AI_COMPACT && promptEl) {
        tl.to(promptEl, { opacity: 0.15, filter: "blur(2px)", duration: 0.5 }, TOK + 0.15);
        tl.to(editor, { opacity: 0.45, duration: 0.5 }, TOK + 0.3);
      }
      if (twin) {
        // swap the line against the word-span twin (invisible, same
        // wrapping — the ranges of the original line stay measurable
        // for chipFrom)
        tl.set([markAi, promptEl], { autoAlpha: 0 }, TOK - 0.01);
        tl.set(twin, { autoAlpha: 1 }, TOK - 0.01);
      }
      chips.forEach((chip, i) => {
        tl.fromTo(
          chip,
          { x: () => chipFrom(i).x, y: () => chipFrom(i).y, opacity: 0, scale: 0.55 },
          {
            x: () => G.chip[i].x,
            y: () => G.chip[i].y,
            opacity: 1,
            scale: 1,
            duration: 0.55,
            ease: "power2.inOut",
            immediateRender: false,
          },
          TOK + i * TSTAG
        );
        if (twin && twinTok[i]) {
          tl.to(twinTok[i], { opacity: 0, duration: 0.55 }, TOK + i * TSTAG);
        }
      });
      tl.to(tagTok, { opacity: 1, duration: 0.3 }, TOK + 0.5);
      const FLY_END = TOK + N * TSTAG + 0.3;
      if (AI_COMPACT) {
        tl.to(editor, { autoAlpha: 0, y: -14, scale: 0.92, duration: 0.45 }, FLY_END);
        chips.forEach((chip, i) => {
          tl.to(
            chip,
            { y: () => G.chip[i].y - G.chipShift, duration: 0.45, ease: "power2.inOut" },
            FLY_END + 0.15 + i * 0.02
          );
        });
      }

      // C · embedding: the matrix appears; each chip dissolves into its
      // row and re-emerges as a column of numbers in the bottom row
      const EMB = TOK + N * TSTAG + (AI_COMPACT ? 1.5 : 0.6);
      tl.fromTo(
        mat,
        { opacity: 0, scale: 0.85 },
        { opacity: 1, scale: 1, duration: 0.4, ease: "power3.out", immediateRender: false },
        EMB
      );
      tl.to(tagTok, { opacity: 0, duration: 0.25 }, EMB - 0.3);
      tl.to(tagEmb, { opacity: 0.8, duration: 0.3 }, EMB);
      const ES = 0.24;
      TOKENS.forEach((_tok, i) => {
        const t0 = EMB + 0.35 + i * ES;
        tl.to(chips[i], { x: () => G.matIn.x, y: () => G.matIn.y, scale: 0.45, opacity: 0, duration: 0.3, ease: "power1.in" }, t0);
        tl.fromTo(
          matRows[i],
          { "--flash": 1 },
          { "--flash": 0, duration: 0.35, immediateRender: false },
          t0 + 0.2
        );
        tl.fromTo(
          vecs[i],
          { x: () => G.matOut.x, y: () => G.matOut.y, opacity: 0, scale: 0.5 },
          { x: () => G.vec[i].x, y: () => G.vec[i].y, opacity: 1, scale: 1, duration: 0.35, ease: "power1.inOut", immediateRender: false },
          t0 + 0.28
        );
        tl.to(S, { seq: (i + 1) / N, duration: 0.2, onUpdate: render }, t0 + 0.4);
      });

      // D · self-attention: arcs between the columns of the bottom row
      const ATT = EMB + 0.35 + N * ES + 0.5;
      tl.to(mat, { opacity: 0, scale: 0.9, duration: 0.35 }, ATT - 0.35);
      tl.to(tagAtt, { opacity: 0.8, duration: 0.3 }, ATT + 0.1);
      tl.fromTo(S, { att: 0 }, { att: 1, duration: 1.6, ease: "none", immediateRender: false, onUpdate: render }, ATT);

      // E · feed-forward: the columns feed the block, the wave travels
      const FFN = ATT + 1.9;
      tl.fromTo(S, { attOut: 0 }, { attOut: 1, duration: 0.45, immediateRender: false, onUpdate: render }, FFN - 0.1);
      tl.to(tagEmb, { opacity: 0, duration: 0.25 }, FFN - 0.1);
      tl.to(tagAtt, { opacity: 0, duration: 0.25 }, FFN - 0.3);
      tl.fromTo(S, { ffnA: 0 }, { ffnA: 1, duration: 0.4, immediateRender: false, onUpdate: render }, FFN);
      tl.to(tagFfn, { opacity: 0.8, duration: 0.3 }, FFN + 0.15);
      tl.fromTo(S, { fin: 0 }, { fin: 1, duration: 0.7, ease: "none", immediateRender: false, onUpdate: render }, FFN + 0.2);
      tl.to(layerchip, { opacity: 1, duration: 0.25 }, FFN + 0.5);
      tl.fromTo(S, { ffn: 0 }, { ffn: 1, duration: 1.1, ease: "none", immediateRender: false, onUpdate: render }, FFN + 0.7);
      tl.fromTo(S, { lay: 0 }, { lay: 1, duration: 1.2, ease: "none", immediateRender: false, onUpdate: render }, FFN + 0.6);

      // F · generation: token pulse → card, candidates decide, the title
      // types itself, the loop feeds the token back into the sequence
      const GEN = FFN + 2.1;
      const CARD_D = 0.9;
      // feed-forward dims during generation but does not vanish
      tl.to(tagFfn, { opacity: 0.45, duration: 0.3 }, GEN + 0.3);
      tl.to(tagLoop, { opacity: 0.7, duration: 0.3 }, GEN + 0.2);
      tl.fromTo(S, { gen: 0 }, { gen: cards.length, duration: cards.length * CARD_D, ease: "none", immediateRender: false, onUpdate: render }, GEN);
      cards.forEach((card, j) => {
        const g = GEN + j * CARD_D;
        tl.fromTo(
          card,
          { opacity: 0, x: 26 },
          { opacity: 0.45, x: 0, duration: 0.22, ease: "power2.out", immediateRender: false },
          g + 0.12
        );
        if (cands[j]) {
          tl.to(cands[j], { opacity: 1, duration: 0.12 }, g + 0.24);
          tl.fromTo(
            Array.from(cands[j].children),
            { opacity: 0, x: -6 },
            { opacity: 1, x: 0, duration: 0.15, stagger: 0.05, immediateRender: false },
            g + 0.26
          );
          // the winning candidate flashes, the stack dissolves
          const win = cands[j].querySelector(".is-win");
          if (win) tl.fromTo(win, { scale: 1 }, { scale: 1.12, duration: 0.12, yoyo: true, repeat: 1, immediateRender: false }, g + 0.44);
          tl.to(cands[j], { opacity: 0, duration: 0.14 }, g + 0.64);
        }
        const cst = { n: 0 };
        const toks = CARD_TOKENS[j];
        const fnEl = fns[j];
        tl.fromTo(
          cst,
          { n: 0 },
          {
            n: toks.length,
            duration: 0.34,
            ease: "none",
            immediateRender: false,
            onUpdate: () => {
              fnEl.textContent = toks.slice(0, Math.round(cst.n)).join("");
            },
          },
          g + 0.42
        );
        tl.to(card, { opacity: 1, duration: 0.15 }, g + 0.78);
        tl.fromTo(
          card,
          { "--flash": 1 },
          { "--flash": 0, duration: 0.3, immediateRender: false },
          g + 0.78
        );
        tl.to(metas[j], { opacity: 1, y: 0, duration: 0.2 }, g + 0.8);
      });

      tl.to({}, { duration: 0.8 });

      return () => {
        ScrollTrigger.removeEventListener("refreshInit", onRefresh);
        window.removeEventListener(THEME_EVENT, render);
        visible = false;
        if (raf) cancelAnimationFrame(raf);
      };
    }, section);

    return () => ctx.revert();
  }), []);

  return (
    <section id="ai" className="act act--ai" aria-label="AI solutions" ref={sectionRef}>
      <div className="act__pin act__pin--ai">
        <div className="stage">
          <div className="act-title">
            <h2 className="act-title__big">{HEADLINE}</h2>
          </div>

          <div className="ai" aria-hidden="true">
            <div className="ai__editor">
              <div className="ai__line">
                <span className="ai__mark" aria-hidden="true">
                  ›
                </span>
                <span className="ai__prompt">
                  <span className="ai__typed"></span>
                  <span className="caret caret--ai" aria-hidden="true"></span>
                  <span className="ai__ghost"></span>
                </span>
              </div>
              <span className="ai__hint" aria-hidden="true">
                <kbd>Tab</kbd> to accept
              </span>
            </div>

            {/* tokens → embedding → attention → feed-forward → generation:
                the question walks visibly through the net */}
            <div className="tf">
              <canvas className="tf__canvas" aria-hidden="true"></canvas>
              <div className="tf__net">{/* chips, matrix, vec columns via JS */}</div>
              <div className="tf__out" aria-label="AI use cases">
                {CARDS.map((c) => (
                  <div className="tf-card" key={c.fn}>
                    <span className="tf-card__fn">{c.fn}</span>
                    <span className="tf-card__meta">{c.meta}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
