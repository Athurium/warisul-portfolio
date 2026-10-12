import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import NoiseLayer from "@/components/NoiseLayer";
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
const TITLE = "SM WARISUL A. RAFIN — Software & AI Solutions";
const DESCRIPTION =
  "Your business logic, engineered into enterprise systems. Owned by you. Controlled by you. No compromises. No platform dependencies. I build software, AI solutions, websites and apps.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "Warisul",
  authors: [{ name: "SM WARISUL ALAM RAFIN", url: SITE_URL }],
  creator: "SM WARISUL ALAM RAFIN",
  publisher: "SM WARISUL ALAM RAFIN",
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
    siteName: "SM WARISUL A. RAFIN",
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_US",
    // TODO: add a real /og.png (1200x630) — see public/README.md
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    // TODO: add a real /og.png (1200x630) — see public/README.md
  },
  icons: {
    icon: {
      url: "/assets/logo.svg",
      type: "image/svg+xml",
    },
  },
  category: "technology",
  keywords: [
    "software",
    "AI solutions",
    "web development",
    "app development",
    "Next.js",
    "GSAP",
    "portfolio",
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

/* JSON-LD Person schema — Knowledge Graph + rich results.
   Source: maintainer-provided bio data. */
const personSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "SM WARISUL ALAM RAFIN",
  url: SITE_URL + "/",
  image: SITE_URL + "/ppic.png",
  jobTitle:
    "IT Professional | SysOps | Cloud Architect | DevOps Engineer | Web Developer",
  description:
    "Versatile IT professional specializing in systems administration, cloud architecture, DevOps practices, and web development.",
  knowsAbout: [
    "SysOps",
    "Cloud Computing",
    "DevOps",
    "SRE",
    "Web Development",
    "Network Administration",
    "Cybersecurity",
    "AI/ML",
    "Virtualization",
    "Containerization",
    "Linux",
    "Proxmox",
    "Docker",
    "Kubernetes",
    "React",
    "Node.js",
    "Python",
  ],
  sameAs: [
    "https://github.com/wari-sul",
    "https://www.linkedin.com/in/warisul-rafin",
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
      </head>
      <body>
        <Providers>
          {children}
          <NoiseLayer />
        </Providers>
        {/* Cloudflare Turnstile (Formgrid bot protection) */}
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js"
          strategy="afterInteractive"
          async
          defer
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }}
        />
      </body>
    </html>
  );
}
