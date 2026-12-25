import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and Conditions | Expense Tracker",
  description: "Terms and Conditions for Expense Tracker, a Buildio app.",
};

export default function Page() {
  return <AppLegalPage appId="expense-tracker" document="terms" showLinks={false} />;
}
