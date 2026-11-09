"use client";

import { useEffect, useRef } from "react";
import { deferSetup, primeTimeline } from "@/lib/setup";
import { gsap } from "@/lib/gsap";
import { prefersReduced } from "@/lib/motion";

const HEADLINE = "It fits in your pocket, too.";

export default function AppDev() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => deferSetup(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const q = <T extends HTMLElement>(sel: string) => section.querySelector<T>(sel);
      const actTitle = q<HTMLElement>(".act-title");
      const phone = q<HTMLElement>(".phone");
      const push = q<HTMLElement>(".push");
      const poff = q<HTMLElement>(".poff");
      const pscan = q<HTMLElement>(".pscan");
      const scanLine = q<HTMLElement>(".pscan__line");
      const scanTag = q<HTMLElement>(".pscan__tag");
      const pmap = q<HTMLElement>(".pmap");
      const pin = q<HTMLElement>(".pmap__pin");
      const phome = q<HTMLElement>(".phome");
      const appIcon = q<HTMLElement>(".phome .is-app");
      const cos = gsap.utils.toArray<HTMLElement>(".app__co", section);
      if (!phone || !push || !poff || !pscan || !pmap || !pin || !phome || !appIcon) return;

      // callout heights: Push top right, Offline left, Camera bottom
      // right, Location bottom left
      const coMobile = window.matchMedia("(max-width: 560px)").matches;
      const COY = coMobile ? [-156, -51, 51, 156] : [-200, -66, 66, 200];
      gsap.set(cos, { yPercent: -50, y: (i) => COY[i] });
      // hidden start states are GSAP-controlled (no CSS transform that
      // could collide with yPercent tweens)
      gsap.set(push, { yPercent: -170 });
      gsap.set(pscan, { yPercent: 105 });

      if (prefersReduced()) return; // the CSS resolves the static datasheet

      // No pin: the stage is `position: sticky` and the section is stage +
      // scrub distance tall (--act-k in globals.css), so the scrub range is
      // the section height minus the stage height.
      const pinEl = section.querySelector<HTMLElement>(".act__pin--apps");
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

      // opening headline (the only text in this act)
      tl.fromTo(
        actTitle,
        { opacity: 0, y: 54, scale: 1.09 },
        { opacity: 1, y: 0, scale: 1, duration: 0.85, ease: "power3.out" },
        0
      );
      tl.to(actTitle, { opacity: 0, y: -44, scale: 0.97, filter: "blur(6px)", duration: 0.6, ease: "power2.in" }, 1.5);

      // A · the phone floats in and turns front-facing
      const T0 = 2.1;
      tl.fromTo(
        phone,
        { opacity: 0, y: 70, rotationY: 24, scale: 0.94 },
        { opacity: 1, y: 0, rotationY: 0, scale: 1, duration: 0.9, ease: "power3.out" },
        T0
      );
      tl.fromTo(
        gsap.utils.toArray<HTMLElement>(".papp > *", section),
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, immediateRender: false },
        T0 + 0.5
      );

      // B · push: the notification slides in
      const P1 = T0 + 1.4;
      tl.fromTo(cos[0], { opacity: 0, x: -12 }, { opacity: 0.9, x: 0, duration: 0.3, immediateRender: false }, P1);
      tl.fromTo(
        push,
        { yPercent: -170, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.5, ease: "back.out(1.6)", immediateRender: false },
        P1 + 0.15
      );

      // C · offline: the badge appears, the app stays fully there
      const P2 = T0 + 2.5;
      tl.to(push, { yPercent: -170, opacity: 0, duration: 0.35, ease: "power2.in" }, P2 - 0.25);
      tl.fromTo(cos[1], { opacity: 0, x: 12 }, { opacity: 0.9, x: 0, duration: 0.3, immediateRender: false }, P2);
      tl.fromTo(poff, { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.35, ease: "power2.out", immediateRender: false }, P2 + 0.15);

      // D · camera: scan sheet slides up, the line probes, code detected
      const P3 = T0 + 3.6;
      tl.to(poff, { opacity: 0, duration: 0.3 }, P3 - 0.2);
      tl.fromTo(cos[2], { opacity: 0, x: -12 }, { opacity: 0.9, x: 0, duration: 0.3, immediateRender: false }, P3);
      tl.fromTo(pscan, { yPercent: 105 }, { yPercent: 0, duration: 0.55, ease: "power3.out", immediateRender: false }, P3 + 0.1);
      tl.fromTo(scanLine, { top: "12em" }, { top: "114em", duration: 0.55, ease: "power1.inOut", immediateRender: false }, P3 + 0.55);
      tl.fromTo(scanTag, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.3, immediateRender: false }, P3 + 1.05);

      // E · location: the map fades in, the pin pulses
      const P4 = T0 + 5.0;
      tl.to(pscan, { yPercent: 105, duration: 0.45, ease: "power2.in" }, P4 - 0.3);
      tl.fromTo(cos[3], { opacity: 0, x: 12 }, { opacity: 0.9, x: 0, duration: 0.3, immediateRender: false }, P4);
      tl.to(pmap, { opacity: 1, duration: 0.4 }, P4 + 0.1);
      tl.fromTo(pin, { scale: 0, y: -26 }, { scale: 1, y: 0, duration: 0.45, ease: "back.out(2.2)", immediateRender: false }, P4 + 0.35);
      tl.fromTo(
        pin,
        // --pulse (0–1) drives the ring in CSS, in the current theme's colors
        { "--pulse": 0 },
        {
          "--pulse": 1,
          duration: 0.5,
          immediateRender: false,
        },
        P4 + 0.75
      );

      // F · finale: home screen — the app moves in with the client
      const P5 = T0 + 6.4;
      tl.to(cos, { opacity: 0, duration: 0.35 }, P5 - 0.2);
      tl.to(pmap, { opacity: 0, duration: 0.35 }, P5 - 0.1);
      tl.to(phome, { opacity: 1, duration: 0.4 }, P5);
      tl.fromTo(appIcon, { scale: 0.3, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.8)", immediateRender: false }, P5 + 0.35);

      tl.to({}, { duration: 0.7 });
    }, section);

    return () => ctx.revert();
  }), []);

  return (
    <section id="apps" className="act act--apps" aria-label="App development" ref={sectionRef}>
      <div className="act__pin act__pin--apps">
        <div className="stage">
          <div className="act-title">
            <h2 className="act-title__big">{HEADLINE}</h2>
          </div>

          {/* the datasheet of an app: product shot with measure-line
              callouts, every capability demonstrated live on screen */}
          <div className="app" aria-hidden="true">
            <div className="phone">
              <div className="phone__frame">
                <span className="phone__key phone__key--pwr" aria-hidden="true"></span>
                <span className="phone__key phone__key--v1" aria-hidden="true"></span>
                <span className="phone__key phone__key--v2" aria-hidden="true"></span>
                <div className="phone__screen">
                  <span className="phone__island" aria-hidden="true"></span>
                  <div className="phone__status" aria-hidden="true">
                    <span className="phone__time">9:41</span>
                    <span className="phone__glyphs">
                      <i className="pg-bars">
                        <b></b>
                        <b></b>
                        <b></b>
                        <b></b>
                      </i>
                      <i className="pg-batt"></i>
                    </span>
                  </div>

                  {/* neutral app */}
                  <div className="papp">
                    <div className="papp__head">
                      <span className="papp__title"></span>
                      <span className="papp__dot"></span>
                    </div>
                    <div className="papp__card"></div>
                    <span className="papp__row" style={{ ["--w" as string]: "100%" }}></span>
                    <span className="papp__row" style={{ ["--w" as string]: "78%" }}></span>
                    <span className="papp__row" style={{ ["--w" as string]: "56%" }}></span>
                    <div className="papp__tabs">
                      <i className="on"></i>
                      <i></i>
                      <i></i>
                      <i></i>
                    </div>
                  </div>

                  {/* demo · push */}
                  <div className="push" aria-hidden="true">
                    <span className="push__icon push__icon--mono">✓</span>
                    <span className="push__body">
                      <strong>Update</strong>
                      <span>just now</span>
                    </span>
                  </div>

                  {/* demo · offline */}
                  <span className="poff">✈&#xFE0E; works offline</span>

                  {/* demo · camera */}
                  <div className="pscan">
                    <span className="pscan__vf">
                      <i></i>
                      <i></i>
                      <i></i>
                      <i></i>
                      <b className="pscan__line"></b>
                    </span>
                    <span className="pscan__tag">Code detected</span>
                  </div>

                  {/* demo · location */}
                  <div className="pmap">
                    <span className="pmap__pin"></span>
                  </div>

                  {/* finale · home screen */}
                  <div className="phome">
                    <i></i>
                    <i></i>
                    <i></i>
                    <i></i>
                    <i></i>
                    <i className="is-app"></i>
                    <i></i>
                    <i></i>
                    <i></i>
                    <i></i>
                    <i></i>
                    <i></i>
                  </div>

                  <span className="phone__homebar" aria-hidden="true"></span>
                </div>
              </div>
            </div>

            <span className="app__co app__co--r">Push</span>
            <span className="app__co app__co--l">Offline</span>
            <span className="app__co app__co--r">Camera</span>
            <span className="app__co app__co--l">Location</span>
          </div>
        </div>
      </div>
    </section>
  );
}
