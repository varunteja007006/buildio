import fs from "node:fs";
import path from "node:path";

import { Badge } from "@workspace/ui/components/badge";
import { Clock } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import { ModuleCompletionControl } from "@/components/reading/module-completion-control";
import { ModuleOpenTracker } from "@/components/reading/module-open-tracker";
import { PrevNextNav } from "@/components/reading/prev-next-nav";
import { ReaderScrollProgress } from "@/components/reading/reader-scroll-progress";
import {
  collectionOf,
  findModule,
  neighbors,
  sectionOf,
  stripFirstH1,
  type ManifestModule,
} from "@/lib/content";
import { manifest } from "@/lib/manifest";

export const dynamicParams = false;

type RouteParams = { collection: string; module: string[] };

export function generateStaticParams(): RouteParams[] {
  const params: RouteParams[] = [];
  for (const collection of manifest.collections) {
    for (const section of collection.sections) {
      for (const entry of section.modules) {
        const relative = entry.id.slice(collection.id.length + 1);
        params.push({ collection: collection.id, module: relative.split("/") });
      }
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const found = await resolveModule(params);
  if (!found) return {};
  return { title: found.title, description: `Reading notes: ${found.title}` };
}

async function resolveModule(
  params: Promise<RouteParams>,
): Promise<ManifestModule | undefined> {
  const { collection, module: segments } = await params;
  return findModule(manifest, `${collection}/${segments.join("/")}`);
}

async function loadModuleMarkdown(found: ManifestModule): Promise<string> {
  const filePath = path.join(process.cwd(), "content", found.file);
  const raw = await fs.promises.readFile(filePath, "utf8");
  // The page header renders the title, so the md's first h1 is dropped here.
  return stripFirstH1(raw);
}

export default async function ModulePage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const found = await resolveModule(params);
  if (!found) notFound();

  const markdown = await loadModuleMarkdown(found);
  const { prev, next } = neighbors(manifest, found.id);
  const section = sectionOf(manifest, found.id);
  const collection = collectionOf(manifest, found.id);

  return (
    <div className="flex gap-6">
      <AppSidebar collections={manifest.collections} />
      <ReaderScrollProgress />
      <ModuleOpenTracker moduleId={found.id} />
      <article className="min-w-0 flex-1 py-6">
        <ModuleHeader entry={found} sectionTitle={section?.title} collectionTitle={collection?.title} />
        <MarkdownRenderer markdown={markdown} />
        <ModuleCompletionControl moduleId={found.id} />
        <PrevNextNav prev={prev} next={next} />
      </article>
    </div>
  );
}

function ModuleHeader({
  entry,
  sectionTitle,
  collectionTitle,
}: {
  entry: ManifestModule;
  sectionTitle?: string;
  collectionTitle?: string;
}) {
  return (
    <header className="mb-6 border-b pb-6">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        {entry.number && (
          <Badge variant="secondary" className="tabular-nums">
            {entry.number}
          </Badge>
        )}
        {sectionTitle && <span>{sectionTitle}</span>}
        {collectionTitle && (
          <span className="hidden sm:inline">· {collectionTitle}</span>
        )}
        <span className="ms-auto flex items-center gap-1">
          <Clock className="size-3.5" aria-hidden="true" />
          {entry.readingMinutes} min read
        </span>
      </div>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">
        {entry.title}
      </h1>
    </header>
  );
}
