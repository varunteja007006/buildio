import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and Conditions | Poker Planner",
  description: "Terms and Conditions for Poker Planner, a Buildio app.",
  alternates: { canonical: "/terms-and-conditions" },
};

export default function Page() {
  return <AppLegalPage appId="poker-planner" document="terms" showLinks={false} />;
}
