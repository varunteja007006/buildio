import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and Conditions | Varun Teja K",
  description: "Terms and Conditions for Varun Teja K, a Buildio app.",
  alternates: { canonical: "/terms-and-conditions" },
};

export default function Page() {
  return <AppLegalPage appId="portfolio" document="terms" showLinks={false} />;
}
