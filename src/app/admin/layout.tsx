import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · VYBD admin" },
  robots: { index: false, follow: false },
};


/** Admin pages wait for a per-request access check; they are not expected to render instantly. */
export const instant = false;

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-col bg-paper">{children}</div>;
}
