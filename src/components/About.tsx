/* About — static, server-rendered markup. No scroll triggers, no reveal
   animations: everything is readable at rest and with JavaScript off.
   Facts: the owner (roles and dates), his GitHub profile README, the
   repositories' own READMEs/descriptions and orpheusit.com. Client and
   employer work is under NDA: nothing about it is described here.

   Copy lives in the constants below so it is easy to edit; the markup
   further down only lays it out. Labels use the hero's code-comment voice
   (`// experience`): the `//` is decorative (aria-hidden), the word is the
   h3's accessible name. */

import { TEXT_ONLY_TOOLS, TOOL_ICONS } from "@/lib/tool-icons";

/* ---------- copy ---------- */

const TITLE_PARTS = ["From sysadmin", "to AI architect."]; // read as one sentence: "From sysadmin to AI architect."

const BIO =
  "I started on servers, then DevOps, then full-stack, and now I design AI systems. I still do all of it, because one is never enough. A small rack at home runs my own services; most ideas get tested there before anyone else sees them.";

const LINKS = [
  { label: "GitHub", href: "https://github.com/wari-sul" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/warisul-rafin" },
  { label: "Blog", href: "https://blog.warisul.com" },
];

/* [visible label, ISO value for <time datetime>] */
type Moment = [label: string, iso: string];
/* `ongoing` = a current role ("present"); no `end` and not ongoing = start only */
type Role = { title: string; start: Moment; end?: Moment; ongoing?: boolean };
type Job = { org: string; href?: string; kind?: string; roles: Role[]; text?: string };

/* Reverse chronological: the current roles come first. */
const JOBS: Job[] = [
  {
    org: "Orpheus",
    href: "https://orpheusit.com",
    kind: "a software & AI studio",
    roles: [
      { title: "Chief Visionary Officer", start: ["Nov 2026", "2026-11"], ongoing: true },
      { title: "Director of the SaaS Department", start: ["Sep 2026", "2026-09"], end: ["Nov 2026", "2026-11"] },
      { title: "Senior Backend Developer", start: ["Jun 2026", "2026-06"], end: ["Sep 2026", "2026-09"] },
    ],
    text: "We build SaaS and agentic AI products for clients. My job is keeping two things honest: the product fits the way the client actually works, and the AI earns its keep.",
  },
  {
    org: "Athurium",
    href: "https://athurium.com",
    kind: "a product lab",
    roles: [{ title: "Founder", start: ["Jul 2025", "2025-07"], ongoing: true }],
    text: "My own product lab: software products, open source, datasets, LLM experiments, model training and fine-tuning.",
  },
  {
    org: "Job Notified",
    kind: "a SaaS for freelancers",
    roles: [
      { title: "Chief Operating Officer", start: ["Apr", "2025-04"], end: ["Jun 2025", "2025-06"] },
      { title: "Senior Backend Developer", start: ["Jan", "2025-01"], end: ["Apr 2025", "2025-04"] },
    ],
    text: "A SaaS that brings real-time, personalized gig alerts from freelance platforms into one dashboard.",
  },
  {
    org: "Freelance",
    kind: "independent client work",
    roles: [
      { title: "Full-Stack Developer & Systems Engineer", start: ["Nov 2023", "2023-11"], ongoing: true },
    ],
  },
];

/* Under NDA: a headline, one plain sentence, a contact route and one
   decorative drawing plate (an empty drawing area under a dimension line).
   Nothing about any engagement is shown or repeated. */
const NDA = {
  title: "Client work stays under NDA.",
  text: "Both my professional and freelance engagements are covered by NDAs and confidentiality agreements, so project details, client information and technical implementations are not published here.",
  ask: "Ask what I can share",
  /* decorative dimension-line caption (aria-hidden): repeats the headline */
  dim: "Not shown \u00b7 under NDA",
};

/* The lead row of `// built & running`: the workshop (all projects, from
   shipped to unfinished). Categories only: no counts, no status dots. */
const WORKSHOP = {
  name: "projects.warisul.com",
  href: "https://projects.warisul.com/",
  text: "The workshop: every project I've started, shipped to unfinished.",
  legend: "shipped \u00b7 beta \u00b7 alpha \u00b7 unfinished",
};

/* Homelab marks: slugs from src/lib/tool-icons.ts get a mark; names listed
   in TEXT_ONLY_TOOLS (no official icon) render as text only. */
const HOMELAB = [
  "proxmox",
  "docker",
  "pangolin",
  "Zoraxy",
  "coolify",
  "forgejo",
  "vaultwarden",
  "Beszel",
  "ollama",
  "jellyfin",
];
const HOMELAB_TEXT = "Self-hosted at home on Proxmox, LXC and Docker Compose.";
const LAB = { label: "Tour the homelab", href: "https://mylab.warisul.com" };

const REPOS = [
  {
    name: "qwen-flash-next-arc-b580",
    text: "An 84\u00a0GB mixture-of-experts Qwen model running on a single 12\u00a0GB Intel Arc B580, benchmarked on 103 coding tasks.",
  },
  { name: "athr-hub", text: "a local quest dashboard for my projects" },
  { name: "bellionChat", text: "one chat UI for several AI providers" },
  { name: "lobehub-coolify", text: "LobeHub on Coolify in one Compose stack" },
];

const STACK = [
  ["On-prem LLMs", "Qwen fine-tuning", "Unsloth", "Ollama", "agentic workflows"],
  ["Next.js", "React", "TypeScript", "Python", "Cloudflare Workers", "KV", "D1", "Vectorize"],
];

/* ---------- helpers ---------- */

/* rel policy: the owner's own sites (*.warisul.com, athurium.com) get
   "noopener" only, so his analytics see the referral; third-party sites keep
   "noopener noreferrer". */
const OWN_HOSTS = ["warisul.com", "athurium.com"];
function ext(href: string) {
  const host = new URL(href).hostname;
  const own = OWN_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  return { target: "_blank", rel: own ? "noopener" : "noopener noreferrer" } as const;
}
const GH = "https://github.com/wari-sul/";

function Arrow() {
  return <span aria-hidden="true">{" ↗"}</span>;
}

/* keeps "full-stack" on one line (the hyphen is a real one, so copy/paste is plain) */
function Bio({ text }: { text: string }) {
  const [a, b] = text.split("full-stack");
  return (
    <>
      {a}
      <span className="about__nb">full-stack</span>
      {b}
    </>
  );
}

function Label({ children }: { children: string }) {
  return (
    <h3 className="about__label">
      <span aria-hidden="true">{"// "}</span>
      {children}
    </h3>
  );
}

function When({ at }: { at: Moment }) {
  return <time dateTime={at[1]}>{at[0]}</time>;
}

function Dates({ role }: { role: Role }) {
  return (
    <span className="about__dates">
      <When at={role.start} />
      {role.end ? (
        <>
          {" \u2013 "}
          <When at={role.end} />
        </>
      ) : role.ongoing ? (
        " \u2013 present"
      ) : null}
    </span>
  );
}

/* names without an official mark get a neutral line-drawn node, same box and
   weight as the marks (a placeholder, not a logo) */
function Chip({ name }: { name: string }) {
  const icon = TOOL_ICONS[name];
  const textOnly = TEXT_ONLY_TOOLS.includes(name);
  if (!icon && !textOnly) return null;
  return (
    <li className="about__chip">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
        {icon ? (
          <path fill="currentColor" d={icon.path} />
        ) : (
          <>
            <rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
            <circle cx="12" cy="12" r="2.25" fill="currentColor" />
          </>
        )}
      </svg>
      {icon ? icon.title : name}
    </li>
  );
}

/* ---------- section ---------- */

export default function About() {
  return (
    <section id="about" className="about" aria-labelledby="about-title">
      <div className="about__inner">
        <div className="about__top">
          <header className="about__head">
            <h2 className="about__title" id="about-title">
              {/* two nowrap halves: the break is deterministic, so CSS knows the
                  title's exact line extent and can centre the links row on it */}
              {TITLE_PARTS.map((t, i) => (
                <span key={t}>
                  {i > 0 && " "}
                  <span className="about__t">{t}</span>
                </span>
              ))}
            </h2>
          </header>

          <figure className="about__photo">
            {/* plain <img>: the site is a static export with unoptimized images */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/ppic.png"
              width={500}
              height={600}
              alt="Portrait of SM Warisul Alam Rafin"
              loading="lazy"
              decoding="async"
            />
          </figure>

          <div className="about__bio">
            <p className="about__lede">
              <Bio text={BIO} />
            </p>
            <ul className="about__links">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a className="about__ul" href={l.href} {...ext(l.href)}>
                    {l.label}
                    <Arrow />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* experience: one dated timeline, current roles first */}
        <div className="about__block">
          <Label>experience</Label>
          <ol className="about__jobs">
            {JOBS.map((j) => (
              <li key={j.org} className={`about__job${j.roles.some((r) => r.ongoing) ? " is-now" : ""}`}>
                <p className="about__sub">
                  {j.href ? (
                    <a className="about__ul" href={j.href} {...ext(j.href)}>
                      {j.org}
                      <Arrow />
                    </a>
                  ) : (
                    j.org
                  )}
                  {j.kind && <span className="about__kind">{j.kind}</span>}
                </p>
                <ul className="about__roles">
                  {j.roles.map((r) => (
                    <li key={r.title} className={r.ongoing ? "is-now" : undefined}>
                      <span className="about__role">{r.title}</span>
                      <Dates role={r} />
                    </li>
                  ))}
                </ul>
                {j.text && <p className="about__text">{j.text}</p>}
              </li>
            ))}
          </ol>
        </div>

        {/* under nda: text and contact route in the left rail, one decorative
            plate on the right (aria-hidden + data-nosnippet). */}
        <div className="about__block about__block--nda" id="about-nda">
          <div className="about__ndaside">
            <Label>under nda</Label>
            <p className="about__sub">{NDA.title}</p>
            <p className="about__text">{NDA.text}</p>
            <ul className="about__links">
              <li>
                <a className="about__ul" href="#contact">
                  {NDA.ask}
                  <span aria-hidden="true">{" \u2192"}</span>
                </a>
              </li>
            </ul>
          </div>
          {/* the plate: an empty drawing area (terracotta Bayer dither) over a
              terracotta dimension line; purely decorative */}
          <div className="about__plate" aria-hidden="true" data-nosnippet>
            <i className="about__draw" />
            <div className="about__dim">
              <span>{NDA.dim}</span>
            </div>
          </div>
        </div>

        <div className="about__block">
          <Label>built &amp; running</Label>
          <div className="about__built">
            {/* one grouped list: the workshop lead row first (tinted), then the
                repositories; every name in mono, one name style */}
            <ul className="about__repos">
              <li>
                <a className="about__repo about__repo--feature" href={WORKSHOP.href} {...ext(WORKSHOP.href)}>
                  <span className="about__repo-name">
                    {WORKSHOP.name}
                    <Arrow />
                  </span>
                  <span className="about__repo-body">
                    <span className="about__repo-text">{WORKSHOP.text}</span>
                    <span className="about__legend">{WORKSHOP.legend}</span>
                  </span>
                </a>
              </li>
              {REPOS.map((r) => (
                <li key={r.name}>
                  <a className="about__repo" href={`${GH}${r.name}`} {...ext(GH)}>
                    <span className="about__repo-name">
                      {r.name}
                      <Arrow />
                    </span>
                    <span className="about__repo-text">{r.text}</span>
                  </a>
                </li>
              ))}
            </ul>

            <div className="about__lab">
              <p className="about__sub">Homelab</p>
              <p className="about__text">{HOMELAB_TEXT}</p>
              <ul className="about__chips">
                {HOMELAB.map((n) => (
                  <Chip key={n} name={n} />
                ))}
                <li className="about__chiplink">
                  <a className="about__ul" href={LAB.href} {...ext(LAB.href)}>
                    {LAB.label}
                    <Arrow />
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="about__block">
          <Label>stack</Label>
          <ul className="about__stack">
            {STACK.map((line) => (
              <li key={line[0]}>
                {/* separators are CSS (leading dot per item, clipped when an
                    item starts a wrapped line), so no line starts or ends with "·" */}
                <div className="about__stackrow">
                  {line.map((it) => (
                    <span key={it} className="about__nb">
                      {it}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
