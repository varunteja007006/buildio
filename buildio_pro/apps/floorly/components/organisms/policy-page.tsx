import Link from "next/link";
import type { ReactNode } from "react";

export function PolicyPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <Link href="/" className="text-sm text-primary">
        ← Back to Floorly
      </Link>
      <h1 className="mt-8 font-serif text-4xl font-semibold">{title}</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Updated {title === "Privacy at Floorly" ? 15 : 13} December 2026
      </p>
      <article className="mt-8 grid gap-7 text-base leading-relaxed text-foreground [&_h2]:mb-2 [&_h2]:font-serif [&_h2]:text-xl [&_h2]:font-semibold">
        {children}
      </article>
      <p className="mt-10 text-sm">
        Questions or account/data requests:{" "}
        <a className="underline" href="mailto:varunteja007006@gmail.com">
          varunteja007006@gmail.com
        </a>
      </p>
    </main>
  );
}
