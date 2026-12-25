import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Scribble",
  description: "Privacy Policy for Scribble, a Buildio app.",
  alternates: { canonical: "/privacy-policy" },
};

export default function Page() {
  return <AppLegalPage appId="scribble" document="privacy" showLinks={false} />;
}
