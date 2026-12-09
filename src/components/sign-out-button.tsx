"use client";

import { useTransition } from "react";
import { signOutCustomer } from "@/app/(store)/account/actions";
import { forgetAccountBag } from "@/components/bag-provider";

/** Signs out and takes the bag off this device (it stays saved on the account). */
export function SignOutButton() {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await signOutCustomer();
          forgetAccountBag();
          window.location.assign("/");
        })
      }
      className="font-mono text-xs font-bold uppercase underline underline-offset-2 disabled:opacity-50"
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
