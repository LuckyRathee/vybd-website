import type { ReactNode } from "react";

/**
 * Marks content that is still open in docs/12-decisions-and-open-questions.md.
 * Every gap on the site uses this one component, so a search for "<Pending"
 * lists everything that must be filled in before launch.
 */
export function Pending({
  children,
  q: question,
  inline = false,
}: {
  children: ReactNode;
  /** The open question in docs/12, e.g. "Q15". */
  q?: string;
  inline?: boolean;
}) {
  if (inline) {
    return (
      <span className="rounded border-[2px] border-dashed border-ink/40 bg-white/60 px-1.5 font-mono text-[0.85em] text-muted">
        {children}
      </span>
    );
  }
  return (
    <div className="rounded-2xl border-[3px] border-dashed border-ink/40 bg-white/60 p-4">
      <p className="font-mono text-[0.6875rem] font-bold text-muted uppercase">
        To be confirmed{question ? ` · ${question}` : ""}
      </p>
      <div className="mt-1.5 text-sm leading-relaxed text-ink/80">{children}</div>
    </div>
  );
}
