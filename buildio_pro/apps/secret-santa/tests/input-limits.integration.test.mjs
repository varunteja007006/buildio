import assert from "node:assert/strict";
import process from "node:process";
import test from "node:test";

import { ConvexHttpClient } from "convex/browser";

import { api } from "../../../packages/games-convex-backend/convex/_generated/api.js";

const url = process.env.SECRET_SANTA_TEST_CONVEX_URL;

test(
  "Santa names and wishlists enforce limits",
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
  },
);

test(
  "Poker room names use the same 20-character limit as Santa",
  {
    skip:
      !url && "Set SECRET_SANTA_TEST_CONVEX_URL to a local Convex deployment",
  },
  async () => {
    const target = new URL(url);
    assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(target.hostname));
    const client = new ConvexHttpClient(target.origin);
    const owner = await client.mutation(api.user.createUser, {
      app: "poker",
      name: "Room owner",
    });
    const createRoom = (roomName) =>
      client.mutation(api.rooms.createRoom, {
        app: "poker",
        userToken: owner.token,
        roomName,
      });

    assert.deepEqual(await createRoom("a".repeat(21)), {
      success: false,
      message: "Enter a room name up to 20 characters.",
    });
    const roomName = "a".repeat(20);
    const { roomCode } = await createRoom(` ${roomName} `);
    assert.match(roomCode, /^[A-Z0-9]{6}$/);
    const { rooms } = await client.query(api.rooms.getUserRooms, {
      app: "poker",
      userToken: owner.token,
    });
    assert.deepEqual(
      rooms.map((room) => room.room_name),
      [roomName],
    );

    const teammate = await client.mutation(api.user.createUser, {
      app: "poker",
      name: "Teammate",
    });
    const joined = await client.mutation(api.rooms.joinRoom, {
      app: "poker",
      userToken: teammate.token,
      roomCode,
    });
    assert.equal(joined.success, true);
  },
);
