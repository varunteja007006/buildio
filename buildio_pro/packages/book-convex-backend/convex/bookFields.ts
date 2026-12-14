import { ConvexError } from "convex/values";

import type { Doc } from "./_generated/dataModel";

/** Longest allowed book title (after trimming). */
const MAX_TITLE_LENGTH = 200;

/** Validates and patches only the fields that actually changed. */
export function pickChangedFields(
  book: Doc<"books">,
  patch: Partial<Pick<Doc<"books">, "title" | "doc">>,
): Partial<Pick<Doc<"books">, "title" | "doc">> {
  const changed: Partial<Pick<Doc<"books">, "title" | "doc">> = {};
  if (patch.title !== undefined && patch.title !== book.title) {
    changed.title = patch.title;
  }
  if (patch.doc !== undefined && patch.doc !== book.doc) {
    changed.doc = patch.doc;
  }
  return changed;
}

/** Validates a trimmed title, returning it or throwing a clean error. */
export function validatedTitle(title: string): string {
  if (title.length === 0) {
    throw new ConvexError("Book title cannot be empty");
  }
  if (title.length > MAX_TITLE_LENGTH) {
    throw new ConvexError(
      `Book title must be at most ${MAX_TITLE_LENGTH} characters`,
    );
  }
  return title;
}
