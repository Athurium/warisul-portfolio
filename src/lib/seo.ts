import type { Job } from "./facts";
import { facts } from "./facts";

export const SITE_URL = "https://warisul.com";
export const SITE_NAME = facts.short;
export const TITLE = "SM Warisul A. Rafin - building software, AI & apps";
export const DESCRIPTION =
  "SM Warisul Alam Rafin builds software, AI systems, websites and apps. Chief Vision Officer at Orpheus Pvt. Ltd. and founder of Athurium.";
export const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: "SM Warisul Alam Rafin — AI Architect. Your idea. Your language. Your rules. Sysadmin + DevOps + Full-Stack + AI.",
};
export const KEYWORDS = [
  "SM Warisul Alam Rafin",
  "Chief Vision Officer",
  "Orpheus",
  "Athurium",
  "AI architect",
  "on-prem LLMs",
  "DevOps",
  "cloud",
  "Linux",
  "Proxmox",
  "SaaS",
  "full-stack",
];

const PERSON_ID = `${SITE_URL}/#person`;
const ORPHEUS_ID = "https://orpheuslimited.com/#organization";
const ATHURIUM_ID = "https://athurium.com/#organization";
const JOBNOTIFIED_ID = `${SITE_URL}/#org-jobnotified`;
const WEBSITE_ID = `${SITE_URL}/#website`;

/* Job dates are written as "Mon YYYY" in facts.js; schema.org wants YYYY-MM. */
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const isoMonth = (label: string) => {
  const [name, year] = label.split(" ");
  const index = MONTHS.indexOf(name);
  if (index < 0 || !/^\d{4}$/.test(year ?? "")) {
    throw new Error(`Unexpected job date "${label}" in src/data/facts.js`);
  }
  return `${year}-${String(index + 1).padStart(2, "0")}`;
};

const jobByOrg = (org: string): Job => {
  const found = facts.jobs.find((j) => j.org === org);
  if (!found) throw new Error(`src/data/facts.js is missing ${org}`);
  return found;
};

const employeeRoles = (job: Job) =>
  job.roles
    .slice()
    .reverse()
    .map(([roleName, from, to]) => ({
      "@type": "EmployeeRole",
      roleName,
      startDate: isoMonth(from),
      ...(to === "present" ? {} : { endDate: isoMonth(to) }),
      employee: { "@id": PERSON_ID },
    }));

const orpheus = jobByOrg(facts.org);
const athurium = jobByOrg("Athurium");
const notified = jobByOrg("Job Notified");
const freelanceRole = jobByOrg("Freelance").roles[0];

/* JSON-LD @graph — Person + Orpheus + Athurium + Job Notified + WebSite, linked
   by @id. Career dates come from facts.js; wording is from the current site's
   owner-confirmed metadata. Roles use schema.org's Role pattern: current work
   sits on Person.worksFor, dated positions on Organization.employee, and
   freelance work on Person.hasOccupation. */
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": PERSON_ID,
      name: facts.name,
      alternateName: [facts.short, "Warisul Rafin", "Warisul"],
      url: `${SITE_URL}/`,
      image: {
        "@type": "ImageObject",
        url: `${SITE_URL}/ppic.png`,
      },
      jobTitle: facts.role,
      description:
        "Chief Vision Officer at Orpheus Pvt. Ltd. and founder of Athurium. A freelance full-stack developer and systems engineer since 2023, he started as a sysadmin and moved through DevOps to AI architecture.",
      worksFor: { "@id": ORPHEUS_ID },
      affiliation: { "@id": ATHURIUM_ID },
      hasOccupation: {
        "@type": "Role",
        roleName: freelanceRole[0],
        startDate: isoMonth(freelanceRole[1]),
        hasOccupation: {
          "@type": "Occupation",
          name: "Software Engineer",
        },
      },
      knowsAbout: [
        "AI Architecture",
        "On-premises LLMs",
        "LLM Fine-tuning",
        "Agentic AI Workflows",
        "SaaS",
        "Full-stack Development",
        "DevOps",
        "Cloud Computing",
        "Systems Administration",
        "Virtualization",
        "Containerization",
        "Linux",
        "Proxmox",
        "Docker",
        "Next.js",
        "React",
        "TypeScript",
        "Python",
      ],
      sameAs: facts.links.map(([, url]) => url),
    },
    {
      "@type": "Organization",
      "@id": ORPHEUS_ID,
      name: orpheus.short ?? orpheus.org,
      legalName: orpheus.org,
      url: new URL(facts.orgUrl).href,
      description: "A software and AI studio.",
      employee: employeeRoles(orpheus),
    },
    {
      "@type": "Organization",
      "@id": ATHURIUM_ID,
      name: athurium.org,
      url: new URL(athurium.url ?? `${SITE_URL}/`).href,
      description:
        "A product lab building software products, open source, datasets, LLM experiments, and model training and fine-tuning.",
      foundingDate: isoMonth(athurium.roles[0][1]),
      founder: { "@id": PERSON_ID },
    },
    {
      "@type": "Organization",
      "@id": JOBNOTIFIED_ID,
      name: notified.org,
      description: notified.text,
      employee: employeeRoles(notified),
    },
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      url: `${SITE_URL}/`,
      name: facts.name,
      description: DESCRIPTION,
      inLanguage: "en",
      publisher: { "@id": PERSON_ID },
      author: { "@id": PERSON_ID },
    },
  ],
};

export const structuredDataJson = JSON.stringify(structuredData).replace(
  /</g,
  "\\u003c",
);
