import { Layers3 } from "lucide-react";
import Link from "next/link";

export function AppHeader() {
  return (
    <header className="w-full border-b">
      <div className="mx-auto flex h-16 w-full max-w-[100rem] items-center gap-2.5 px-6 text-sm font-semibold tracking-tight sm:px-10 lg:px-14">
        <Link
          className="inline-flex items-center gap-2.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          href="/"
        >
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Layers3 className="size-4" aria-hidden="true" />
          </span>
          E2E PMS
        </Link>
      </div>
    </header>
  );
}
