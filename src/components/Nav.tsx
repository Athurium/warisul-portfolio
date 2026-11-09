"use client";

import { useEffect, useState } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { getLenis } from "@/lib/motion";
import ThemeToggle from "@/components/ThemeToggle";

/** Brand wordmark — swap your name here (and in the README list). The hero's big
 *  name is a morph (Hero.tsx): it reads "SM Warisul Alam Rafin" and collapses
 *  "lam" → "." while it glides on scroll, landing on this exact string. */
const BRAND = "SM Warisul A. Rafin";

const SERVICES = [
  { href: "#software", ln: "01", name: "Software solutions", short: "Software" },
  { href: "#ai", ln: "02", name: "AI solutions", short: "AI" },
  { href: "#websites", ln: "03", name: "Websites", short: "Websites" },
  { href: "#apps", ln: "04", name: "App development", short: "Apps" },
];
const PAGES = [
  { href: "#game", ln: "", name: "Game", short: "Game" },
  { href: "#how-it-works", ln: "", name: "How it works", short: "How it works" },
  // keep this list in page order: the scroll-spy picks the last entry above the fold
  { href: "#about", ln: "", name: "About", short: "About" },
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

    /* ---- anchor jumps: scrubbed acts land on their opening headline, the
       other sections park just under the nav row ---- */
    const threshold = () => {
      const v = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--nav-top"), 10) || 14;
      const h = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--nav-h"), 10) || 58;
      return v + h;
    };
    const linkTo = (el: Element) => {
      const actST = ScrollTrigger.getAll().find(
        (st) => st.animation && st.trigger === el && el.classList.contains("act")
      );
      const lenis = getLenis();
      if (actST && actST.animation) {
        const D = actST.animation.duration() || 1;
        const target = actST.start + (Math.min(0.9, D) / D) * (actST.end - actST.start);
        if (lenis) lenis.scrollTo(target, { immediate: true });
        else window.scrollTo({ top: target, behavior: "auto" });
        showHint();
        return;
      }
      // a section that carries its own generous top padding (About) lands
      // flush: the usual nav-height offset would show a slice of the
      // section before it above the content
      const offset = el.id === "about" ? 0 : -(threshold() + 18);
      if (lenis) lenis.scrollTo(el as HTMLElement, { offset, immediate: true });
      else {
        const y = el.getBoundingClientRect().top + window.scrollY + offset;
        window.scrollTo({ top: y, behavior: "auto" });
      }
      if (el.id === "how-it-works") showHint();
    };
    const links = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('#mainnav a[href^="#"], #navMenu a[href^="#"]')
    );
    /* ---- a #section in the URL: the browser's own jump happens before
       the act triggers exist and lands far off — land it again after boot.
       `pending` is the one section that boot should land: it starts as the
       URL hash, a link click before boot replaces it, and any scroll intent
       before boot clears it (the visitor has taken over) ---- */
    const hashTarget = () => {
      let id = "";
      try {
        id = decodeURIComponent(location.hash.slice(1));
      } catch {
        return null; // malformed hash (e.g. "#%E0%A4%A") — ignore it
      }
      return id && id !== "hero" ? document.getElementById(id) : null;
    };
    let pending: Element | null = hashTarget();

    const onLink = (e: Event) => {
      const a = e.currentTarget as HTMLAnchorElement;
      const el = document.querySelector(a.getAttribute("href") || "");
      if (!el) return;
      e.preventDefault();
      setMenu(false);
      // Before boot the act triggers don't exist yet: jump now so the click
      // feels responsive, and land it precisely once boot has built them.
      if (!document.body.classList.contains("booted")) pending = el;
      linkTo(el);
    };
    links.forEach((a) => a.addEventListener("click", onLink));

    const SCROLL_KEYS = ["PageUp", "PageDown", " ", "ArrowUp", "ArrowDown", "Home", "End"];
    const onScrollIntent = () => {
      pending = null;
    };
    const onScrollKey = (e: KeyboardEvent) => {
      if (SCROLL_KEYS.includes(e.key)) pending = null;
    };
    const stopPreBoot = () => {
      window.removeEventListener("wheel", onScrollIntent);
      window.removeEventListener("touchmove", onScrollIntent);
      window.removeEventListener("keydown", onScrollKey);
    };
    const onBooted = () => {
      stopPreBoot();
      const el = pending;
      pending = null;
      if (el) linkTo(el);
    };
    if (document.body.classList.contains("booted")) onBooted();
    else {
      window.addEventListener("wheel", onScrollIntent, { passive: true });
      window.addEventListener("touchmove", onScrollIntent, { passive: true });
      window.addEventListener("keydown", onScrollKey);
      window.addEventListener("site:booted", onBooted, { once: true });
    }

    /* ---- scroll spy: breadcrumb in the middle + active menu entry ---- */
    const crumb = document.getElementById("navcrumb");
    // `short` is the phone label (the crumb column is ~100px wide at 360px)
    const spots: { el: Element; link: Element | null; name: string; short: string }[] = [];
    // Only anchor links (href="#…") participate in the scroll-spy; external
    // links (e.g. Blog) would throw on querySelector with a URL.
    menu.querySelectorAll(".navmenu__child[href^='#'], .navmenu__item[href^='#']").forEach((a) => {
      const href = a.getAttribute("href") || "";
      const el = document.querySelector(href);
      if (!el) return;
      const ln = a.querySelector(".navmenu__ln");
      const name =
        (ln ? ln.textContent!.trim() + " · " : "") + (a.textContent || "").replace(ln?.textContent || "", "").trim();
      const lnText = ln ? ln.textContent!.trim() + " · " : "";
      spots.push({ el, link: a, name, short: lnText + (a.getAttribute("data-short") || name.replace(lnText, "")) });
    });
    const contact = document.getElementById("contact");
    if (contact) spots.push({ el: contact, link: menu.querySelector(".navmenu__cta"), name: "Contact", short: "Contact" });

    // the crumb holds both labels; CSS shows the short one on phones (no ellipsis)
    const crumbFull = document.createElement("span");
    crumbFull.className = "crumb__full";
    const crumbShort = document.createElement("span");
    crumbShort.className = "crumb__short";
    crumb?.append(crumbFull, crumbShort);
    let crumbName = "";

    const update = () => {
      if (!crumb) return;
      const line = window.innerHeight * 0.4;
      let idx = -1;
      spots.forEach((s, i) => {
        if (s.el.getBoundingClientRect().top <= line) idx = i;
      });
      const has = idx >= 0;
      if (has && crumbName !== spots[idx].name) {
        crumbName = spots[idx].name;
        crumbFull.textContent = spots[idx].name;
        crumbShort.textContent = spots[idx].short;
      }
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
    const stack = document.getElementById("how-it-works");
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
      window.removeEventListener("site:booted", onBooted);
      stopPreBoot();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      ScrollTrigger.removeEventListener("refresh", update);
      darkST?.kill();
      crumbFull.remove();
      crumbShort.remove();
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
            <a className="mainnav__cta" href="#contact">
              Start a project <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </header>

      <div className={`navmenu${open ? " is-open" : ""}`} id="navMenu" aria-label="Menu">
        <nav className="navmenu__tree" aria-label="Pages">
          <span className="navmenu__dir">Services</span>
          {SERVICES.map((s) => (
            <a key={s.href} className="navmenu__child" href={s.href} data-short={s.short}>
              <span className="navmenu__ln" aria-hidden="true">
                {s.ln}
              </span>
              {s.name}
            </a>
          ))}
          {PAGES.map((p) => (
            <a key={p.href} className="navmenu__item" href={p.href} data-short={p.short}>
              {p.name}
            </a>
          ))}
          <a
            className="navmenu__item navmenu__item--external"
            href="https://blog.warisul.com"
            target="_blank"
            rel="noopener"
          >
            Blog <span aria-hidden="true">↗</span>
          </a>
          <a className="navmenu__cta" href="#contact">
            Start a project <span aria-hidden="true">→</span>
          </a>
        </nav>
      </div>
    </>
  );
}
