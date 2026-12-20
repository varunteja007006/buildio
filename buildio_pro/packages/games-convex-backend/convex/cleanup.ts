import { v } from "convex/values";

import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { getMatch } from "./lib/scribbleMatch";
import { presence } from "./presence";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const SCRIBBLE_CLEANUP_BATCH = 300;
const SCRIBBLE_STROKE_BATCH = 10;
const SCRIBBLE_MATCH_BATCH = 10;

const POKER_STORY_BATCH = 25;
const POKER_VOTE_BATCH = 200;
const STORY_IDLE_MS = 2 * HOUR_MS;
const RESULTS_RETENTION_MS = 7 * DAY_MS;

async function deleteStory(ctx: MutationCtx, story: Doc<"poker_stories">) {
  await ctx.db.delete(story._id);
  await ctx.scheduler.runAfter(0, internal.cleanup.deleteStoryVotes, {
    storyId: story._id,
  });
}

export const deleteStaleStories = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx): Promise<null> => {
    const now = Date.now();
    const cutoff = now - STORY_IDLE_MS;
    const stories = await ctx.db
      .query("poker_stories")
      .withIndex("by_status_and_last_activity_at", (q) =>
        q.eq("status", "started").lt("last_activity_at", cutoff),
      )
      .take(POKER_STORY_BATCH);

    for (const story of stories) {
      // The old vote update path did not record activity timestamps.
      if (story.last_activity_at === undefined) {
        await ctx.db.patch(story._id, { last_activity_at: now });
        continue;
      }

      // Presence returns an online guest first, otherwise the guest who
      // disconnected most recently.
      const [latest] = await presence.listRoom(ctx, story.roomId, false, 1);
      const lastSeen = latest?.online ? now : (latest?.lastDisconnected ?? 0);
      if (lastSeen >= cutoff) {
        await ctx.db.patch(story._id, { last_activity_at: lastSeen });
      } else {
        await deleteStory(ctx, story);
      }
    }
    if (stories.length === POKER_STORY_BATCH) {
      await ctx.scheduler.runAfter(0, internal.cleanup.deleteStaleStories, {});
    }
    return null;
  },
});

export const clearStoriesAndPoints = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx): Promise<null> => {
    const now = Date.now();
    const stories = await ctx.db
      .query("poker_stories")
      .withIndex("by_status_and_completed_at", (q) =>
        q
          .eq("status", "completed")
          .lt("completed_at", now - RESULTS_RETENTION_MS),
      )
      .take(POKER_STORY_BATCH);

    for (const story of stories) {
      // Give legacy results the full retention window from discovery.
      if (story.completed_at === undefined) {
        await ctx.db.patch(story._id, { completed_at: now });
      } else {
        await deleteStory(ctx, story);
      }
    }
    if (stories.length === POKER_STORY_BATCH) {
      await ctx.scheduler.runAfter(
        0,
        internal.cleanup.clearStoriesAndPoints,
        {},
      );
    }
    return null;
  },
});

export const deleteStoryVotes = internalMutation({
  args: { storyId: v.id("poker_stories") },
  returns: v.null(),
  handler: async ({ db, scheduler }, { storyId }): Promise<null> => {
    if (await db.get(storyId)) return null;

    const votes = await db
      .query("poker_story_points")
      .withIndex("by_story", (q) => q.eq("storyId", storyId))
      .take(POKER_VOTE_BATCH);

    for (const vote of votes) await db.delete(vote._id);
    if (votes.length === POKER_VOTE_BATCH) {
      await scheduler.runAfter(0, internal.cleanup.deleteStoryVotes, {
        storyId,
      });
    }
    return null;
  },
});

export const deleteOldScribbleMatches = internalMutation({
  args: {},
  returns: v.null(),
  handler: async ({ db, scheduler }): Promise<null> => {
    const cutoff = Date.now() - RESULTS_RETENTION_MS;
    const matches = await db
      .query("scribble_room_matches")
      .withIndex("by_phase_and_endsAt", (q) =>
        q.eq("phase", "finished").lt("endsAt", cutoff),
      )
      .take(SCRIBBLE_MATCH_BATCH);

    for (const match of matches) await db.delete(match._id);
    if (matches.length === SCRIBBLE_MATCH_BATCH) {
      await scheduler.runAfter(
        0,
        internal.cleanup.deleteOldScribbleMatches,
        {},
      );
    }
    return null;
  },
});

// Delete chats older than 24 hours via the by_created_at index.
export const deleteOldChats = internalMutation({
  args: {},
  returns: v.null(),
  handler: async ({ db, scheduler }) => {
    const cutoff = Date.now() - DAY_MS;

    const oldChats = await db
      .query("scribble_messages")
      .withIndex("by_created_at", (q) => q.lt("created_at", cutoff))
      .take(SCRIBBLE_CLEANUP_BATCH);
    for (const chat of oldChats) {
      await db.delete(chat._id);
    }
    if (oldChats.length === SCRIBBLE_CLEANUP_BATCH) {
      await scheduler.runAfter(0, internal.cleanup.deleteOldChats, {});
    }
    return null;
  },
});

async function deleteExpiredStroke(
  ctx: MutationCtx,
  line: Doc<"scribble_strokes">,
  cutoff: number,
) {
  if (line.updated_at !== undefined && line.updated_at >= cutoff) return;
  const match = await getMatch(ctx, line.roomId);
  if (match && match.phase !== "finished" && match.canvasId === line.canvasId) {
    return;
  }
  await ctx.db.delete(line._id);
}

const strokeCleanupArgs = {
  cursor: v.optional(v.string()),
  cutoff: v.optional(v.number()),
};

export const deleteOldScribbleLines = internalMutation({
  args: strokeCleanupArgs,
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    const cutoff = args.cutoff ?? Date.now() - DAY_MS;
    const lines = await ctx.db
      .query("scribble_strokes")
      .withIndex("by_created_at", (q) =>
        q.gt("created_at", undefined).lt("created_at", cutoff),
      )
      .paginate({
        cursor: args.cursor ?? null,
        numItems: SCRIBBLE_STROKE_BATCH,
        maximumBytesRead: 4 * 1024 * 1024,
      });

    for (const line of lines.page) await deleteExpiredStroke(ctx, line, cutoff);
    if (!lines.isDone) {
      await ctx.scheduler.runAfter(0, internal.cleanup.deleteOldScribbleLines, {
        cursor: lines.continueCursor,
        cutoff,
      });
    }
    return null;
  },
});

export const deleteLegacyScribbleLines = internalMutation({
  args: strokeCleanupArgs,
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    const cutoff = args.cutoff ?? Date.now() - DAY_MS;
    const lines = await ctx.db
      .query("scribble_strokes")
      .withIndex("by_created_at", (q) =>
        q.eq("created_at", undefined).lt("_creationTime", cutoff),
      )
      .paginate({
        cursor: args.cursor ?? null,
        numItems: SCRIBBLE_STROKE_BATCH,
        maximumBytesRead: 4 * 1024 * 1024,
      });

    for (const line of lines.page) await deleteExpiredStroke(ctx, line, cutoff);
    if (!lines.isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.cleanup.deleteLegacyScribbleLines,
        {
          cursor: lines.continueCursor,
          cutoff,
        },
      );
    }
    return null;
  },
});

// A continuation queued before the exchange-aware sweep deployed may still
// carry a cursor for the old query. Restart instead of using that cursor.
export const deleteOldSantaData = internalMutation({
  args: {
    phase: v.optional(v.string()),
    cursor: v.optional(v.string()),
    cutoff: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx): Promise<null> => {
    await ctx.scheduler.runAfter(0, internal.santaRetention.sweep, {});
    return null;
  },
});

export const deleteOldTeamReactions = internalMutation({
  args: {},
  returns: v.null(),
  handler: async ({ db, scheduler }): Promise<null> => {
    const cutoff = Date.now() - HOUR_MS;
    const reactions = await db
      .query("poker_reactions")
      .withIndex("by_creation_time", (q) => q.lt("_creationTime", cutoff))
      .take(POKER_VOTE_BATCH);
    for (const reaction of reactions) await db.delete(reaction._id);
    if (reactions.length === POKER_VOTE_BATCH) {
      await scheduler.runAfter(0, internal.cleanup.deleteOldTeamReactions, {});
    }
    return null;
  },
});
