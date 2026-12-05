import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { Suspense } from "react";
import { SiteHeader, SiteHeaderFallback } from "@/components/SiteHeader";
import { IntegrationFooter } from "@/components/IntegrationFooter";
import "./globals.css";

const body = Space_Grotesk({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const code = JetBrains_Mono({ variable: "--font-code", subsets: ["latin"], weight: ["400", "500", "700"] });

export const metadata: Metadata = {
  title: { default: "LeadFlow", template: "%s | LeadFlow" },
  description: "Lead capture and routing pipeline with a step-by-step execution log.",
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
      </body>
    </html>
  );
}
