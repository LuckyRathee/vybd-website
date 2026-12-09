import { CouponForm, CouponList } from "@/components/admin/coupons";
import { PageHeader, Panel } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { COUPON_COLUMNS, type Coupon } from "@/lib/coupons";
import { db } from "@/lib/supabase/admin";

/** Admin pages wait for a per-request access check; they are not expected to render instantly. */
export const instant = false;

export default async function AdminCouponsPage() {
  const staff = await requireAdmin();
  const { data } = await db().from("coupons").select(COUPON_COLUMNS).order("created_at", { ascending: false });
  const coupons = (data ?? []) as Coupon[];
  const canEdit = staff.role === "owner";

  return (
    <div className="space-y-6">
      <PageHeader title={<>Cou<em>pons</em></>} sub="Discount codes customers enter at checkout" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <Panel title={`Codes (${coupons.length})`}>
          <CouponList coupons={coupons} canEdit={canEdit} />
        </Panel>
        {canEdit ? (
          <CouponForm />
        ) : (
          <Panel title="New code">
            <p className="text-sm">Only the owner can create or change codes.</p>
          </Panel>
        )}
      </div>
    </div>
  );
}
