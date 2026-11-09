"use client";

import { useEffect, useRef } from "react";
import { deferSetup, primeTimeline } from "@/lib/setup";
import { gsap } from "@/lib/gsap";
import { prefersReduced } from "@/lib/motion";

const HEADLINE = "Software that fits your work.";

/* layer offsets (px, vertical around the stack centre) */
const COMPACT = [-10, -3.5, 3.5, 10];
const OPEN = [-138, -46, 46, 138];

export default function SoftwareSolutions() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => deferSetup(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const actTitle = section.querySelector<HTMLElement>(".act-title");
      const xp = section.querySelector<HTMLElement>(".xp");
      const plates = gsap.utils.toArray<HTMLElement>(".xp__plate", section);
      const cos = gsap.utils.toArray<HTMLElement>(".xp__co", section);
      const uis = gsap.utils.toArray<HTMLElement>(".xp__ui", section);
      const rule = section.querySelector<HTMLElement>(".js-rule");
      const grid = section.querySelector<HTMLElement>(".xp__grid");
      const mailIf = section.querySelector<HTMLElement>(".js-mail");
      const pulse = section.querySelector<HTMLElement>(".xp__pulse");
      const btn = section.querySelector<HTMLElement>(".xp__btn");
      const caps = gsap.utils.toArray<HTMLElement>(".xp__caption span", section);
      if (!xp || plates.length < 4 || !pulse || !btn || !rule || !mailIf) return;

      // data grid: 3 rows × 8 cells, a few "occupied"
      let hotCell: Element | null = null;
      if (grid && !grid.childElementCount) {
        for (let i = 0; i < 24; i++) {
          const c = document.createElement("i");
          if ([1, 4, 8, 11, 14, 19, 21].includes(i)) c.className = "on";
          grid.appendChild(c);
        }
        hotCell = grid.children[13]; // the pulse fills this cell
        hotCell.className = "hot";
      }

      gsap.set(plates, { xPercent: -50, yPercent: -50, rotationX: 56, y: (i) => COMPACT[i] });
      gsap.set(cos, { yPercent: -50, y: (i) => OPEN[i] });
      gsap.set(pulse, { xPercent: -50, yPercent: -50 });

      if (prefersReduced()) {
        // static exploded diagram with labels + final line
        gsap.set(plates, { y: (i) => OPEN[i] });
        gsap.set(caps[3], { opacity: 1 });
        return;
      }

      // No pin: the stage is `position: sticky` and the section is stage +
      // scrub distance tall (--act-k in globals.css), so the scrub range is
      // the section height minus the stage height.
      const pinEl = section.querySelector<HTMLElement>(".act__pin--software");
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => "+=" + Math.max(1, section.offsetHeight - (pinEl?.offsetHeight ?? 0)),
          scrub: 1,
          invalidateOnRefresh: true,
          onRefresh: primeTimeline,
        },
      });

      // opening headline, then it dissolves
      tl.fromTo(
        actTitle,
        { opacity: 0, y: 54, scale: 1.09 },
        { opacity: 1, y: 0, scale: 1, duration: 0.85, ease: "power3.out" },
        0
      );
      tl.to(actTitle, { opacity: 0, y: -44, scale: 0.97, filter: "blur(6px)", duration: 0.6, ease: "power2.in" }, 1.5);

      // A · the compact app appears
      const T0 = 2.1;
      tl.fromTo(xp, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, T0);

      // B · the layers pull apart, callouts dock
      tl.addLabel("open", T0 + 0.7);
      plates.forEach((p, i) => {
        tl.to(p, { y: OPEN[i], duration: 0.9, ease: "power2.inOut" }, "open+=" + i * 0.06);
      });
      tl.fromTo(
        cos,
        { opacity: 0, x: 14 },
        { opacity: 0.9, x: 0, duration: 0.4, stagger: 0.08, immediateRender: false },
        "open+=0.5"
      );

      // C · a pulse drops through every layer
      tl.addLabel("pulse", T0 + 2.3);
      tl.to(btn, { scale: 0.9, duration: 0.1, yoyo: true, repeat: 1 }, "pulse");
      tl.fromTo(
        pulse,
        { y: OPEN[0], x: 0, opacity: 0 },
        { opacity: 1, duration: 0.15, immediateRender: false },
        "pulse"
      );
      tl.to(pulse, { y: OPEN[1], duration: 0.3, ease: "power1.inOut" }, "pulse+=0.2");
      // accent flashes tween --flash (0–1); the CSS mixes the theme colors
      // from it, so a theme switch restyles every state, reversed ones too
      tl.fromTo(rule, { "--flash": 0 }, { "--flash": 1, duration: 0.2, immediateRender: false }, "pulse+=0.5");
      tl.to(pulse, { y: OPEN[2], duration: 0.3, ease: "power1.inOut" }, "pulse+=0.75");
      if (hotCell)
        tl.fromTo(hotCell, { "--flash": 0 }, { "--flash": 1, duration: 0.25, immediateRender: false }, "pulse+=1.05");
      tl.to(pulse, { y: OPEN[3], duration: 0.3, ease: "power1.inOut" }, "pulse+=1.3");
      // --flash inherits: the Email label and its dot light up together
      tl.fromTo(mailIf, { "--flash": 0 }, { "--flash": 1, duration: 0.2, immediateRender: false }, "pulse+=1.6");
      tl.to(pulse, { x: 72, opacity: 0, duration: 0.35, ease: "power1.in" }, "pulse+=1.75");

      // D · collapse: the layers slide back together
      tl.addLabel("close", T0 + 4.6);
      tl.to(cos, { opacity: 0, x: 10, duration: 0.3 }, "close-=0.1");
      plates.forEach((p, i) => {
        tl.to(p, { y: COMPACT[i], duration: 0.8, ease: "power2.inOut" }, "close+=" + i * 0.04);
      });

      // E · the surface flips through: same craft, another application
      tl.addLabel("swap", T0 + 5.7);
      tl.to(uis[0], { opacity: 0, duration: 0.3 }, "swap");
      tl.fromTo(uis[1], { opacity: 0 }, { opacity: 1, duration: 0.3, immediateRender: false }, "swap");
      tl.fromTo(caps[0], { opacity: 0 }, { opacity: 1, duration: 0.25, immediateRender: false }, "swap+=0.1");
      tl.addLabel("swap2", T0 + 6.6);
      tl.to(uis[1], { opacity: 0, duration: 0.3 }, "swap2");
      tl.fromTo(uis[2], { opacity: 0 }, { opacity: 1, duration: 0.3, immediateRender: false }, "swap2");
      tl.to(caps[0], { opacity: 0, duration: 0.2 }, "swap2");
      tl.fromTo(caps[1], { opacity: 0 }, { opacity: 1, duration: 0.25, immediateRender: false }, "swap2+=0.1");
      tl.addLabel("swap3", T0 + 7.5);
      tl.to(uis[2], { opacity: 0, duration: 0.3 }, "swap3");
      tl.fromTo(uis[3], { opacity: 0 }, { opacity: 1, duration: 0.3, immediateRender: false }, "swap3");
      tl.to(caps[1], { opacity: 0, duration: 0.2 }, "swap3");
      tl.fromTo(caps[2], { opacity: 0 }, { opacity: 1, duration: 0.25, immediateRender: false }, "swap3+=0.1");

      // F · final line — the next of a thousand applications is yours
      tl.addLabel("fin", T0 + 8.4);
      tl.to(caps[2], { opacity: 0, duration: 0.2 }, "fin");
      tl.fromTo(caps[3], { opacity: 0 }, { opacity: 1, duration: 0.35, immediateRender: false }, "fin+=0.1");
      tl.to({}, { duration: 0.7 });
    }, section);

    return () => ctx.revert();
  }), []);

  return (
    <section id="software" className="act act--software" aria-label="Software solutions" ref={sectionRef}>
      <div className="act__pin act__pin--software">
        <div className="stage">
          <div className="act-title">
            <h2 className="act-title__big">{HEADLINE}</h2>
          </div>

          <div className="xp" aria-hidden="true">
            <div className="xp__stack">
              <div className="xp__plate xp__plate--ui">
                <div className="xp__ui is-first">
                  <span className="xp__btn"></span>
                  <span className="xp__row" style={{ ["--w" as string]: "100%" }}></span>
                  <span className="xp__row" style={{ ["--w" as string]: "78%" }}></span>
                  <span className="xp__row" style={{ ["--w" as string]: "56%" }}></span>
                </div>
                <div className="xp__ui xp__ui--plan">
                  <div className="xp__cal">
                    <i></i>
                    <i className="on"></i>
                    <i></i>
                    <i className="on2"></i>
                    <i></i>
                  </div>
                  <span className="xp__row" style={{ ["--w" as string]: "64%" }}></span>
                </div>
                <div className="xp__ui xp__ui--portal">
                  <div className="xp__me">
                    <i></i>
                    <span></span>
                  </div>
                  <span className="xp__row" style={{ ["--w" as string]: "88%" }}></span>
                  <span className="xp__row" style={{ ["--w" as string]: "52%" }}></span>
                </div>
                {/* open slot: the shell — same shapes, but unbuilt (dashed) */}
                <div className="xp__ui xp__ui--open">
                  <span className="xp__btn xp__btn--ghost"></span>
                  <span className="xp__row xp__row--ghost" style={{ ["--w" as string]: "100%" }}></span>
                  <span className="xp__row xp__row--ghost" style={{ ["--w" as string]: "78%" }}></span>
                  <span className="xp__row xp__row--ghost" style={{ ["--w" as string]: "56%" }}></span>
                </div>
              </div>
              <div className="xp__plate xp__plate--logic">
                <div className="xp__lg">
                  <span className="js-rule">
                    if order new <b>→ confirm</b>
                  </span>
                  <span>
                    if stock &lt; 10 <b>→ reorder</b>
                  </span>
                  <span>
                    if payment missing <b>→ remind</b>
                  </span>
                </div>
              </div>
              <div className="xp__plate xp__plate--data">
                <div className="xp__grid" aria-hidden="true"></div>
              </div>
              <div className="xp__plate xp__plate--if">
                <div className="xp__ifs">
                  <span className="xp__if js-mail">
                    <i></i>Email
                  </span>
                  <span className="xp__if">
                    <i></i>POS
                  </span>
                  <span className="xp__if">
                    <i></i>Bank
                  </span>
                  <span className="xp__if">
                    <i></i>Shop
                  </span>
                </div>
              </div>
              <span className="xp__pulse" aria-hidden="true"></span>
            </div>

            <span className="xp__co">Interface</span>
            <span className="xp__co">Logic</span>
            <span className="xp__co">Data</span>
            <span className="xp__co">Integrations</span>

            <div className="xp__caption" aria-hidden="true">
              <span>Planning</span>
              <span>Client portal</span>
              <span className="xp__caption-your">Your project.</span>
              <span className="xp__caption-final">One craft. A thousand applications.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
