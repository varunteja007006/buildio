"use node";

import { ConvexError, v } from "convex/values";
import { AccessToken, TrackSource } from "livekit-server-sdk";

import { internal } from "./_generated/api";
import { action, env } from "./_generated/server";

export const token = action({
  args: { officeId: v.id("offices") },
  returns: v.object({
    token: v.string(),
    url: v.string(),
    identity: v.string(),
  }),
  handler: async (
    ctx,
    { officeId },
  ): Promise<{ token: string; url: string; identity: string }> => {
    const access = await ctx.runMutation(internal.voiceAccess.authorize, {
      officeId,
    });
    const url = env.LIVEKIT_URL;
    const key = env.LIVEKIT_API_KEY;
    const secret = env.LIVEKIT_API_SECRET;
    if (!url || !key || !secret)
      throw new ConvexError(
        "Voice is not configured yet. Ask the office host to connect LiveKit.",
      );
    if (!url.startsWith("wss://"))
      throw new ConvexError("LiveKit must use a secure wss:// address.");
    const token = new AccessToken(key, secret, {
      identity: access.identity,
      name: access.name,
      ttl: "5m",
    });
    token.addGrant({
      roomJoin: true,
      room: access.room,
      canSubscribe: true,
      canPublish: true,
      canPublishData: false,
      canPublishSources: [TrackSource.MICROPHONE],
    });
    return { token: await token.toJwt(), url, identity: access.identity };
  },
});
