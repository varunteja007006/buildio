import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Meal Card Finder",
  description: "Privacy Policy for Meal Card Finder, a Buildio app.",
  alternates: { canonical: "/privacy-policy" },
};

export default function Page() {
  return <AppLegalPage appId="meal-card-finder" document="privacy" />;
}
