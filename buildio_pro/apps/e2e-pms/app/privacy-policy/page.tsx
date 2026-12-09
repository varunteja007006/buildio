import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | E2E PMS",
  description: "Privacy Policy for E2E PMS, a Buildio app.",
  alternates: { canonical: "/privacy-policy" },
};

export default function Page() {
  return <AppLegalPage appId="e2e-pms" document="privacy" />;
}
