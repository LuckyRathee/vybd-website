import { BagDrawer } from "@/components/bag-drawer";
import { BagProvider } from "@/components/bag-provider";
import { IntroGate } from "@/components/intro-gate";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getDesigns } from "@/lib/catalogue";

/** Shop chrome: header, footer and the bag. The admin has its own layout. */
export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const designs = await getDesigns();
  return (
    <BagProvider designs={designs}>
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-paper focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      {/* Reading progress along the top edge */}
      <div aria-hidden className="scroll-progress pointer-events-none fixed inset-x-0 top-0 z-[70] h-1 bg-red" />
      <SiteHeader />
      <main id="main" className="flex-1 overflow-x-clip">
        {children}
      </main>
      <SiteFooter />
      <BagDrawer />
      <IntroGate designs={designs} />
    </BagProvider>
  );
}
