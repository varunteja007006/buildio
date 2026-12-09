import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Housie",
  description: "Privacy Policy for Housie, a Buildio app.",
  alternates: { canonical: "/privacy-policy" },
};

export default function Page() {
  return <AppLegalPage appId="housie-game" document="privacy" />;
}
