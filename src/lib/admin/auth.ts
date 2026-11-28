import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "@/lib/supabase/admin";
import { sessionClient } from "@/lib/supabase/session";

export type StaffRole = "owner" | "staff";
export type Staff = { id: string; email: string; name: string; role: StaffRole };

/**
 * Who is signed in, if they are active staff. A valid login is not enough:
 * the person must also have an active row in admin_users. Cached per request,
 * so the layout and the page share one check.
 */
export const currentStaff = cache(async function currentStaff(): Promise<Staff | null> {
  // Access checks always run per request, never during prerendering.
  await connection();
  const supabase = await sessionClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const { data: row } = await db()
    .from("admin_users")
    .select("id, email, name, role, active")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!row || !row.active) return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role as StaffRole };
});

/**
 * Gate for every admin page and every admin action. Redirects to the login
 * page when the visitor is not active staff, or lacks the required role.
 */
export async function requireAdmin(role: StaffRole = "staff"): Promise<Staff> {
  const staff = await currentStaff();
  if (!staff) redirect("/admin/login");
  if (role === "owner" && staff.role !== "owner") redirect("/admin?denied=owner");
  return staff;
}
