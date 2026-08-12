"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { splitChars, prefersReduced } from "@/lib/motion";

const HEADLINE = "Your home on the web.";
const CHAT_NAME = "Jordan";
const CHAT_COMPANY = "MDR Developments Ltd.";
const CHAT_MESSAGE = "Our website needs a rebuild.";
const CLIENT_URL = "mdr-development.com";
const CODE_VAR = "you";
const VIDEO_DUR = 10; // scrub length of the CSS sunrise (in "seconds" of scroll)

/* night → morning palettes (must match .site / .site--light in globals.css) */
const THEME: Record<string, [string, string]> = {
  "--s-bg": ["#20262c", "#f1ece3"],
  "--s-fg": ["#eae6de", "#2c2721"],
  "--s-muted": ["#98a0a8", "#8e8578"],
  "--s-line": ["rgba(255,255,255,.11)", "rgba(44,39,33,.14)"],
  "--s-card": ["#272e35", "#faf6ee"],
  "--s-accent": ["#e2a94e", "#b07a1c"],
  "--s-card-shadow": [
    "0px 18px 44px -26px rgba(8,10,14,.62)",
    "-26px 34px 44px -26px rgba(122,92,40,.38)",
  ],
  "--s-title-shadow": ["0px 0px 0px rgba(122,92,40,0)", "-12px 16px 22px rgba(122,92,40,.3)"],
};
const DAWN_FROM = 1.5;
const DAWN_TO = 7.5;

export default function Websites() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const q = <T extends HTMLElement>(sel: string) => section.querySelector<T>(sel);
      const qa = <T extends HTMLElement>(sel: string) => gsap.utils.toArray<T>(sel, section);

      const chat = q<HTMLElement>(".chatmsg");
      const head = q<HTMLElement>(".chatmsg__head");
      const bubbleBg = q<HTMLElement>(".chatmsg__bubblebg");
      const state = q<HTMLElement>(".chatmsg__state");
      const reqText = q<HTMLElement>(".request__text");
      const caret = q<HTMLElement>(".request__caret");
      const editor = q<HTMLElement>(".editor");
      const codeEl = q<HTMLElement>(".code");
      const stA = q<HTMLElement>(".st-a");
      const stB = q<HTMLElement>(".st-b");
      const browser = q<HTMLElement>(".browser");
      const site = q<HTMLElement>(".site");
      const siteBody = q<HTMLElement>(".site__body");
      const scroller = q<HTMLElement>(".site__scroll");
      const gallery = q<HTMLElement>(".site__gallery");
      const track = q<HTMLElement>(".hscroll__track");
      const hscroll = q<HTMLElement>(".hscroll");
      const cards = qa<HTMLElement>(".scard");
      const pillLinks = qa<HTMLElement>(".site__pill .site__links span");
      const secAbout = q<HTMLElement>(".site__section");
      const sky = q<HTMLElement>(".site__sky");
      const xgrid = q<HTMLElement>(".site__xgrid");
      const xtitle = q<HTMLElement>(".site__xtitle");
      const slab = q<HTMLElement>(".site__heroslab");
      const heroCopy = q<HTMLElement>(".site__hero-copy");
      const sitePill = q<HTMLElement>(".site__pill");
      const gHead = q<HTMLElement>(".site__gallery-head");
      const tag01 = q<HTMLElement>(".site__hero .site__xtag");
      const tag02 = q<HTMLElement>(".site__gallery .site__xtag");
      const stich1 = q<HTMLElement>(".stichwort--akt1");
      const browserWrap = browser?.closest<HTMLElement>(".browser-wrap");
      const gtlIdx = q<HTMLElement>(".gtl__idx");
      const gtlFill = q<HTMLElement>(".gtl__fill");
      const gtlTicks = qa<HTMLElement>(".gtl__tick");
      if (
        !chat || !head || !bubbleBg || !state || !reqText || !caret || !editor || !codeEl ||
        !stA || !stB || !browser || !site || !siteBody || !scroller || !sky
      )
        return;

      const themeLerp: Record<string, (t: number) => string> = {};
      for (const k in THEME) themeLerp[k] = gsap.utils.interpolate(THEME[k][0], THEME[k][1]);

      // split the client's message into letters (they will fly later)
      const { chars, words } = splitChars(reqText);

      const reduced = prefersReduced();

      if (reduced) {
        gsap.set(chars, { opacity: 1 });
        caret.classList.add("is-hidden");
        state.classList.add("is-on");
        gsap.set(chat, { opacity: 1 });
        site.classList.add("site--light");
        gsap.set(sky, { yPercent: -62 });
        return;
      }

      site.classList.add("site--scrub");
      // current sunrise position — the scroll drives it (phase E)
      const vSt = { t: 0 };
      const applySky = () => {
        gsap.set(sky, { yPercent: -62 * Math.min(1, vSt.t / VIDEO_DUR) });
        const day = Math.max(0, Math.min(1, (vSt.t - DAWN_FROM) / (DAWN_TO - DAWN_FROM)));
        for (const k in themeLerp) site.style.setProperty(k, themeLerp[k](day));
      };

      /* ---- landing targets: where in the code does each letter land?
         "website" lands 1:1 in `const website`; the rest of the letters
         pick a random matching character anywhere in the code ---- */
      const targetOf = new Map<HTMLElement, HTMLElement>();
      const webChars: HTMLElement[] = [];

      const landWordSpans: Record<string, HTMLElement[]> = {};
      qa<HTMLElement>(".land-word").forEach((w) => {
        const letters = (w.textContent || "").split("");
        w.textContent = "";
        landWordSpans[w.dataset.word || ""] = letters.map((c) => {
          const s = document.createElement("span");
          s.className = "landc";
          s.textContent = c;
          s.style.opacity = "0";
          w.appendChild(s);
          return s;
        });
      });
      const isLetter = (c: string) => /[a-z]/i.test(c);
      {
        const w = words.find(
          (x) => (x.textContent || "").replace(/[^a-z]/gi, "").toLowerCase() === "website"
        );
        const spans = landWordSpans["website"];
        if (w && spans) {
          const wchars = Array.from(w.querySelectorAll<HTMLElement>(".char")).filter((c) =>
            isLetter(c.textContent || "")
          );
          spans.forEach((s, i) => {
            if (wchars[i]) {
              targetOf.set(wchars[i], s);
              webChars.push(wchars[i]);
            }
          });
        }
      }

      // candidates: every letter in the code (except comments and the
      // already-claimed .land-word targets)
      const candidates: { node: ChildNode; idx: number; ch: string }[] = [];
      (function walk(n: Node) {
        for (const child of Array.from(n.childNodes)) {
          if (child.nodeType === 3) {
            const t = child.nodeValue || "";
            for (let i = 0; i < t.length; i++) {
              if (isLetter(t[i])) candidates.push({ node: child, idx: i, ch: t[i].toLowerCase() });
            }
          } else if (
            child.nodeType === 1 &&
            !(child as HTMLElement).classList.contains("tok-comment") &&
            !(child as HTMLElement).classList.contains("land-word")
          ) {
            walk(child);
          }
        }
      })(codeEl);

      const used = new Set<{ node: ChildNode; idx: number }>();
      const picked: { char: HTMLElement; cand: (typeof candidates)[number] }[] = [];
      chars
        .filter((c) => !targetOf.has(c) && isLetter(c.textContent || ""))
        .forEach((c) => {
          const pool = candidates.filter(
            (k) => k.ch === (c.textContent || "").toLowerCase() && !used.has(k)
          );
          if (!pool.length) return;
          const k = pool[(Math.random() * pool.length) | 0];
          used.add(k);
          picked.push({ char: c, cand: k });
        });
      // wrap the targets in spans — per text node, back to front, so the
      // remembered indexes stay valid
      const byNode = new Map<ChildNode, typeof picked>();
      picked.forEach((p) => {
        const a = byNode.get(p.cand.node) || [];
        a.push(p);
        byNode.set(p.cand.node, a);
      });
      byNode.forEach((arr) => {
        arr.sort((a, b) => b.cand.idx - a.cand.idx);
        arr.forEach((p) => {
          const r = document.createRange();
          r.setStart(p.cand.node, p.cand.idx);
          r.setEnd(p.cand.node, p.cand.idx + 1);
          const s = document.createElement("span");
          s.className = "landc";
          s.style.opacity = "0";
          try {
            r.surroundContents(s);
            targetOf.set(p.char, s);
          } catch {
            /* overlapping range — leave it be */
          }
        });
      });

      /* ---- measure: flight vector per letter (source → target in code) ---- */
      type Fly = { dx: number; dy: number; scale: number; color: string };
      const flyMap = new Map<HTMLElement, Fly>();
      const measure = () => {
        targetOf.forEach((span, char) => {
          const cr = char.getBoundingClientRect();
          const tr = span.getBoundingClientRect();
          const tx = (gsap.getProperty(char, "x") as number) || 0;
          const ty = (gsap.getProperty(char, "y") as number) || 0;
          const sx = (gsap.getProperty(char, "scaleX") as number) || 1;
          const rot = (gsap.getProperty(char, "rotation") as number) || 0;
          const cx = cr.left + cr.width / 2 - tx;
          const cy = cr.top + cr.height / 2 - ty;
          const prev = flyMap.get(char);
          const scale =
            rot === 0 ? tr.height / Math.max(1, cr.height / sx) : prev ? prev.scale : 0.3;
          flyMap.set(char, {
            dx: tr.left + tr.width / 2 - cx,
            dy: tr.top + tr.height / 2 - cy,
            scale,
            color: prev ? prev.color : getComputedStyle(span).color,
          });
        });
      };
      ScrollTrigger.addEventListener("refreshInit", measure);

      const f = (c: HTMLElement): Fly => flyMap.get(c) || { dx: 0, dy: 0, scale: 0.3, color: "" };

      /* ---- helpers that follow the inner site's own scroll ---- */
      const updateActiveLink = () => {
        if (!pillLinks.length) return;
        const y = (gsap.getProperty(scroller, "y") as number) || 0;
        const line = -y + siteBody.clientHeight * 0.5;
        const marks = [0];
        if (gallery) marks.push(gallery.offsetTop);
        if (secAbout) marks.push(secAbout.offsetTop);
        let idx = 0;
        for (let i = 0; i < marks.length; i++) if (marks[i] <= line) idx = i;
        pillLinks.forEach((s, i) => s.classList.toggle("on", i === idx));
      };
      const updateCards3D = () => {
        if (!cards.length || !hscroll) return;
        if (hscroll.clientWidth < 560) {
          cards.forEach((card) => {
            card.style.transform = "";
            card.style.zIndex = "";
          });
          return;
        }
        const vr = hscroll.getBoundingClientRect();
        if (!vr.width) return;
        const vc = vr.left + vr.width / 2;
        for (const card of cards) {
          const cr = card.getBoundingClientRect();
          let d = (cr.left + cr.width / 2 - vc) / vr.width;
          if (d < -1.6) d = -1.6;
          else if (d > 1.6) d = 1.6;
          const ry = -d * 52;
          const sc = 1 - Math.min(Math.abs(d) * 0.32, 0.5);
          const tz = -Math.abs(d) * 210;
          card.style.transform = `translateZ(${tz.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
          card.style.zIndex = String(100 - Math.round(Math.abs(d) * 50));
        }
      };
      const updateGalleryTL = () => {
        if (!gtlFill || !track || !hscroll) return;
        const over = Math.max(0, track.scrollWidth - hscroll.clientWidth);
        const x = -((gsap.getProperty(track, "x") as number) || 0);
        const p = over ? Math.min(1, Math.max(0, x / over)) : 0;
        gtlFill.style.width = (p * 100).toFixed(2) + "%";
        const n = gtlTicks.length;
        if (!n) return;
        const idx = Math.min(n - 1, Math.round(p * (n - 1)));
        if (gtlIdx) gtlIdx.textContent = String(idx + 1).padStart(2, "0") + " / " + String(n).padStart(2, "0");
        gtlTicks.forEach((t, i) => t.classList.toggle("on", i === idx));
      };

      // initial state
      gsap.set(chars, { opacity: 0 });
      gsap.set(chat, { opacity: 0 });
      caret.classList.add("is-hidden");

      /* ================= master timeline: pinned, scrubbed ================= */
      // mobile pins shrink to half the scrub distance — ~55-60 swipes total
      // across the four acts (tuned in 918bdf1 after 1/3 overshot)
      const END = () =>
        "+=" + Math.round(window.innerHeight * (window.matchMedia("(max-width: 720px)").matches ? 10 / 2 : 10));
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section.querySelector(".akt1__pin"),
          start: "top top",
          end: END,
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: () => {
            updateActiveLink();
            updateCards3D();
            updateGalleryTL();
          },
        },
      });

      // opening headline blends into the client message
      const S0 = 2.35;
      if (stich1) {
        tl.fromTo(
          stich1,
          { opacity: 0, y: 44, scale: 1.09 },
          { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: "power3.out" },
          0
        );
        tl.to(stich1, { opacity: 0, y: -40, scale: 0.97, filter: "blur(6px)", duration: 0.55, ease: "power2.in" }, 1.1);
        tl.fromTo(chat, { opacity: 0 }, { opacity: 1, duration: 0.55, ease: "power2.out" }, 1.5);
        tl.add(() => state.classList.add("is-on"), 2.1);
      }
      // baseline: the message stands complete (letters ready for takeoff)
      tl.set(chars, { opacity: 1 }, 1.7);

      // PHASE A · the message dissolves: envelope blurs away, letters
      // lift off and tumble through the air …
      tl.to(
        [head, bubbleBg, state],
        { opacity: 0, y: -18, filter: "blur(7px)", duration: 0.45, ease: "power2.in" },
        S0 + 0.05
      );

      const FLY = S0 + 0.3;
      const lnOf = (c: HTMLElement) => {
        const ln = targetOf.get(c)?.closest(".ln");
        return ln ? parseInt((ln as HTMLElement).dataset.ln || "99", 10) : 99;
      };
      const genericOrder = picked
        .map((p) => p.char)
        .sort(() => Math.random() - 0.5)
        .sort((a, b) => lnOf(a) - lnOf(b)); // stable: line by line, random within
      const flyOrder = [...genericOrder, ...webChars];

      // keep the tumble inside the section: long lifts once carried
      // letters up over the fixed nav
      flyOrder.forEach((c, i) => {
        const t0 = FLY + i * 0.045;
        const j = {
          mx: gsap.utils.random(0.3, 0.6),
          my: gsap.utils.random(0.35, 0.6),
          // cap lift so letters don't rise above the chat bubble into
          // the fixed nav (smaller cap on mobile to keep them inside
          // the section bounds)
          lift: window.matchMedia("(max-width: 720px)").matches
            ? gsap.utils.random(10, 24)
            : gsap.utils.random(20, 50),
          rot: gsap.utils.random(-190, 190),
          rot2: gsap.utils.random(-16, 16),
        };
        // lift off & tumble …
        tl.to(
          c,
          {
            x: () => f(c).dx * j.mx,
            y: () => f(c).dy * j.my - j.lift,
            rotation: j.rot,
            scale: () => 1 - (1 - f(c).scale) * 0.55,
            color: "#b5470b",
            duration: 0.85,
            ease: "power1.in",
          },
          t0
        );
        // … nosedive onto the exact target position …
        tl.to(
          c,
          {
            x: () => f(c).dx,
            y: () => f(c).dy,
            rotation: j.rot2,
            scale: () => f(c).scale,
            duration: 0.5,
            ease: "power2.in",
          },
          t0 + 0.85
        );
        // … impact: the flying letter becomes a code character (flash)
        const span = targetOf.get(c)!;
        tl.set(c, { autoAlpha: 0 }, t0 + 1.35);
        tl.set(span, { opacity: 1, color: "#b5470b", textShadow: "0 0 12px rgba(181,71,11,.5)" }, t0 + 1.35);
        tl.to(
          span,
          {
            color: () => f(c).color,
            textShadow: "0 0 0 rgba(181,71,11,0)",
            duration: 0.5,
            ease: "power2.out",
          },
          t0 + 1.38
        );
      });

      // letters without a target (punctuation, …) fall and burn out
      chars
        .filter((c) => !targetOf.has(c))
        .forEach((c) => {
          tl.to(
            c,
            {
              y: () => window.innerHeight * 0.85,
              x: gsap.utils.random(-170, 170),
              rotationZ: gsap.utils.random(-260, 260),
              rotationX: gsap.utils.random(-320, 320),
              rotationY: gsap.utils.random(-200, 200),
              opacity: 0,
              duration: 1.1,
              ease: "power1.in",
            },
            FLY + Math.random() * 0.5
          );
        });

      // PHASE B · the editor slides in under the flying letters, its
      // lines type themselves, the letters land
      tl.fromTo(
        editor,
        { opacity: 0, y: 70, scale: 0.94, filter: "blur(9px)" },
        { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 0.75, ease: "power3.out" },
        S0 + 0.85
      );
      tl.fromTo(
        qa<HTMLElement>(".ln"),
        { opacity: 0, xPercent: -3, filter: "blur(4px)" },
        { opacity: 1, xPercent: 0, filter: "blur(0px)", duration: 0.4, stagger: 0.07, ease: "power2.out" },
        S0 + 1.0
      );

      // PHASE C · compiled: status flips to "live", the editor glows briefly
      tl.addLabel("compile", S0 + 3.3);
      tl.to(stA, { opacity: 0, duration: 0.25 }, "compile");
      tl.to(stB, { opacity: 1, duration: 0.25 }, "compile+=0.05");
      const edCompact = () => window.matchMedia("(max-width: 720px)").matches;
      const edBase = () =>
        edCompact() ? "0 10px 26px -18px rgba(22,21,19,.26)" : "0 30px 80px -36px rgba(22,21,19,.28)";
      tl.fromTo(
        editor,
        { boxShadow: () => edBase() + ", 0 0 0 0 rgba(181,71,11,0)" },
        {
          boxShadow: () =>
            edBase() +
            (edCompact() ? ", 0 0 22px -6px rgba(181,71,11,.45)" : ", 0 0 44px -8px rgba(181,71,11,.45)"),
          duration: 0.25,
          yoyo: true,
          repeat: 1,
        },
        "compile"
      );

      // PHASE D · the code becomes a website
      tl.to(
        editor,
        { opacity: 0, y: -46, scale: 0.98, filter: "blur(12px)", duration: 0.55, ease: "power2.in" },
        "compile+=0.35"
      );
      tl.fromTo(
        browser,
        { opacity: 0, y: 90, scale: 0.95, filter: "blur(9px)" },
        { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 0.8, ease: "power3.out" },
        "compile+=0.55"
      );

      // PHASE D.2 · assembly at night: the browser opens on a blueprint
      const urlEl = q<HTMLElement>(".browser__urltext");
      const imgs = cards.map((c) => c.querySelector<HTMLElement>(".scard__img")).filter(Boolean) as HTMLElement[];

      if (urlEl) {
        const urlFull = urlEl.textContent || "";
        const urlSt = { n: 0 };
        tl.fromTo(
          urlSt,
          { n: 0 },
          {
            n: urlFull.length,
            duration: 0.45,
            ease: "none",
            immediateRender: false,
            onUpdate: () => {
              urlEl.textContent = urlFull.slice(0, Math.round(urlSt.n));
            },
          },
          "compile+=0.6"
        );
      }

      if (slab && xgrid && heroCopy && sitePill && gHead && tag01 && tag02 && xtitle) {
        const mtSt = { v: 0 };
        const applyMT = () => site.style.setProperty("--mt", mtSt.v.toFixed(3));

        tl.set(slab, { opacity: 0, y: -34, scale: 1.05 }, "compile+=0.5");
        tl.set(heroCopy, { opacity: 0, y: 16 }, "compile+=0.5");
        tl.set(sitePill, { opacity: 0, y: -46 }, "compile+=0.5");
        tl.set(gHead, { opacity: 0, x: -14 }, "compile+=0.5");
        tl.set(cards, { opacity: 0 }, "compile+=0.5");
        tl.set(imgs, { opacity: 0, yPercent: -34, scale: 1.06 }, "compile+=0.5");
        tl.set([tag01, tag02], { scale: 0.7, y: 6 }, "compile+=0.5");

        // blueprint on
        tl.to(xgrid, { opacity: 0.85, duration: 0.3 }, "compile+=0.6");
        tl.to(mtSt, { v: 1, duration: 0.3, onUpdate: applyMT }, "compile+=0.6");
        tl.fromTo(xtitle, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, immediateRender: false }, "compile+=0.65");

        // parts fly in: facade → copy → roof (pill) → gallery
        tl.to(slab, { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(1.3)" }, "compile+=0.95");
        tl.to(heroCopy, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" }, "compile+=1.25");
        tl.to(tag01, { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: "back.out(2)" }, "compile+=1.42");
        tl.to(sitePill, { opacity: 1, y: 0, duration: 0.5, ease: "back.out(1.4)" }, "compile+=1.4");
        tl.to(gHead, { opacity: 1, x: 0, duration: 0.4, ease: "power2.out" }, "compile+=1.55");
        tl.to(tag02, { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: "back.out(2)" }, "compile+=1.62");
        cards.forEach((c, i) => {
          tl.to(c, { opacity: 1, duration: 0.3 }, "compile+=" + (1.6 + i * 0.12));
        });
        imgs.forEach((im, i) => {
          tl.to(im, { opacity: 1, yPercent: 0, scale: 1, duration: 0.5, ease: "back.out(1.2)" }, "compile+=" + (1.68 + i * 0.12));
        });

        // blueprint off
        tl.to([tag01, tag02], { opacity: 0, duration: 0.3 }, "compile+=2.5");
        tl.to(mtSt, { v: 0, duration: 0.35, onUpdate: applyMT }, "compile+=2.55");
        tl.to(xgrid, { opacity: 0, duration: 0.35 }, "compile+=2.6");
        tl.to(xtitle, { opacity: 0, y: -6, duration: 0.3 }, "compile+=2.6");
      }

      // PHASE E · the scroll scrubs the sunrise; the inner site brightens
      tl.addLabel("scrub", S0 + 6.45);
      tl.fromTo(
        vSt,
        { t: 0 },
        { t: VIDEO_DUR, duration: 2.8, ease: "none", onUpdate: applySky, immediateRender: false },
        "scrub"
      );

      // PHASE F · the inner website scrolls (the pill keeps floating)
      const sizeSite = () => {
        if (gallery && siteBody) gallery.style.minHeight = siteBody.clientHeight + "px";
      };
      ScrollTrigger.addEventListener("refreshInit", sizeSite);
      sizeSite();

      // product shot on every width: the browser renders fixed at
      // 1020×660, the wrapper scales it via transform
      const sizeBrowserScale = () => {
        if (!browserWrap) return;
        const bs = Math.min((0.94 * window.innerWidth) / 1020, (0.8 * window.innerHeight) / 660, 0.84);
        browserWrap.style.setProperty("--bs", bs.toFixed(4));
      };
      ScrollTrigger.addEventListener("refreshInit", sizeBrowserScale);
      sizeBrowserScale();

      const galleryY = () => -(gallery ? gallery.offsetTop : 0);
      const trackOver = () => (track && hscroll ? Math.max(0, track.scrollWidth - hscroll.clientWidth) : 0);
      const maxScroll = () => -Math.max(0, scroller.scrollHeight - siteBody.clientHeight);
      const markScrolled = () =>
        site.classList.toggle("is-scrolled", ((gsap.getProperty(scroller, "y") as number) || 0) < -8);

      tl.addLabel("inner", "scrub+=2.6");
      // F1 · until the gallery docks at the top
      tl.fromTo(
        scroller,
        { y: 0 },
        { y: galleryY, duration: 0.9, ease: "power1.inOut", immediateRender: false, onUpdate: markScrolled },
        "inner"
      );
      // F2 · cards horizontally (vertical holds)
      tl.fromTo(
        track,
        { x: 0 },
        { x: () => -trackOver(), duration: 1.3, ease: "none", immediateRender: false },
        "inner+=1.0"
      );
      // F3 · onward to the footer
      tl.to(scroller, { y: maxScroll, duration: 0.8, ease: "power1.inOut" }, "inner+=2.5");

      // F3b · the numbers count themselves up
      qa<HTMLElement>(".stat__n").forEach((el) => {
        const target = parseFloat(el.dataset.n || "");
        if (!Number.isFinite(target)) return;
        const suffix = el.dataset.suffix || "";
        const snap = { v: 0 };
        tl.to(
          snap,
          {
            v: target,
            duration: 0.85,
            ease: "power1.out",
            immediateRender: false,
            onUpdate: () => {
              el.textContent = Math.round(snap.v).toLocaleString("en-US") + suffix;
            },
          },
          "inner+=2.55"
        );
      });
      tl.to({}, { duration: 0.35 });

      return () => {
        ScrollTrigger.removeEventListener("refreshInit", measure);
        ScrollTrigger.removeEventListener("refreshInit", sizeSite);
        ScrollTrigger.removeEventListener("refreshInit", sizeBrowserScale);
      };
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section id="akt1" className="akt" aria-label="Websites" ref={sectionRef}>
      <div className="akt__pin akt1__pin">
        <div className="stage">
          {/* opening · the keyword blends into the request on scroll */}
          <div className="stichwort stichwort--akt1" aria-hidden="true">
            <span className="stichwort__big">{HEADLINE}</span>
          </div>

          {/* phase 1 · the request — a real client message */}
          <div className="chatmsg" aria-live="polite">
            <div className="chatmsg__head">
              <span className="chatmsg__avatar" aria-hidden="true">
                {CHAT_NAME[0]}
              </span>
              <span className="chatmsg__who">
                {CHAT_NAME} <em>· {CHAT_COMPANY}</em>
              </span>
              <span className="chatmsg__time">today, 10:25</span>
            </div>
            <div className="chatmsg__bubble">
              <span className="chatmsg__bubblebg" aria-hidden="true"></span>
              <h2 className="request__text">{CHAT_MESSAGE}</h2>
              <span className="request__caret" aria-hidden="true"></span>
            </div>
            <span className="chatmsg__state" aria-hidden="true">
              ✓✓ read
            </span>
          </div>

          {/* phase 2 · the letters land in the code and manifest */}
          <div className="editor" aria-hidden="true">
            <div className="editor__chrome">
              <span className="dot dot--r"></span>
              <span className="dot dot--y"></span>
              <span className="dot dot--g"></span>
              <span className="editor__tab">website.js</span>
              <span className="editor__status">
                <span className="st-a">✶ writing …</span>
                <span className="st-b">● live</span>
              </span>
            </div>
            <div className="editor__body">
              <pre className="code">
                <code>
                  <span className="ln" data-ln="1">
                    <span className="tok-comment">{"// request · today, 10:25"}</span>
                  </span>
                  <span className="ln" data-ln="2">
                    <span className="tok-kw">const</span>{" "}
                    <span className="tok-var">
                      <span className="land-word" data-word="website">
                        website
                      </span>
                    </span>{" "}
                    <span className="tok-op">=</span> <span className="tok-var">{CODE_VAR}</span>
                    <span className="tok-punc">.</span>
                    <span className="tok-fn">build</span>
                    <span className="tok-punc">({"{"}</span>
                  </span>
                  <span className="ln" data-ln="3">
                    {"  "}client<span className="tok-punc">:</span>{"  "}
                    <span className="tok-str">&quot;{"MDR Developments Ltd."}&quot;</span>
                    <span className="tok-punc">,</span>
                  </span>
                  <span className="ln" data-ln="4">
                    {"  "}style<span className="tok-punc">:</span>{"  "}
                    <span className="tok-str">&quot;clean, open space&quot;</span>
                    <span className="tok-punc">,</span>
                  </span>
                  <span className="ln" data-ln="5">
                    {"  "}mode<span className="tok-punc">:</span>{"   "}
                    <span className="tok-str">&quot;dark&quot;</span>
                    <span className="tok-punc">,</span>
                    {"  "}
                    <span className="tok-comment">{"// waiting for the sun"}</span>
                  </span>
                  <span className="ln" data-ln="6">
                    <span className="tok-punc">{"}"});</span>
                  </span>
                  <span className="ln" data-ln="7"></span>
                  <span className="ln" data-ln="8">
                    <span className="tok-var">website</span>
                    <span className="tok-punc">.</span>
                    <span className="tok-fn">menu</span>
                    <span className="tok-punc">(</span>
                    <span className="tok-str">&quot;Home&quot;</span>
                    <span className="tok-punc">,</span>{" "}
                    <span className="tok-str">&quot;Projects&quot;</span>
                    <span className="tok-punc">,</span>{" "}
                    <span className="tok-str">&quot;Studio&quot;</span>
                    <span className="tok-punc">,</span>{" "}
                    <span className="tok-str">&quot;Contact&quot;</span>
                    <span className="tok-punc">);</span>
                  </span>
                  <span className="ln" data-ln="9">
                    <span className="tok-var">website</span>
                    <span className="tok-punc">.</span>
                    <span className="tok-fn">header</span>
                    <span className="tok-punc">(</span>
                    <span className="tok-fn">video</span>
                    <span className="tok-punc">(</span>
                    <span className="tok-str">&quot;sunrise.mp4&quot;</span>
                    <span className="tok-punc">));</span>
                  </span>
                  <span className="ln" data-ln="10">
                    <span className="tok-var">website</span>
                    <span className="tok-punc">.</span>
                    <span className="tok-fn">render</span>
                    <span className="tok-punc">();</span>
                    {"  "}
                    <span className="tok-comment">{"// ✶ " + CLIENT_URL + " is live"}</span>
                  </span>
                </code>
              </pre>
            </div>
          </div>

          {/* phase 3 · the finished website — a website in the website */}
          <div className="browser-wrap">
            <div className="browser-scale">
              <div className="browser" aria-hidden="true">
                <div className="browser__chrome">
                  <span className="dot dot--r"></span>
                  <span className="dot dot--y"></span>
                  <span className="dot dot--g"></span>
                  <span className="browser__url">
                    <svg
                      viewBox="0 0 24 24"
                      width="11"
                      height="11"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="4" y="10" width="16" height="11" rx="2.5" />
                      <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
                    </svg>
                    <span className="browser__urltext">{CLIENT_URL}</span>
                  </span>
                </div>
                <div className="browser__viewport">
                  <div className="site">
                    <nav className="site__pill">
                      <span className="site__brand">{CHAT_COMPANY}</span>
                      <span className="site__links">
                        <span className="on">Home</span>
                        <span>Projects</span>
                        <span>Studio</span>
                      </span>
                      <span className="site__cta">Contact</span>
                    </nav>

                    <div className="site__body">
                      <span className="site__xgrid" aria-hidden="true"></span>
                      <span className="site__xtitle" aria-hidden="true">
                        Assembly · Night shift
                      </span>
                      <div className="site__scroll">
                        <header className="site__hero">
                          <div className="site__heroslab">
                            <div className="site__sky" aria-hidden="true"></div>
                            <span className="site__scrim" aria-hidden="true"></span>
                          </div>
                          <div className="site__hero-copy">
                            <span className="site__kicker">Architecture &amp; Development</span>
                            <span className="site__title">Built on solid ground.</span>
                          </div>
                          <span className="site__xtag" aria-hidden="true">
                            01 · Facade<span className="xtag__sub"> · Video header</span>
                          </span>
                        </header>

                        <section className="site__gallery">
                          <span className="site__xtag" aria-hidden="true">
                            02 · Gallery<span className="xtag__sub"> · Projects</span>
                          </span>
                          <div className="site__gallery-head">
                            <span className="site__kicker">Selected projects</span>
                          </div>
                          <div className="hscroll">
                            <div className="hscroll__track">
                              <article className="scard">
                                <span className="scard__img si-a" aria-hidden="true"></span>
                                <span className="scard__t">Stadthaus F.</span>
                                <span className="scard__m">Eppendorf · 2026</span>
                              </article>
                              <article className="scard">
                                <span className="scard__img si-b" aria-hidden="true"></span>
                                <span className="scard__t">Quartier K.</span>
                                <span className="scard__m">Ottensen · 2025</span>
                              </article>
                              <article className="scard">
                                <span className="scard__img si-c" aria-hidden="true"></span>
                                <span className="scard__t">Office M.</span>
                                <span className="scard__m">HafenCity · 2025</span>
                              </article>
                              <article className="scard">
                                <span className="scard__img si-d" aria-hidden="true"></span>
                                <span className="scard__t">Halle W.</span>
                                <span className="scard__m">Harburg · 2024</span>
                              </article>
                              <article className="scard">
                                <span className="scard__img si-e" aria-hidden="true"></span>
                                <span className="scard__t">Campus O.</span>
                                <span className="scard__m">Bahrenfeld · 2024</span>
                              </article>
                            </div>
                          </div>
                          <div className="gtl" aria-hidden="true">
                            <span className="gtl__idx">01 / 05</span>
                            <div className="gtl__ruler">
                              <span className="gtl__fill"></span>
                              <i className="gtl__tick on" data-y="2026"></i>
                              <i className="gtl__tick" data-y="2025"></i>
                              <i className="gtl__tick" data-y=""></i>
                              <i className="gtl__tick" data-y="2024"></i>
                              <i className="gtl__tick" data-y=""></i>
                            </div>
                          </div>
                        </section>

                        <section className="site__section">
                          <span className="site__kicker">About the studio</span>
                          <h3 className="site__h">
                            Clearly planned,
                            <br />
                            solidly built.
                          </h3>
                          <p className="site__text">
                            {CHAT_COMPANY} plans and builds homes and workspaces across the region. From
                            the first sketch to handover, every project is managed end to end —
                            with a feel for material, light and an honest budget.
                          </p>
                          <div className="site__stats">
                            <div className="stat">
                              <span className="stat__n" data-n="24">
                                24
                              </span>
                              <span className="stat__l">Projects</span>
                            </div>
                            <div className="stat">
                              <span className="stat__n" data-n="18">
                                18
                              </span>
                              <span className="stat__l">Years of experience</span>
                            </div>
                            <div className="stat">
                              <span className="stat__n" data-n="40000" data-suffix=" m²">
                                40,000&nbsp;m²
                              </span>
                              <span className="stat__l">Floor area planned</span>
                            </div>
                          </div>
                        </section>

                        <footer className="site__footer">
                          <span className="site__brand site__brand--sm">{CHAT_COMPANY}</span>
                          <span className="site__copy">© 2026 {CHAT_COMPANY}</span>
                        </footer>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
