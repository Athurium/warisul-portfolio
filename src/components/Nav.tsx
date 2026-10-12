"use client";

import { useEffect, useState } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { getLenis } from "@/lib/motion";
import ThemeToggle from "@/components/ThemeToggle";

/** Brand wordmark — swap your name here (and in the README list). */
const BRAND = "SM WARISUL A. RAFIN";

const SERVICES = [
  { href: "#akt4", ln: "01", name: "Software Solutions", pinned: true },
  { href: "#akt3", ln: "02", name: "AI Solutions", pinned: true },
  { href: "#akt1", ln: "03", name: "Websites", pinned: true },
  { href: "#akt5", ln: "04", name: "App Development", pinned: true },
];
const PAGES = [
  { href: "#spiel", ln: "", name: "Game", pinned: false },
  { href: "#ablauf", ln: "", name: "How it works", pinned: false },
];

export default function Nav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const nav = document.getElementById("mainnav");
    const menu = document.getElementById("navMenu");
    const hint = document.getElementById("scrollhint");
    if (!nav || !menu) return;

    const setMenu = (v: boolean) => {
      setOpen(v);
      document.body.classList.toggle("menu-open", v);
      const lenis = getLenis();
      if (lenis) {
        if (v) lenis.stop();
        else lenis.start();
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", onKey);
    const toggle = document.getElementById("navToggle");
    const onToggle = () => setMenu(!menu.classList.contains("is-open"));
    toggle?.addEventListener("click", onToggle);

    /* ---- "Keep scrolling" hint: pulses briefly after a menu jump lands
       on a pinned act, so visitors know the story continues ---- */
    let hintTimer = 0;
    const showHint = () => {
      if (!hint) return;
      hint.classList.add("is-shown");
      window.clearTimeout(hintTimer);
      hintTimer = window.setTimeout(() => hint.classList.remove("is-shown"), 3000);
    };
    const hideHint = () => {
      if (!hint) return;
      hint.classList.remove("is-shown");
      window.clearTimeout(hintTimer);
    };
    window.addEventListener("wheel", hideHint, { passive: true });
    window.addEventListener("touchmove", hideHint, { passive: true });

    /* ---- anchor jumps: pinned acts land on their opening headline, the
       other sections park just under the nav row ---- */
    const threshold = () => {
      const v = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--nav-top"), 10) || 14;
      const h = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--nav-h"), 10) || 58;
      return v + h;
    };
    const linkTo = (el: Element) => {
      const pinST = ScrollTrigger.getAll().find(
        (st) => st.pin && st.animation && st.trigger && el.contains(st.trigger)
      );
      const lenis = getLenis();
      if (pinST && pinST.animation) {
        const D = pinST.animation.duration() || 1;
        const target = pinST.start + (Math.min(0.9, D) / D) * (pinST.end - pinST.start);
        if (lenis) lenis.scrollTo(target, { immediate: true });
        else window.scrollTo({ top: target, behavior: "auto" });
        showHint();
        return;
      }
      const offset = -(threshold() + 18);
      if (lenis) lenis.scrollTo(el as HTMLElement, { offset, immediate: true });
      else {
        const y = el.getBoundingClientRect().top + window.scrollY + offset;
        window.scrollTo({ top: y, behavior: "auto" });
      }
      if (el.id === "ablauf") showHint();
    };
    const links = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('#mainnav a[href^="#"], #navMenu a[href^="#"]')
    );
    const onLink = (e: Event) => {
      const a = e.currentTarget as HTMLAnchorElement;
      const el = document.querySelector(a.getAttribute("href") || "");
      if (!el) return;
      e.preventDefault();
      setMenu(false);
      linkTo(el);
    };
    links.forEach((a) => a.addEventListener("click", onLink));

    /* ---- scroll spy: breadcrumb in the middle + active menu entry ---- */
    const crumb = document.getElementById("navcrumb");
    const spots: { el: Element; link: Element | null; name: string }[] = [];
    // Only anchor links (href="#…") participate in the scroll-spy; external
    // links (e.g. Blog) would throw on querySelector with a URL.
    menu.querySelectorAll(".navmenu__child[href^='#'], .navmenu__item[href^='#']").forEach((a) => {
      const href = a.getAttribute("href") || "";
      const el = document.querySelector(href);
      if (!el) return;
      const ln = a.querySelector(".navmenu__ln");
      const name =
        (ln ? ln.textContent!.trim() + " · " : "") + (a.textContent || "").replace(ln?.textContent || "", "").trim();
      spots.push({ el, link: a, name });
    });
    const kontakt = document.getElementById("kontakt");
    if (kontakt) spots.push({ el: kontakt, link: menu.querySelector(".navmenu__cta"), name: "Contact" });

    const update = () => {
      if (!crumb) return;
      const line = window.innerHeight * 0.4;
      let idx = -1;
      spots.forEach((s, i) => {
        if (s.el.getBoundingClientRect().top <= line) idx = i;
      });
      const has = idx >= 0;
      if (has && crumb.textContent !== spots[idx].name) crumb.textContent = spots[idx].name;
      crumb.classList.toggle("has", has);
      spots.forEach((s, i) => s.link?.classList.toggle("is-active", i === idx));
    };
    update();
    const lenisInst = getLenis() as unknown as { on?: (ev: string, fn: () => void) => void } | null;
    lenisInst?.on?.("scroll", update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    ScrollTrigger.addEventListener("refresh", update);

    /* ---- nav turns light above the dark stack panels ---- */
    const stack = document.getElementById("ablauf");
    const panel2 = stack?.querySelector(".stack__panel--2");
    const darkST =
      panel2 && stack
        ? ScrollTrigger.create({
            trigger: panel2,
            start: "top 56px",
            endTrigger: stack,
            end: "bottom 56px",
            onToggle: (s) => nav.classList.toggle("is-ondark", s.isActive),
          })
        : null;

    return () => {
      window.removeEventListener("keydown", onKey);
      toggle?.removeEventListener("click", onToggle);
      window.removeEventListener("wheel", hideHint);
      window.removeEventListener("touchmove", hideHint);
      links.forEach((a) => a.removeEventListener("click", onLink));
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      ScrollTrigger.removeEventListener("refresh", update);
      darkST?.kill();
      window.clearTimeout(hintTimer);
    };
  }, []);

  return (
    <>
      <div className="scrollhint" id="scrollhint" aria-hidden="true">
        <span className="scrollhint__label">Keep scrolling</span>
        <span className="scrollhint__line"></span>
      </div>

      <header className="mainnav" id="mainnav" aria-label="Main navigation">
        <div className="mainnav__inner">
          <a className="brand" href="#hero" aria-label={`${BRAND} – back to top`}>
            <span className="brand__text">{BRAND}</span>
          </a>

          <span className="mainnav__crumb" id="navcrumb" aria-hidden="true"></span>

          <div className="mainnav__right">
            <ThemeToggle />
            <button
              className="mainnav__menu"
              id="navToggle"
              type="button"
              aria-expanded={open}
              aria-controls="navMenu"
            >
              {open ? "Close" : "Menu"}
            </button>
            <a className="mainnav__cta" href="#kontakt">
              Start a project <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </header>

      <div className={`navmenu${open ? " is-open" : ""}`} id="navMenu" aria-label="Menu">
        <nav className="navmenu__tree" aria-label="Pages">
          <span className="navmenu__dir">Services</span>
          {SERVICES.map((s) => (
            <a key={s.href} className="navmenu__child" href={s.href}>
              <span className="navmenu__ln" aria-hidden="true">
                {s.ln}
              </span>
              {s.name}
            </a>
          ))}
          {PAGES.map((p) => (
            <a key={p.href} className="navmenu__item" href={p.href}>
              {p.name}
            </a>
          ))}
          <a
            className="navmenu__item navmenu__item--external"
            href="https://blog.warisul.com"
            target="_blank"
            rel="noreferrer"
          >
            Blog <span aria-hidden="true">↗</span>
          </a>
          <a className="navmenu__cta" href="#kontakt">
            Start a project <span aria-hidden="true">→</span>
          </a>
        </nav>
      </div>
    </>
  );
}
