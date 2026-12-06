import Link from "next/link";
import type { ComponentProps, CSSProperties, ReactNode } from "react";

type Variant = "primary" | "secondary" | "dark";

const variantClass: Record<Variant, string> = {
  primary: "bg-red text-white",
  secondary: "bg-white text-ink",
  dark: "bg-ink text-paper",
};

const buttonBase =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-[14px] border-[3px] border-ink px-5 font-bold tracking-wide uppercase text-[0.9375rem] whitespace-nowrap shadow-hard transition-[transform,box-shadow] duration-100 active:translate-x-[3px] active:translate-y-[3px] active:shadow-hard-sm disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-x-0 disabled:active:translate-y-0 disabled:active:shadow-hard";

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${buttonBase} ${variantClass[variant]} ${className}`} {...props} />;
}

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={`${buttonBase} ${variantClass[variant]} ${className}`} {...props} />;
}

/** Rotated label for facts and states ("350 GSM", "New", "Sold out"). */
export function Sticker({
  children,
  tone = "dark",
  rotate = -3,
  className = "",
}: {
  children: ReactNode;
  tone?: "dark" | "red" | "violet" | "paper";
  rotate?: number;
  className?: string;
}) {
  const tones = {
    dark: "bg-ink text-paper",
    red: "bg-red text-white",
    violet: "bg-violet text-ink",
    paper: "bg-paper text-ink",
  };
  return (
    <span
      style={{ transform: `rotate(${rotate}deg)` }}
      className={`inline-block border-[3px] border-ink px-3 py-1 font-display text-[0.9375rem] tracking-[0.03em] whitespace-nowrap uppercase shadow-hard-sm ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Chip({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-block rounded-full border-[2.5px] border-ink bg-white px-3 py-0.5 font-mono text-[0.6875rem] font-bold tracking-[0.06em] uppercase ${className}`}
    >
      {children}
    </span>
  );
}

/** Sideways-scrolling strip of short facts between sections. */
export function Ticker({
  items,
  className = "",
  tone = "ink",
  reverse = false,
}: {
  items: string[];
  className?: string;
  tone?: "ink" | "red";
  reverse?: boolean;
}) {
  const emTones = tone === "red" ? ["text-ink", "text-paper", "text-ink"] : ["text-violet", "text-blue", "text-paper"];
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((item, i) => (
        <span key={i} className="flex items-center">
          <span className={`mx-5 ${tone === "red" ? "text-ink" : "text-red"}`}>✦</span>
          {i % 2 ? (
            <em
              className={`font-serif text-[1.35em] leading-none font-normal tracking-normal normal-case ${emTones[Math.floor(i / 2) % 3]}`}
            >
              {item}
            </em>
          ) : (
            item
          )}
        </span>
      ))}
    </div>
  );
  return (
    <div
      className={`overflow-hidden border-y-[3px] border-ink ${tone === "red" ? "bg-red" : "bg-ink"} py-2.5 font-display text-[1.375rem] tracking-[0.02em] text-paper uppercase ${className}`}
    >
      <div className={`flex w-max ${reverse ? "animate-[ticker-rev_32s_linear_infinite]" : "animate-ticker"}`}>
        {row(false)}
        {row(true)}
        {row(true)}
        {row(true)}
      </div>
    </div>
  );
}

export function SectionTitle({
  children,
  className = "",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <h2
      style={style}
      className={`mix font-display text-[2.5rem] leading-[0.95] tracking-[0.005em] uppercase md:text-6xl ${className}`}
    >
      {children}
    </h2>
  );
}
