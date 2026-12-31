import { Button } from "@workspace/ui/components/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** Shared shell for the privacy and terms pages (floorly-style bespoke pages). */
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto max-w-3xl px-1 py-10">
      <Button
        variant="ghost"
        size="sm"
        nativeButton={false}
        render={<Link href="/" aria-label="Back to Learning Hub home" />}
      >
        <ArrowLeft aria-hidden="true" /> Learning Hub
      </Button>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Last updated {updated}
      </p>
      <article className="mt-8 grid gap-7 text-base leading-relaxed [&_h2]:text-lg [&_h2]:font-semibold [&_section]:grid [&_section]:gap-2">
        {children}
      </article>
      <p className="mt-10 text-sm">
        Questions or data requests:{" "}
        <a
          className="font-medium text-primary underline underline-offset-4"
          href="mailto:varunteja007006@gmail.com"
        >
          varunteja007006@gmail.com
        </a>
      </p>
    </main>
  );
}
