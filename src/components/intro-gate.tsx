import Image from "next/image";
import { IntroControl } from "@/components/intro-control";
import { findPhoto } from "@/components/product-visual";
import type { Design } from "@/lib/types";

/** Pairs whose artwork faces each other look best locked together. */
const PREFER = ["phoenix-rise", "butterfly", "floral-twin"];

type Side = { url: string; alt: string };

/** Version A and B cut-outs of one design, or null when no design has both. */
export function introPair(designs: Design[]): [Side, Side] | null {
  const ranked = [...designs].sort((x, y) => rank(x.slug) - rank(y.slug));
  for (const d of ranked) {
    if (!d.hasVersions) continue;
    const a = findPhoto(d, "cutout", "a");
    const b = findPhoto(d, "cutout", "b");
    if (a?.version === "a" && b?.version === "b") {
      return [
        { url: a.url, alt: a.alt },
        { url: b.url, alt: b.alt },
      ];
    }
  }
  return null;
}

function rank(slug: string) {
  const i = PREFER.indexOf(slug);
  return i === -1 ? PREFER.length : i;
}

/*
 * Runs before the overlay is painted: plays the intro once per browser
 * session, and never for people who ask for reduced motion.
 */
const DECIDE = `try{var h=document.documentElement;if(sessionStorage.getItem("vybd-intro")||matchMedia("(prefers-reduced-motion: reduce)").matches){h.dataset.intro="seen"}else{h.dataset.intro="play";sessionStorage.setItem("vybd-intro","1")}}catch(e){document.documentElement.dataset.intro="seen"}`;

/**
 * Opening scene: two hoodies arrive locked together at the sleeves, the
 * magnetic clasp opens, and they part like curtains to reveal the store.
 * Choreographed in CSS (globals.css, "Intro gate") so it starts at first
 * paint and always ends, even if scripts are slow.
 */
export function IntroGate({ designs }: { designs: Design[] }) {
  const pair = introPair(designs);
  if (!pair) return null;
  const [left, right] = pair;

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: DECIDE }} />
      <div className="intro-gate" aria-hidden>
        <div className="ig-glow" />
        <div className="ig-half ig-half-l">
          <div className="ig-hoodie">
            <Image src={left.url} alt="" fill priority sizes="(min-width: 768px) 340px, 44vw" />
            <div className="ig-strap">
              <span className="ig-stud" />
              <span className="ig-plate" />
            </div>
          </div>
        </div>
        <div className="ig-half ig-half-r">
          <div className="ig-hoodie">
            <Image src={right.url} alt="" fill priority sizes="(min-width: 768px) 340px, 44vw" />
            <div className="ig-strap">
              <span className="ig-plate" />
              <span className="ig-stud" />
            </div>
          </div>
        </div>
        <div className="ig-ring" />
        <p className="ig-mark font-logo">VYBD</p>
        <p className="ig-line font-mono">Unlocking the drop</p>
      </div>
      <IntroControl />
    </>
  );
}
