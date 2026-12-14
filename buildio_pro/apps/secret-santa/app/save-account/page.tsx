import type { Metadata } from "next";

import { GuestAccountUpgrade } from "@/components/guest-account-upgrade";

export const metadata: Metadata = {
  title: "Save your account | Secret Santa",
  robots: { index: false },
};

export default function SaveAccountPage() {
  return <GuestAccountUpgrade />;
}
