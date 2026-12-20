import { and, count, eq, isNull, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { topics } from "@/lib/db/schema/topics";
import { softDeleteTopicCascade } from "@/lib/documents/container-cascade";
import { requireActiveWorkspace } from "@/lib/require-active-workspace";
import { slugify } from "@/lib/slug";
import { NAME_MAX_LENGTH } from "@/lib/text-limits";

type Params = { params: Promise<{ id: string }> };

function activeTopic(id: string, workspaceId: string) {
  return and(
    eq(topics.id, id),
    eq(topics.workspaceId, workspaceId),
    isNull(topics.deletedAt),
  );
}

function topicNotFound() {
  return NextResponse.json(
    { success: false, error: "Topic not found" },
    { status: 404 },
  );
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { workspace, response } =
      await requireActiveWorkspace("withSuccessFlag");
    if (response) return response;

    const { id } = await params;

    const body = await request.json().catch(() => null);
    const newName = typeof body?.name === "string" ? body.name.trim() : "";

    if (!newName) {
      return NextResponse.json(
        { success: false, error: "Topic name is required" },
        { status: 400 },
      );
    }
    if (newName.length > NAME_MAX_LENGTH)
      return NextResponse.json(
        {
          success: false,
          error: `Topic name must be at most ${NAME_MAX_LENGTH} characters`,
        },
        { status: 400 },
      );

    const slug = slugify(newName);
    if (!slug) {
      return NextResponse.json(
        { success: false, error: "Topic name must contain letters or numbers" },
        { status: 400 },
      );
    }

    const [existing] = await db
      .select({ id: topics.id })
      .from(topics)
      .where(activeTopic(id, workspace.id));
    if (!existing) return topicNotFound();

    const [{ slugCount }] = await db
      .select({ slugCount: count() })
      .from(topics)
      .where(
        and(
          eq(topics.workspaceId, workspace.id),
          isNull(topics.deletedAt),
          eq(topics.slug, slug),
          // exclude self
          sql`${topics.id} <> ${id}`,
        ),
      );

    if (slugCount > 0) {
      return NextResponse.json(
        { success: false, error: "A topic with this name already exists" },
        { status: 409 },
      );
    }

    const [topic] = await db
      .update(topics)
      .set({ name: newName, slug })
      .where(activeTopic(id, workspace.id))
      .returning();
    if (!topic) return topicNotFound();

    return NextResponse.json({ topic });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const { workspace, response } =
      await requireActiveWorkspace("withSuccessFlag");
    if (response) return response;

    const { id } = await params;

    return await db.transaction(async (tx) => {
      const [topic] = await tx
        .select({ id: topics.id })
        .from(topics)
        .where(activeTopic(id, workspace.id))
        .for("update");
      if (!topic) return topicNotFound();

      await softDeleteTopicCascade(tx, topic.id);
      return NextResponse.json({ success: true, id });
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 },
    );
  }
}
