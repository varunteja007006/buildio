import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and Conditions | E2E PMS",
  description: "Terms and Conditions for E2E PMS, a Buildio app.",
  alternates: { canonical: "/terms-and-conditions" },
};

export default function Page() {
  return <AppLegalPage appId="e2e-pms" document="terms" />;
}
