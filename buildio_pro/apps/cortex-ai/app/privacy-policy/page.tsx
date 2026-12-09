import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Cortex",
  description: "Privacy Policy for Cortex, a Buildio app.",
};

export default function Page() {
  return <AppLegalPage appId="cortex-ai" document="privacy" />;
}
