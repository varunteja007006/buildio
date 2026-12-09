import { Button } from "@workspace/ui/components/button";
import { MoreAppsFooter } from "@workspace/ui/components/more-apps";
import Link from "next/link";

import { ThemeToggle } from "@/components/theme-toggle";

export default function Page() {
  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <main className="flex flex-1 flex-col items-center justify-center px-4 text-center">
        <h1 className="mb-4 text-5xl font-extrabold tracking-tight">Book</h1>
        <p className="mb-6 max-w-xl text-lg text-muted-foreground">
          Organize books, topics, folders, and rich-text notes in a reading
          workspace. This deployment uses shared collections; keep confidential
          material elsewhere.
        </p>
        <Button
          size="lg"
          nativeButton={false}
          render={<Link href="/home">Open my library</Link>}
        />
      </main>
      <MoreAppsFooter current="book">
        <p className="mt-6 border-t border-border p-4 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} Buildio.pro
        </p>
      </MoreAppsFooter>
    </div>
  );
}
