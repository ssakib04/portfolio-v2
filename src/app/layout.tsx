import type { Metadata, Viewport } from "next";

import { ExperienceProvider } from "@/components/experience/experience-provider";
import { SmoothScroll } from "@/components/experience/smooth-scroll";
import { SiteHeader } from "@/components/layout/site-header";
import { Stage } from "@/components/stage/stage";
import { site, siteUrl } from "@/config/site";
import { fontVariables } from "@/lib/fonts";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: {
    default: site.name,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.name }],
  creator: site.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_US",
    title: site.name,
    description: site.description,
  },
  twitter: { card: "summary_large_image", title: site.name, description: site.description },
};

export const viewport: Viewport = {
  themeColor: site.themeColor,
  colorScheme: "dark",
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <ExperienceProvider>
          <a
            href="#main"
            className="eyebrow sr-only z-(--z-overlay) focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:bg-surface focus:px-3 focus:py-2 focus:text-fg"
          >
            Skip to content
          </a>
          <Stage />
          <SiteHeader />
          <main id="main" className="relative z-(--z-content)">
            {children}
          </main>
          <SmoothScroll />
        </ExperienceProvider>
      </body>
    </html>
  );
}
