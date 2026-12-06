import { printMethodLabel } from "@/lib/format";
import type { Design } from "@/lib/types";

/**
 * Garment facts recorded as Decided in docs/12. The fabric blend is left out
 * until it is confirmed (Q11).
 */
export function SpecTiles({ design }: { design?: Design }) {
  const tiles: { title: string; note: string }[] = [
    { title: "350 GSM", note: "Heavyweight" },
    { title: "Relaxed", note: "Premium oversized fit" },
    {
      title: design?.printMethod ? printMethodLabel[design.printMethod] : "Print",
      note: design?.printMethod ? "Artwork finish" : "DTF or embroidery",
    },
  ];
  if (!design || design.garmentType === "zipper") {
    tiles.push({ title: "Metal zip", note: "On zip styles" });
  }

  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {tiles.map((t) => (
        <li key={t.title} className="rounded-2xl border-[3px] border-ink bg-white px-4 py-3.5 shadow-hard-sm">
          <p className="font-display text-[1.625rem] leading-none uppercase">{t.title}</p>
          <p className="mt-1.5 font-mono text-[0.6875rem] text-muted uppercase">{t.note}</p>
        </li>
      ))}
    </ul>
  );
}
