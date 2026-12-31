import { Button } from "@workspace/ui/components/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

type NeighborModule = { id: string; title: string };

export function PrevNextNav({
  prev,
  next,
}: {
  prev: NeighborModule | null;
  next: NeighborModule | null;
}) {
  return (
    <nav
      aria-label="Module navigation"
      className="my-8 grid gap-3 border-t pt-6 sm:grid-cols-2"
    >
      {prev ? (
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={
            <Link href={`/${prev.id}`} className="items-start justify-start">
              <ArrowLeft aria-hidden="true" />
              <span className="grid text-start">
                <span className="text-xs text-muted-foreground">Previous</span>
                <span className="font-medium">{prev.title}</span>
              </span>
            </Link>
          }
        />
      ) : (
        <span />
      )}
      {next ? (
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={
            <Link
              href={`/${next.id}`}
              className="col-start-2 items-start justify-end"
            >
              <span className="grid text-end">
                <span className="text-xs text-muted-foreground">Next</span>
                <span className="font-medium">{next.title}</span>
              </span>
            </Link>
          }
        />
      ) : (
        <span />
      )}
    </nav>
  );
}
