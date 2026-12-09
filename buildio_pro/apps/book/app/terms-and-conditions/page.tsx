import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and Conditions | Book",
  description: "Terms and Conditions for Book, a Buildio app.",
};

export default function Page() {
  return <AppLegalPage appId="book" document="terms" />;
}
