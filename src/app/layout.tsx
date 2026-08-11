import type { Metadata } from "next";
import Script from "next/script";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import NoiseLayer from "@/components/NoiseLayer";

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

export const metadata: Metadata = {
  title: "SM WARISUL A. RAFIN · Software & AI Solutions",
  description:
    "Enterprise-grade software and AI, built exclusively around your business — never the other way around. — SM WARISUL A. RAFIN builds software, AI solutions, websites and apps.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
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
      </body>
    </html>
  );
}
