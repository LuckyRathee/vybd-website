import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/admin/login-form";
import { Logo } from "@/components/site-header";

export const metadata: Metadata = { title: "Sign in" };

export default function AdminLoginPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <Link href="/" aria-label="VYBD shop">
          <Logo />
        </Link>
        <div className="mt-6 rounded-2xl border-[3px] border-ink bg-white p-6 shadow-hard">
          <h1 className="mix font-display text-4xl leading-none uppercase">
            Staff <em>only</em>
          </h1>
          <p className="mt-2 mb-5 text-sm text-muted">Sign in to manage designs, stock and orders.</p>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
