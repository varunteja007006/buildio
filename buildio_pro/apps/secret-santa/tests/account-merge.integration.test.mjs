import assert from "node:assert/strict";
import { test } from "node:test";

import { api } from "../../../packages/games-convex-backend/convex/_generated/api.js";
import { app, fixtures, options, page } from "./account-merge-fixtures.mjs";

test(
  "registration preserves a drawn room, assignment chat, and guest preferences",
  options,
  async () => {
    const { guest, google, creds, room, join, state, source, merge, profile } =
      fixtures();
    const from = await guest("Guest Santa");
    const peer = await guest("Gift recipient");
    const to = await google("New Google user");
    const code = await room(from, "Drawn guest room");
    await join(peer, code);
    await from.client.mutation(api.user.setProfileEmoji, {
      app,
      token: from.token,
      emoji: "🦊",
    });
    assert.equal(
      (await from.client.mutation(api.secretSanta.runDraw, creds(from, code)))
        .success,
      true,
    );
    await from.client.mutation(api.secretSanta.transferHost, {
      ...creds(from, code),
      targetUserId: peer.userId,
    });

    const before = await state(from, code);
    const assignmentId = before.reveal.assignmentId;
    const thread = (person, id) => ({
      ...creds(person, code),
      assignmentId: id,
    });
    const messages = (person) =>
      person.client.query(api.santaChat.listMessages, {
        ...thread(person, assignmentId),
        view: "myMatch",
        paginationOpts: page,
      });
    const unread = (person) =>
      person.client.query(
        api.santaChat.getUnread,
        thread(person, assignmentId),
      );
    await from.client.mutation(api.secretSanta.setRevealConsent, {
      ...thread(from, assignmentId),
      version: before.reveal.version,
      approved: true,
    });
    await peer.client.mutation(api.santaChat.sendMessage, {
      ...thread(peer, (await state(peer, code)).reveal.assignmentId),
      message: "A gift hint",
    });
    const [message] = (await messages(from)).page;
    await from.client.mutation(api.santaChat.setReaction, {
      ...thread(from, assignmentId),
      messageId: message.id,
      reaction: "❤️",
    });
    await from.client.mutation(api.santaChat.markRead, {
      ...thread(from, assignmentId),
      view: "myMatch",
      through: (await unread(from)).myMatch.latest,
    });
    const savedMessages = (await messages(from)).page;
    const savedUnread = await unread(from);
    assert.equal(
      (await to.client.query(api.santaAccountMerge.preview, source(from)))
        .keepGuestName,
      true,
    );
    assert.equal((await merge(from, to)).status, "completed");

    const after = await state(to, code);
    assert.equal(after.room.ownerId, to.userId);
    assert.equal(after.room.hostId, peer.userId);
    assert.equal(after.drawn_at, before.drawn_at);
    assert.equal(after.reveal.assignmentId, assignmentId);
    assert.equal(after.reveal.approved, true);
    assert.deepEqual(after.my_recipient, before.my_recipient);
    assert.equal((await state(peer, code)).my_recipient.user_id, to.userId);
    assert.deepEqual((await messages(to)).page, savedMessages);
    assert.deepEqual(await unread(to), savedUnread);
    assert.equal((await profile(to)).username, "Guest Santa");
    assert.equal((await profile(to)).emoji, "🦊");
    assert.equal((await profile(from)).success, false);
    assert.equal(
      (await merge(from, to, { guestToken: "" })).status,
      "completed",
    );
    await to.client.mutation(api.auth.signOut, {
      refreshToken: to.refreshToken,
    });
    assert.equal((await merge(from, to)).status, "unavailable");
  },
);

test(
  "draw and schedule conflicts pause all transfers, then lobby duplicates keep every wishlist item",
  options,
  async () => {
    const { guest, google, creds, room, join, state, source, merge, profile } =
      fixtures();
    const from = await guest("Guest Wishlist");
    const to = await google("Established Google");
    const overlap = await room(to, "Shared drawn room");
    const other = await room(from, "Other guest room");
    const scheduled = await room(to, "Scheduled room");
    const add = (person, i) =>
      person.client.mutation(api.secretSanta.addWishItem, {
        ...creds(person, overlap),
        itemText: `Item ${i + 1}`,
      });
    await join(from, overlap);
    await join(from, scheduled);
    await to.client.mutation(api.secretSanta.scheduleDraw, {
      ...creds(to, scheduled),
      scheduledAt: Date.now() + 2 * 60 * 60 * 1000,
      timeZone: "UTC",
    });
    await Promise.all(
      Array.from({ length: 15 }, (_, i) =>
        Promise.all([add(to, i), add(from, i)]),
      ),
    );
    assert.equal(
      (await to.client.mutation(api.secretSanta.runDraw, creds(to, overlap)))
        .success,
      true,
    );
    const before = await state(from, overlap);

    const blocked = await merge(from, to);
    assert.equal(blocked.status, "blocked");
    assert.deepEqual(
      new Set(blocked.rooms.map((entry) => entry.reason)),
      new Set(["drawnOverlap", "scheduledRoster"]),
    );
    assert.deepEqual(await state(from, overlap), before);
    assert.equal((await state(to, other)).success, false);
    assert.equal((await profile(from)).success, true);

    await to.client.mutation(api.secretSanta.resetDraw, creds(to, overlap));
    assert.equal((await merge(from, to)).status, "blocked");
    await to.client.mutation(
      api.secretSanta.cancelDrawSchedule,
      creds(to, scheduled),
    );
    const preview = await to.client.query(
      api.santaAccountMerge.preview,
      source(from),
    );
    assert.equal(preview.keepGuestName, false);
    assert.equal(preview.wishlistCount, 15);
    assert.equal((await merge(from, to)).status, "completed");
    assert.equal((await state(to, overlap)).participants.length, 1);
    assert.equal((await state(to, scheduled)).participants.length, 1);
    assert.equal((await state(to, other)).room.ownerId, to.userId);
    assert.equal((await profile(to)).username, "Established Google");

    const peer = await guest("Wishlist viewer");
    await join(peer, overlap);
    await to.client.mutation(api.secretSanta.runDraw, creds(to, overlap));
    for (const [client, endpoint, args] of [
      [to.client, api.santaWishlists.mine, creds(to, overlap)],
      [
        peer.client,
        api.santaWishlists.participant,
        { ...creds(peer, overlap), targetUserId: to.userId },
      ],
      [peer.client, api.santaWishlists.recipient, creds(peer, overlap)],
    ]) {
      const first = await client.query(endpoint, {
        ...args,
        paginationOpts: page,
      });
      assert.equal(first.page.length, 20);
      assert.equal(first.isDone, false);
      const second = await client.query(endpoint, {
        ...args,
        paginationOpts: { ...page, cursor: first.continueCursor },
      });
      assert.equal(second.isDone, true);
      assert.equal(
        new Set([...first.page, ...second.page].map((item) => item._id)).size,
        30,
      );
    }
    await assert.rejects(add(to, 31), /up to 15 items/);
  },
);
