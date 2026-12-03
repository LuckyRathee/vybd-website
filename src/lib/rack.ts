import type { Design, VersionKey } from "@/lib/types";

export type RackItem = {
  key: string;
  design: Design;
  version: VersionKey;
  colour: string;
  label: string;
};

/** One hanger per version (paired designs) or per colour (single hoodies). */
export function rackItems(designs: Design[], max = 12): RackItem[] {
  const items: RackItem[] = [];
  for (const d of designs) {
    if (d.hasVersions) {
      for (const v of d.versions) {
        items.push({ key: `${d.slug}-${v.key}`, design: d, version: v.key, colour: d.colour.name, label: `${d.name} · ${v.label}` });
      }
    } else {
      for (const c of d.colours) {
        items.push({
          key: `${d.slug}-${c.name}`,
          design: d,
          version: "a",
          colour: c.name,
          label: d.colours.length > 1 ? `${d.name} · ${c.name}` : d.name,
        });
      }
    }
  }
  return items.slice(0, max);
}
