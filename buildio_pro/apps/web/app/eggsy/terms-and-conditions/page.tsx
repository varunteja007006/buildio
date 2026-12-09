import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and Conditions | Eggsy",
  description: "Terms and Conditions for Eggsy, the Buildio egg tracker.",
  alternates: { canonical: "/eggsy/terms-and-conditions" },
};

export default function Page() {
  return <AppLegalPage appId="eggsy" document="terms" homePath="/eggsy" />;
}
