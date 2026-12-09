import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and Conditions | Housie",
  description: "Terms and Conditions for Housie, a Buildio app.",
  alternates: { canonical: "/terms-and-conditions" },
};

export default function Page() {
  return <AppLegalPage appId="housie-game" document="terms" />;
}
