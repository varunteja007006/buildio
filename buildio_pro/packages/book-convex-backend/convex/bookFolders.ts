import { ConvexError, v } from "convex/values";

import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireGoogleUser } from "./auth";

/** Upper bound for the list scan; folders are bounded by the count rules. */
const MAX_FOLDERS = 1000;

/** Maximum number of main (top-level) folders. */
const MAX_MAIN_FOLDERS = 10;

/** Maximum nesting depth; a main folder is depth 1, so 6 nodes per chain. */
const MAX_DEPTH = 6;

/** Longest allowed folder name (after trimming). */
const MAX_NAME_LENGTH = 80;

/** Step cap when walking up the ancestor chain to compute depth. */
const MAX_ANCESTOR_STEPS = 20;

/** Bounded sibling scan for duplicate-name checks under a parent. */
const MAX_SIBLING_SCAN = 200;

/** Upper bound of the per-folder book scan when unfiled on folder delete. */
const MAX_BOOKS = 500;

/** Computes the depth of a folder (main folder = 1), guarding against cycles. */
async function folderDepth(
  ctx: MutationCtx,
  folder: Doc<"book_folders">,
): Promise<number> {
  let depth = 1;
  let current = folder;
  const visited = new Set<Id<"book_folders">>([current._id]);
  while (current.parent_id !== undefined) {
    if (visited.has(current.parent_id)) {
      throw new Error("Folder hierarchy cycle detected");
    }
    visited.add(current.parent_id);
    if (visited.size > MAX_ANCESTOR_STEPS) {
      throw new Error("Folder hierarchy is too deep");
    }
    const parent = await ctx.db.get(current.parent_id);
    if (parent === null) {
      break;
    }
    current = parent;
    depth++;
  }
  return depth;
}

/** Checks whether a sibling of `excludeId` (or any folder) already uses `name`. */
async function hasSiblingNamed(
  ctx: MutationCtx,
  topicId: Id<"book_topics">,
  parentId: Id<"book_folders"> | undefined,
  name: string,
  excludeId?: Id<"book_folders">,
): Promise<boolean> {
  if (parentId !== undefined) {
    const siblings = await ctx.db
      .query("book_folders")
      .withIndex("by_parent", (q) => q.eq("parent_id", parentId))
      .take(MAX_SIBLING_SCAN);
    return siblings.some(
      (sibling) => sibling.name === name && sibling._id !== excludeId,
    );
  }
  // The by_parent index only covers documents where parent_id is defined, so
  // top-level folders are found via the per-topic created-at scan. The full
  // bounded scan is needed because nested folders interleave with top-level
  // ones in creation order.
  const folders = await ctx.db
    .query("book_folders")
    .withIndex("by_topic_created", (q) => q.eq("topic_id", topicId))
    .order("asc")
    .take(MAX_FOLDERS);
  return folders.some(
    (folder) =>
      folder.parent_id === undefined &&
      folder.name === name &&
      folder._id !== excludeId,
  );
}

/** Lists every folder of a topic, in creation order. */
export const list = query({
  args: { topicId: v.id("book_topics") },
  returns: v.array(
    v.object({
      id: v.id("book_folders"),
      name: v.string(),
      parentId: v.union(v.id("book_folders"), v.null()),
      createdAt: v.number(),
      isFavorite: v.boolean(),
    }),
  ),
  handler: async (ctx, args) => {
    await requireGoogleUser(ctx);
    const folders = await ctx.db
      .query("book_folders")
      .withIndex("by_topic_created", (q) => q.eq("topic_id", args.topicId))
      .order("asc")
      .take(MAX_FOLDERS);
    return folders.map((folder) => ({
      id: folder._id,
      name: folder.name,
      parentId: folder.parent_id ?? null,
      createdAt: folder.created_at,
      isFavorite: folder.is_favorite === true,
    }));
  },
});

/** Creates a folder in a topic, enforcing depth, main-folder count, and names. */
export const create = mutation({
  args: {
    topicId: v.id("book_topics"),
    name: v.string(),
    parentId: v.optional(v.id("book_folders")),
  },
  returns: v.id("book_folders"),
  handler: async (ctx, args) => {
    await requireGoogleUser(ctx);
    const name = args.name.trim();
    if (name.length === 0) {
      throw new ConvexError("Folder name cannot be empty");
    }
    if (name.length > MAX_NAME_LENGTH) {
      throw new ConvexError(
        `Folder name must be at most ${MAX_NAME_LENGTH} characters`,
      );
    }

    if (args.parentId !== undefined) {
      const parent = await ctx.db.get(args.parentId);
      if (parent === null) {
        throw new ConvexError("Parent folder not found");
      }
      const parentDepth = await folderDepth(ctx, parent);
      if (parentDepth + 1 > MAX_DEPTH) {
        throw new ConvexError(
          "Maximum folder nesting depth (5 levels) reached",
        );
      }
    } else {
      // Main-folder count is per topic; the per-topic created-at scan stays
      // bounded and the top-level filter stays in the handler because the
      // by_parent index cannot match undefined parent_id values.
      const recent = await ctx.db
        .query("book_folders")
        .withIndex("by_topic_created", (q) => q.eq("topic_id", args.topicId))
        .order("asc")
        .take(MAX_MAIN_FOLDERS + 1);
      const topLevelCount = recent.filter(
        (folder) => folder.parent_id === undefined,
      ).length;
      if (topLevelCount >= MAX_MAIN_FOLDERS) {
        throw new ConvexError("Maximum of 10 main folders reached");
      }
    }

    if (await hasSiblingNamed(ctx, args.topicId, args.parentId, name)) {
      throw new ConvexError("A folder with this name already exists here");
    }

    return await ctx.db.insert("book_folders", {
      name,
      parent_id: args.parentId,
      topic_id: args.topicId,
      created_at: Date.now(),
    });
  },
});

/** Renames a folder, rejecting empty names and sibling duplicates. */
export const rename = mutation({
  args: { id: v.id("book_folders"), name: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireGoogleUser(ctx);
    const folder = await ctx.db.get(args.id);
    if (folder === null) {
      throw new Error("Folder not found");
    }
    const name = args.name.trim();
    if (name.length === 0) {
      throw new ConvexError("Folder name cannot be empty");
    }
    if (name.length > MAX_NAME_LENGTH) {
      throw new ConvexError(
        `Folder name must be at most ${MAX_NAME_LENGTH} characters`,
      );
    }
    if (
      await hasSiblingNamed(
        ctx,
        folder.topic_id,
        folder.parent_id,
        name,
        args.id,
      )
    ) {
      throw new ConvexError("A folder with this name already exists here");
    }
    await ctx.db.patch(args.id, { name });
    return null;
  },
});

/** Deletes a folder plus its nested descendants; contained books are unfiled. Idempotent. */
export const remove = mutation({
  args: { id: v.id("book_folders") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireGoogleUser(ctx);
    const target = await ctx.db.get(args.id);
    if (target === null) {
      // Already gone; deleting is idempotent.
      return null;
    }

    const all = await ctx.db
      .query("book_folders")
      .withIndex("by_created_at")
      .order("asc")
      .take(MAX_FOLDERS);
    const childrenOf = new Map<Id<"book_folders">, Id<"book_folders">[]>();
    for (const folder of all) {
      if (folder.parent_id === undefined) continue;
      const siblings = childrenOf.get(folder.parent_id);
      if (siblings) {
        siblings.push(folder._id);
      } else {
        childrenOf.set(folder.parent_id, [folder._id]);
      }
    }

    // Breadth-first collection of the subtree rooted at the target folder.
    const toDelete: Id<"book_folders">[] = [args.id];
    let frontier = toDelete;
    while (frontier.length > 0) {
      const next: Id<"book_folders">[] = [];
      for (const id of frontier) {
        for (const childId of childrenOf.get(id) ?? []) {
          next.push(childId);
        }
      }
      toDelete.push(...next);
      frontier = next;
    }
    for (const id of toDelete) {
      // Unfile the books inside deleted folders instead of destroying
      // them; the per-folder index scan keeps the extra work bounded.
      const books = await ctx.db
        .query("books")
        .withIndex("by_folder_created", (q) => q.eq("folder_id", id))
        .take(MAX_BOOKS);
      for (const book of books) {
        await ctx.db.patch(book._id, { folder_id: undefined });
      }
      await ctx.db.delete(id);
    }
    return null;
  },
});

/** Marks or unmarks a folder as a favorite. */
export const setFavorite = mutation({
  args: { id: v.id("book_folders"), favorite: v.boolean() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireGoogleUser(ctx);
    const folder = await ctx.db.get(args.id);
    if (folder === null) {
      throw new ConvexError("Folder not found");
    }
    if (folder.is_favorite !== args.favorite) {
      await ctx.db.patch(args.id, { is_favorite: args.favorite });
    }
    return null;
  },
});
