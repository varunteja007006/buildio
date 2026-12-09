import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and Conditions | Cortex",
  description: "Terms and Conditions for Cortex, a Buildio app.",
};

export default function Page() {
  return <AppLegalPage appId="cortex-ai" document="terms" />;
}
