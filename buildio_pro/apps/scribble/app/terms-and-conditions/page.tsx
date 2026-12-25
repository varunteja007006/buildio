import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and Conditions | Scribble",
  description: "Terms and Conditions for Scribble, a Buildio app.",
  alternates: { canonical: "/terms-and-conditions" },
};

export default function Page() {
  return <AppLegalPage appId="scribble" document="terms" showLinks={false} />;
}
