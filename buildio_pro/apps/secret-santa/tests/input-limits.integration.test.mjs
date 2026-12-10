import assert from "node:assert/strict";
import process from "node:process";
import test from "node:test";

import { ConvexHttpClient } from "convex/browser";

import { api } from "../../../packages/games-convex-backend/convex/_generated/api.js";

const url = process.env.SECRET_SANTA_TEST_CONVEX_URL;

test(
  "Santa names and wishlists enforce limits without changing other apps",
  {
    skip:
      !url && "Set SECRET_SANTA_TEST_CONVEX_URL to a local Convex deployment",
  },
  async () => {
    const target = new URL(url);
    assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(target.hostname));
    const client = new ConvexHttpClient(target.origin);
    await assert.rejects(
      client.mutation(api.user.createUser, {
        app: "santa",
        name: "a".repeat(41),
      }),
      /up to 40 characters/,
    );
    const user = await client.mutation(api.user.createUser, {
      app: "santa",
      name: ` ${"a".repeat(40)} `,
    });
    await assert.rejects(
      client.mutation(api.user.renameUser, {
        app: "santa",
        token: user.token,
        name: "a".repeat(41),
      }),
      /up to 40 characters/,
    );
    await client.mutation(api.user.renameUser, {
      app: "santa",
      token: user.token,
      name: "b".repeat(40),
    });
    const createRoom = (roomName) =>
      client.mutation(api.rooms.createRoom, {
        app: "santa",
        userToken: user.token,
        roomName,
      });
    assert.equal((await createRoom("a".repeat(21))).success, false);
    const { roomCode } = await createRoom(` ${"a".repeat(20)} `);
    assert.ok(roomCode);
    const args = { roomCode, userToken: user.token };
    const add = (itemText) =>
      client.mutation(api.secretSanta.addWishItem, {
        ...args,
        itemText,
      });
    for (let i = 0; i < 15; i++) await add(`Wish ${i + 1}`);
    await assert.rejects(add("One too many"), /up to 15 items/);
    const items = await client.query(api.secretSanta.getMyWishlist, args);
    assert.equal(items.length, 15);
    await client.mutation(api.secretSanta.removeWishItem, {
      ...args,
      itemId: items[0]._id,
    });
    await add("Replacement wish");
    assert.equal(
      (await client.query(api.secretSanta.getMyWishlist, args)).length,
      15,
    );

    const poker = await client.mutation(api.user.createUser, {
      app: "poker",
      name: "a".repeat(100),
    });
    assert.equal(poker.success, true);
    const pokerRoom = await client.mutation(api.rooms.createRoom, {
      app: "poker",
      userToken: poker.token,
      roomName: "a".repeat(100),
    });
    assert.equal(pokerRoom.success, true);
  },
);
