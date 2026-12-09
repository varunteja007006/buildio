import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Eggsy",
  description: "Privacy Policy for Eggsy, the Buildio egg tracker.",
  alternates: { canonical: "/eggsy/privacy-policy" },
};

export default function Page() {
  return <AppLegalPage appId="eggsy" document="privacy" homePath="/eggsy" />;
}
