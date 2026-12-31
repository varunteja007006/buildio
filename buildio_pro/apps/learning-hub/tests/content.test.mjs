import assert from "node:assert/strict";
import test from "node:test";

import {
  collectionOf,
  findModule,
  flatModules,
  neighbors,
  sectionOf,
  stripFirstH1,
  totals,
} from "../lib/content.ts";

const fixture = {
  generatedAt: 0,
  collections: [
    {
      id: "sa-learning-path",
      title: "SA Learning Path",
      description: "Complete study guide",
      sections: [
        {
          id: "phase-1",
          title: "Phase 1 — Fundamentals",
          modules: [
            {
              id: "sa-learning-path/01-fundamentals/01-system-design-basics",
              title: "System Design Basics",
              number: "1.1",
              file: "sa-learning-path/01-fundamentals/01-system-design-basics.md",
              readingMinutes: 9,
            },
            {
              id: "sa-learning-path/01-fundamentals/02-scalability",
              title: "Scalability",
              number: "1.2",
              file: "sa-learning-path/01-fundamentals/02-scalability.md",
              readingMinutes: 11,
            },
          ],
        },
        {
          id: "phase-2",
          title: "Phase 2 — Databases",
          modules: [
            {
              id: "sa-learning-path/02-databases/01-sql-basics",
              title: "SQL Basics",
              number: "2.1",
              file: "sa-learning-path/02-databases/01-sql-basics.md",
              readingMinutes: 8,
            },
          ],
        },
      ],
    },
    {
      id: "practice-notes",
      title: "Practice Notes",
      description: "Loose notes",
      sections: [
        {
          id: "notes",
          title: "Notes",
          modules: [
            {
              id: "practice-notes/notes/01-cache",
              title: "Caching",
              number: null,
              file: "practice-notes/notes/01-cache.md",
              readingMinutes: 5,
            },
          ],
        },
      ],
    },
  ],
};

test("flatModules preserves collection → section → module order", () => {
  assert.deepEqual(flatModules(fixture).map((m) => m.id), [
    "sa-learning-path/01-fundamentals/01-system-design-basics",
    "sa-learning-path/01-fundamentals/02-scalability",
    "sa-learning-path/02-databases/01-sql-basics",
    "practice-notes/notes/01-cache",
  ]);
});

test("findModule resolves by id and returns undefined otherwise", () => {
  const found = findModule(fixture, "sa-learning-path/02-databases/01-sql-basics");
  assert.equal(found?.title, "SQL Basics");
  assert.equal(findModule(fixture, "nope/missing"), undefined);
});

test("neighbors link across sections and collections", () => {
  const first = neighbors(fixture, "sa-learning-path/01-fundamentals/01-system-design-basics");
  assert.equal(first.prev, null);
  assert.equal(first.next?.id, "sa-learning-path/01-fundamentals/02-scalability");

  const crossSection = neighbors(fixture, "sa-learning-path/01-fundamentals/02-scalability");
  assert.equal(crossSection.prev?.id, "sa-learning-path/01-fundamentals/01-system-design-basics");
  assert.equal(crossSection.next?.id, "sa-learning-path/02-databases/01-sql-basics");

  const last = neighbors(fixture, "practice-notes/notes/01-cache");
  assert.equal(last.next, null);
  assert.equal(last.prev?.id, "sa-learning-path/02-databases/01-sql-basics");

  assert.deepEqual(neighbors(fixture, "unknown"), { prev: null, next: null });
});

test("collectionOf and sectionOf locate a module's parents", () => {
  const moduleId = "sa-learning-path/02-databases/01-sql-basics";
  assert.equal(collectionOf(fixture, moduleId)?.id, "sa-learning-path");
  assert.equal(sectionOf(fixture, moduleId)?.id, "phase-2");
  assert.equal(sectionOf(fixture, "nope"), undefined);
});

test("totals count collections, sections, modules and reading time", () => {
  assert.deepEqual(totals(fixture), {
    collections: 2,
    sections: 3,
    modules: 4,
    readingMinutes: 33,
  });
});

test("stripFirstH1 removes only the leading h1 and its blank lines", () => {
  assert.equal(stripFirstH1("# Title\n\nBody text\n"), "Body text\n");
  assert.equal(stripFirstH1("# Title\n## Keep me\n"), "## Keep me\n");
  assert.equal(stripFirstH1("Intro before heading\n# Not stripped\n"), "Intro before heading\n# Not stripped\n");
  assert.equal(stripFirstH1(""), "");
  assert.equal(stripFirstH1("## Only an h2\n"), "## Only an h2\n");
});
