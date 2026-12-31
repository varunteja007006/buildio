// Pure content-contract helpers. No manifest.json import here — `lib/manifest.ts`
// binds them to the generated manifest so `tests/*.test.mjs` can exercise this
// module with inline fixtures (node --test cannot resolve app JSON imports).

export type ManifestModule = {
  /** `<collection>/<relative path without .md>` — stable progress key. */
  id: string;
  title: string;
  /** Leading `NN.M` from the h1 or filename, else null. */
  number: string | null;
  /** Path under `content/`, e.g. `sa-learning-path/01-fundamentals/01-x.md`. */
  file: string;
  readingMinutes: number;
};

export type ManifestSection = {
  id: string;
  title: string;
  modules: ManifestModule[];
};

export type ManifestCollection = {
  id: string;
  title: string;
  description: string;
  sections: ManifestSection[];
};

export type LearningManifest = {
  generatedAt: number;
  collections: ManifestCollection[];
};

/** Every module in reading order: collection → section → module. */
export function flatModules(manifest: LearningManifest): ManifestModule[] {
  const modules: ManifestModule[] = [];
  for (const collection of manifest.collections) {
    for (const section of collection.sections) {
      modules.push(...section.modules);
    }
  }
  return modules;
}

export function findModule(
  manifest: LearningManifest,
  moduleId: string,
): ManifestModule | undefined {
  return flatModules(manifest).find((module) => module.id === moduleId);
}

export function neighbors(
  manifest: LearningManifest,
  moduleId: string,
): { prev: ManifestModule | null; next: ManifestModule | null } {
  const modules = flatModules(manifest);
  const index = modules.findIndex((module) => module.id === moduleId);
  if (index === -1) return { prev: null, next: null };
  return {
    prev: index > 0 ? (modules[index - 1] ?? null) : null,
    next: index < modules.length - 1 ? (modules[index + 1] ?? null) : null,
  };
}

export function collectionOf(
  manifest: LearningManifest,
  moduleId: string,
): ManifestCollection | undefined {
  return manifest.collections.find((collection) =>
    collection.sections.some((section) =>
      section.modules.some((module) => module.id === moduleId),
    ),
  );
}

export function sectionOf(
  manifest: LearningManifest,
  moduleId: string,
): ManifestSection | undefined {
  for (const collection of manifest.collections) {
    const section = collection.sections.find((candidate) =>
      candidate.modules.some((module) => module.id === moduleId),
    );
    if (section) return section;
  }
  return undefined;
}

export function totals(manifest: LearningManifest): {
  collections: number;
  sections: number;
  modules: number;
  readingMinutes: number;
} {
  const modules = flatModules(manifest);
  const sections = manifest.collections.reduce(
    (count, collection) => count + collection.sections.length,
    0,
  );
  return {
    collections: manifest.collections.length,
    sections,
    modules: modules.length,
    readingMinutes: modules.reduce((sum, module) => sum + module.readingMinutes, 0),
  };
}

/**
 * Drop the document's leading h1 (title is rendered by the page header).
 * Only strips when an h1 is the first content line; leaves later headings.
 */
export function stripFirstH1(markdown: string): string {
  return markdown.replace(/^\s{0,3}#\s+[^\n]*\n+/, "");
}
