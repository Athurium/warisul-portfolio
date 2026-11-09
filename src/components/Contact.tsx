"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import Footer from "@/components/Footer";

const NAME = "Warisul";
const TURNSTILE_SITEKEY = "0x4AAAAAADXVH9wpYLOzLU4C";
const TURNSTILE_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type Stage = "prompt" | "form" | "done";

type TurnstileApi = {
  render: (el: HTMLElement, opts: { sitekey: string }) => string;
  reset: (id?: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let turnstilePromise: Promise<TurnstileApi | undefined> | null = null;
function loadTurnstile(): Promise<TurnstileApi | undefined> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!turnstilePromise) {
    turnstilePromise = new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = TURNSTILE_SRC;
      s.async = true;
      s.onload = () => resolve(window.turnstile);
      s.onerror = () => {
        turnstilePromise = null; // allow a retry next time the form opens
        resolve(undefined);
      };
      document.head.appendChild(s);
    });
  }
  return turnstilePromise;
}

export default function Contact() {
  const sectionRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage>("prompt");
  const [hasText, setHasText] = useState(false);
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const autogrow = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  };

  // on desktop the prompt focuses itself when the finale scrolls into
  // view — a blinking cursor as an invitation (not on touch: it would
  // pop the on-screen keyboard)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const st = ScrollTrigger.create({
      trigger: section,
      start: "top 45%",
      onEnter: () => {
        if (!inputRef.current?.value) inputRef.current?.focus({ preventScroll: true });
      },
      onEnterBack: () => {
        if (!inputRef.current?.value) inputRef.current?.focus({ preventScroll: true });
      },
    });
    return () => st.kill();
  }, []);

  const openForm = () => {
    const input = inputRef.current;
    const value = input?.value.trim() || "";
    if (!value) {
      input?.focus({ preventScroll: true });
      return;
    }
    setDraft(`Hey ${NAME}, ${value}`);
    setStage("form");
    window.setTimeout(() => {
      autogrow(messageRef.current);
      emailRef.current?.focus();
    }, 0);
  };

  // Turnstile is only needed once the form is open: load its script then,
  // not on every page view, and render the widget explicitly each time.
  useEffect(() => {
    if (stage !== "form") return;
    let cancelled = false;
    let widgetId: string | undefined;
    loadTurnstile().then((ts) => {
      const el = turnstileRef.current;
      if (cancelled || !ts || !el) return;
      widgetId = ts.render(el, { sitekey: TURNSTILE_SITEKEY });
    });
    return () => {
      cancelled = true;
      if (widgetId !== undefined) {
        try {
          window.turnstile?.remove(widgetId);
        } catch {}
      }
    };
  }, [stage]);

  const resetTurnstile = () => {
    try {
      window.turnstile?.reset();
    } catch {}
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const form = e.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const email = String(data.get("email") || "").trim();
    const message = String(data.get("message") || "").trim();
    if (!email || !message) return;
    // Submit to Formgrid (with Cloudflare Turnstile bot protection).
    setSubmitting(true);
    try {
      // redirect: "manual" — Formgrid 302s to /app/success.html after a
      // successful POST. That success page doesn't include CORS headers,
      // so the default redirect-follow fails the CORS check and our
      // fetch() throws even though the lead was actually accepted.
      // With "manual" the response comes back as an opaque-redirect
      // (response.type === "opaqueredirect"), which we treat as the
      // success signal — the server responded, the POST was accepted.
      const response = await fetch("https://formgrid.dev/api/f/warisul-contact", {
        method: "POST",
        body: data,
        redirect: "manual",
      });
      if (response.type === "opaqueredirect" || response.ok) {
        setStage("done");
        form.reset();
        // reset the Turnstile widget so a fresh token is generated next time
        resetTurnstile();
      } else {
        alert("Error submitting form");
        resetTurnstile();
      }
    } catch {
      alert("Error submitting form");
      resetTurnstile();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="finale" aria-label="Contact" ref={sectionRef}>
      <div className="finale__inner">
        <p className="finale__pre">Write to me</p>

        {/* stage 1: the prompt field */}
        {stage === "prompt" && (
          <div className="prompt" id="prompt">
            <div className="prompt__line">
              <span className="prompt__prefix">Hey&nbsp;{NAME},</span>
              <span className="prompt__field">
                <textarea
                  id="promptInput"
                  ref={inputRef}
                  className="prompt__input"
                  rows={1}
                  placeholder=" build me …"
                  aria-label={`Your message to ${NAME}`}
                  spellCheck={false}
                  onInput={(e) => {
                    autogrow(e.currentTarget);
                    setHasText(e.currentTarget.value.trim().length > 0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      openForm();
                    }
                  }}
                />
                <span className="prompt__tap" aria-hidden="true"></span>
              </span>
            </div>
            <span className="prompt__cue" aria-hidden="true">
              Click &amp; start typing
            </span>
            <button
              className={`prompt__send${hasText ? " is-visible" : ""}`}
              id="promptSend"
              type="button"
              onClick={openForm}
            >
              Send&nbsp;→
            </button>
          </div>
        )}

        {/* stage 2: the form (the message arrives pre-filled) */}
        {stage === "form" && (
          <form aria-label="Contact form" className="cform" onSubmit={onSubmit}>
            <div className="cform__grid">
              <label className="cfield">
                <span>Name</span>
                <input type="text" name="name" autoComplete="name" placeholder="Your name" />
              </label>
              <label className="cfield">
                <span>Email</span>
                <input
                  type="email"
                  name="email"
                  ref={emailRef}
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                />
              </label>
            </div>
            <label className="cfield">
              <span>Message</span>
              <textarea
                name="message"
                id="cmessage"
                ref={messageRef}
                rows={4}
                required
                defaultValue={draft}
                onInput={(e) => autogrow(e.currentTarget)}
              />
            </label>
            {/* Cloudflare Turnstile bot protection (Formgrid verifies token server-side) */}
            <div ref={turnstileRef} className="cf-turnstile" />
            <div className="cform__actions">
              <button
                type="button"
                className="cbtn cbtn--ghost"
                disabled={submitting}
                onClick={() => {
                  setStage("prompt");
                  window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 0);
                }}
              >
                ← Back
              </button>
              <button type="submit" className="cbtn cbtn--send" disabled={submitting}>
                {submitting ? "Sending…" : "Send message"}
              </button>
            </div>
            <p className="cform__note">I will get back to you personally by email.</p>
          </form>
        )}

        {/* stage 3: confirmation */}
        {stage === "done" && (
          <div className="cdone">
            <span className="cdone__check" aria-hidden="true">
              ✓
            </span>
            <p className="cdone__title">The first step is done.</p>
            <p className="cdone__sub">Your message is on its way. I will reply by email.</p>
          </div>
        )}
      </div>

      <Footer />
    </section>
  );
}
