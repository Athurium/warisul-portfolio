import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import NoiseLayer from "@/components/NoiseLayer";
import GroundLayer from "@/components/GroundLayer";
import { THEME_SCRIPT } from "@/lib/theme";

/* The three-font system is the core of the aesthetic:
   Instrument Serif (display) · Inter (body) · JetBrains Mono (code) */
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--ff-serif",
  display: "swap",
});
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--ff-sans",
  display: "swap",
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  style: ["normal", "italic"],
  variable: "--ff-mono",
  display: "swap",
});

const SITE_URL = "https://warisul.com";
const TITLE = "SM Warisul Alam Rafin — CVO at Orpheus · AI Architect";
const DESCRIPTION =
  "SM Warisul Alam Rafin is Chief Visionary Officer at Orpheus and founder of Athurium. Sysadmin turned DevOps, full-stack and AI architect building SaaS and LLMs.";
const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: "SM Warisul Alam Rafin — Chief Visionary Officer at Orpheus, founder of Athurium, AI architect",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "Warisul",
  authors: [{ name: "SM Warisul Alam Rafin", url: SITE_URL }],
  creator: "SM Warisul Alam Rafin",
  publisher: "SM Warisul Alam Rafin",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    url: SITE_URL + "/",
    siteName: "SM Warisul A. Rafin",
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_US",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  category: "technology",
  keywords: [
    "SM Warisul Alam Rafin",
    "Chief Visionary Officer",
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
  ],
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ebeae8" },
    { media: "(prefers-color-scheme: dark)", color: "#161513" },
  ],
  width: "device-width",
  initialScale: 1,
};

/* JSON-LD @graph — Person + Orpheus + Athurium + Job Notified + WebSite, linked
   by @id (Knowledge Graph + rich results). Source: owner-confirmed timeline.

   Career history uses schema.org's documented Role pattern (https://schema.org/Role,
   examples 1–2): the dated qualifier sits on an intermediate Role node that is
   attached through an ordinary property and points back through the SAME
   property. Person.worksFor has range Organization only, so Roles are NOT
   put there. Instead Person.worksFor stays a plain reference to the current
   employer (what Google reads), and each past/present position is an
   EmployeeRole under Organization.employee { EmployeeRole { employee: person,
   roleName, startDate, endDate } } — the same shape as the spec's
   Organization.member → OrganizationRole example. A role with no endDate is
   current; Job Notified's last role ends 2025-06.
   Freelance work has no organization, so it is a Role under Person.hasOccupation.
   Person.alumniOf is for schools and is deliberately not used for employers. */
const PERSON_ID = SITE_URL + "/#person";
const ORPHEUS_ID = "https://orpheusit.com/#organization";
const ATHURIUM_ID = "https://athurium.com/#organization";
const JOBNOTIFIED_ID = SITE_URL + "/#org-jobnotified";
const WEBSITE_ID = SITE_URL + "/#website";
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": PERSON_ID,
      name: "SM Warisul Alam Rafin",
      alternateName: ["SM Warisul A. Rafin", "Warisul Rafin", "Warisul"],
      url: SITE_URL + "/",
      image: {
        "@type": "ImageObject",
        url: SITE_URL + "/ppic.png",
      },
      jobTitle: "Chief Visionary Officer",
      description:
        "Chief Visionary Officer at Orpheus and founder of Athurium. A freelance full-stack developer and systems engineer since 2023, he started as a sysadmin and moved through DevOps to AI architecture.",
      worksFor: { "@id": ORPHEUS_ID },
      affiliation: { "@id": ATHURIUM_ID },
      hasOccupation: {
        "@type": "Role",
        roleName: "Full-Stack Developer & Systems Engineer",
        startDate: "2023-11",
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
      sameAs: [
        "https://github.com/wari-sul",
        "https://www.linkedin.com/in/warisul-rafin",
        "https://blog.warisul.com",
      ],
    },
    {
      "@type": "Organization",
      "@id": ORPHEUS_ID,
      name: "Orpheus",
      url: "https://orpheusit.com/",
      description: "A software and AI studio.",
      employee: [
        {
          "@type": "EmployeeRole",
          roleName: "Senior Backend Developer",
          startDate: "2026-06",
          endDate: "2026-09",
          employee: { "@id": PERSON_ID },
        },
        {
          "@type": "EmployeeRole",
          roleName: "Director of the SaaS Department",
          startDate: "2026-09",
          endDate: "2026-11",
          employee: { "@id": PERSON_ID },
        },
        {
          "@type": "EmployeeRole",
          roleName: "Chief Visionary Officer",
          startDate: "2026-11",
          employee: { "@id": PERSON_ID },
        },
      ],
    },
    {
      "@type": "Organization",
      "@id": ATHURIUM_ID,
      name: "Athurium",
      url: "https://athurium.com/",
      description:
        "A product lab building software products, open source, datasets, LLM experiments, and model training and fine-tuning.",
      foundingDate: "2025-07",
      founder: { "@id": PERSON_ID },
    },
    {
      "@type": "Organization",
      "@id": JOBNOTIFIED_ID,
      name: "Job Notified",
      description:
        "A SaaS that brings real-time, personalized gig alerts from freelance platforms into one dashboard.",
      employee: [
        {
          "@type": "EmployeeRole",
          roleName: "Senior Backend Developer",
          startDate: "2025-01",
          endDate: "2025-04",
          employee: { "@id": PERSON_ID },
        },
        {
          "@type": "EmployeeRole",
          roleName: "Chief Operating Officer",
          startDate: "2025-04",
          endDate: "2025-06",
          employee: { "@id": PERSON_ID },
        },
      ],
    },
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      url: SITE_URL + "/",
      name: "SM Warisul Alam Rafin",
      description: DESCRIPTION,
      inLanguage: "en",
      publisher: { "@id": PERSON_ID },
      author: { "@id": PERSON_ID },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${inter.variable} ${jetbrainsMono.variable}`}
      // THEME_SCRIPT sets data-theme before hydration
      suppressHydrationWarning
    >
      <head>
        {/* resolve light/dark before first paint — no flash of the wrong theme */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* hero safety mark: the intro may hold the hero back for at most
            700ms; after that it shows by CSS alone (see globals.css). No
            script at all → the hero simply stands as written. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "document.documentElement.classList.add('hero-wait');setTimeout(function(){var h=document.documentElement;if(!h.classList.contains('hero-go'))h.classList.add('hero-late')},700)",
          }}
        />
      </head>
      <body>
        <Providers>
          <GroundLayer />
          {children}
          <NoiseLayer />
        </Providers>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </body>
    </html>
  );
}
