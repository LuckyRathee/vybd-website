import type { Metadata, Viewport } from "next";
import { Anton, Instrument_Serif, Permanent_Marker, Space_Grotesk, Space_Mono } from "next/font/google";
import { BagDrawer } from "@/components/bag-drawer";
import { BagProvider } from "@/components/bag-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getDesigns } from "@/lib/catalogue";
import "./globals.css";

/* Type system: docs/04-design-direction.md */
const anton = Anton({ variable: "--font-anton", subsets: ["latin"], weight: "400" });
const serif = Instrument_Serif({ variable: "--font-instrument", subsets: ["latin"], weight: "400", style: ["italic", "normal"] });
const marker = Permanent_Marker({ variable: "--font-marker-hand", subsets: ["latin"], weight: "400" });
const mono = Space_Mono({ variable: "--font-space-mono", subsets: ["latin"], weight: ["400", "700"] });
const body = Space_Grotesk({ variable: "--font-space", subsets: ["latin"], weight: ["400", "500", "700"] });

export const metadata: Metadata = {
  title: {
    default: "VYBD · Heavyweight hoodies",
    template: "%s · VYBD",
  },
  description:
    "Heavyweight 350 GSM hoodies with a relaxed oversized fit and large illustrated artwork.",
};

export const viewport: Viewport = {
  themeColor: "#0e0e0e",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const designs = await getDesigns();
  const fonts = [anton, serif, marker, mono, body].map((f) => f.variable).join(" ");
  return (
    <html lang="en-IN" className={`${fonts} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-paper focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <BagProvider designs={designs}>
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <BagDrawer />
        </BagProvider>
        <div aria-hidden className="grain" />
      </body>
    </html>
  );
}
