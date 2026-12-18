import { SettingsForm, type Settings } from "@/components/admin/settings-form";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { shiprocketKeys } from "@/lib/shiprocket";
import { db } from "@/lib/supabase/admin";


/** Admin pages wait for a per-request access check; they are not expected to render instantly. */
export const instant = false;

export default async function AdminSettingsPage() {
  const staff = await requireAdmin();
  const { data } = await db()
    .from("site_settings")
    .select("announcement, shipping_fee, free_shipping_threshold, support_email, support_whatsapp, support_hours, shiprocket_pickup, parcel_weight_g, box_length_cm, box_breadth_cm, box_height_cm")
    .eq("id", true)
    .single();

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title={<>Set<em>tings</em></>} sub="Store-wide" />
      <SettingsForm settings={data as Settings} canEdit={staff.role === "owner"} shiprocketLogin={shiprocketKeys().ready} />
    </div>
  );
}
