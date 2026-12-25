import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Expense Tracker",
  description: "Privacy Policy for Expense Tracker, a Buildio app.",
};

export default function Page() {
  return <AppLegalPage appId="expense-tracker" document="privacy" showLinks={false} />;
}
