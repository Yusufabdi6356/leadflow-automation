import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { Suspense } from "react";
import { SiteHeader, SiteHeaderFallback } from "@/components/SiteHeader";
import { IntegrationFooter } from "@/components/IntegrationFooter";
import "./globals.css";

const body = Space_Grotesk({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const code = JetBrains_Mono({ variable: "--font-code", subsets: ["latin"], weight: ["400", "500", "700"] });

const SITE_URL = "https://lead-automation-two-steel.vercel.app";
const DESCRIPTION = "Lead capture and routing pipeline: validate, dedupe, enrich, classify, score, append to a sheet and alert Slack, with a step-by-step execution log.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "LeadFlow: lead capture and routing pipeline", template: "%s | LeadFlow" },
  description: DESCRIPTION,
  robots: { index: true, follow: true },
  openGraph: { type: "website", siteName: "LeadFlow", title: "LeadFlow: lead capture and routing pipeline", description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: "LeadFlow", description: DESCRIPTION },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "LeadFlow",
  url: SITE_URL,
  description: DESCRIPTION,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Any",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${code.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-lg border-2 border-ink bg-yellow px-3 py-2 font-bold text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to content
        </a>
        <Suspense fallback={<SiteHeaderFallback />}>
          <SiteHeader />
        </Suspense>
        <main id="main" className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-8 pb-16 sm:px-6 lg:px-7 lg:pt-10">
          {children}
        </main>
        <IntegrationFooter />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}
