import { BookOpen, Clock, Layers } from "lucide-react";

import { CollectionsOverview } from "@/components/collections/collections-overview";
import { HeroProgress } from "@/components/progress/hero-progress";
import { ProgressDashboard } from "@/components/progress/progress-dashboard";
import { totals } from "@/lib/content";
import { manifest } from "@/lib/manifest";

export default function HomePage() {
  const summary = totals(manifest);

  return (
    <main className="py-8">
      <section className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="max-w-2xl">
          <p className="text-sm font-medium uppercase tracking-wide text-primary">
            Solution Architect learning path
          </p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight">
            Learning Hub
          </h1>
          <p className="mt-3 text-base leading-7 text-muted-foreground">
            Notes, guides and interview-ready examples for the SA learning
            path, organized into phases you can read end to end. Progress is
            saved to your Google account, so you can pick up on any device.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2 text-sm text-muted-foreground">
            <StatChip icon={<BookOpen aria-hidden="true" />} label={`${summary.modules} modules`} />
            <StatChip icon={<Layers aria-hidden="true" />} label={`${summary.sections} phases`} />
            <StatChip icon={<Clock aria-hidden="true" />} label={`~${summary.readingMinutes} min reading`} />
          </ul>
        </div>
        <HeroProgress totalModules={summary.modules} />
      </section>

      <section aria-labelledby="progress-heading" className="mt-10">
        <h2 id="progress-heading" className="mb-4 text-xl font-semibold tracking-tight">
          Your progress
        </h2>
        <ProgressDashboard manifest={manifest} />
      </section>

      <section aria-labelledby="collections-heading" className="mt-10">
        <h2 id="collections-heading" className="mb-4 text-xl font-semibold tracking-tight">
          Learning paths
        </h2>
        <CollectionsOverview manifest={manifest} />
      </section>
    </main>
  );
}

function StatChip({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <li className="flex items-center gap-1.5 rounded-full border bg-muted/40 px-3 py-1 [&_svg]:size-3.5">
      {icon}
      {label}
    </li>
  );
}
