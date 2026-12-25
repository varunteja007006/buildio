import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Billezy",
  description: "Privacy Policy for Billezy, a Buildio app.",
  alternates: { canonical: "/privacy-policy" },
};

export default function Page() {
  return <AppLegalPage appId="billezy" document="privacy" showLinks={false} />;
}
