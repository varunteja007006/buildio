import { AppLegalPage } from "@workspace/ui/components/app-legal-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Book",
  description: "Privacy Policy for Book, a Buildio app.",
};

export default function Page() {
  return <AppLegalPage appId="book" document="privacy" />;
}
