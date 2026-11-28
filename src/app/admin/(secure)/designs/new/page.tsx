import Link from "next/link";
import { NewDesignForm } from "@/components/admin/new-design-form";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";

/** Admin pages wait for a per-request access check; they are not expected to render instantly. */
export const instant = false;

export default async function NewDesignPage() {
  await requireAdmin();
  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/admin/designs" className="font-mono text-xs font-bold uppercase underline underline-offset-2">
        ← All designs
      </Link>
      <PageHeader title={<>New <em>design</em></>} sub="Starts as a draft" />
      <NewDesignForm />
    </div>
  );
}
