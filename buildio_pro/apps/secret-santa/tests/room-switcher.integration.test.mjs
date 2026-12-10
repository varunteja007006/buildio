import assert from "node:assert/strict";
import process from "node:process";
import { test } from "node:test";

import { ConvexHttpClient } from "convex/browser";

import { api } from "../../../packages/games-convex-backend/convex/_generated/api.js";

const url = process.env.SECRET_SANTA_TEST_CONVEX_URL;

test(
  "room switcher paginates owned and joined rooms, searches later pages, and isolates users",
  {
    skip:
      !url && "Set SECRET_SANTA_TEST_CONVEX_URL to a local Convex deployment",
  },
  async () => {
    const target = new URL(url);
    assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(target.hostname));
    const client = new ConvexHttpClient(target.origin);
    const owner = await client.mutation(api.user.createUser, {
      app: "santa",
      name: "Switcher owner",
    });
    const other = await client.mutation(api.user.createUser, {
      app: "santa",
      name: "Switcher guest",
    });
    const expected = [];
    for (let index = 0; index < 12; index++) {
      const room = await client.mutation(api.rooms.createRoom, {
        app: "santa",
        userToken: owner.token,
        roomName: index === 0 ? "Winter needle" : `Gathering ${index}`,
      });
      assert.ok(room.roomCode);
      expected.push(room.roomCode);
    }
    const joined = await client.mutation(api.rooms.createRoom, {
      app: "santa",
      userToken: other.token,
      roomName: "Joined gathering",
    });
    assert.ok(joined.roomCode);
    await client.mutation(api.rooms.joinRoom, {
      app: "santa",
      userToken: owner.token,
      roomCode: joined.roomCode,
    });
    expected.push(joined.roomCode);
    const privateRoom = await client.mutation(api.rooms.createRoom, {
      app: "santa",
      userToken: other.token,
      roomName: "Private needle",
    });

    const list = (search = "", cursor = null, numItems = 10) =>
      client.query(api.santaRooms.listForSwitcher, {
        userToken: owner.token,
        search,
        paginationOpts: { cursor, numItems },
      });
    const first = await list();
    assert.equal(first.page.length, 10);
    assert.equal(first.isDone, false);
    const second = await list("", first.continueCursor);
    assert.equal(second.isDone, true);
    assert.deepEqual(
      [...first.page, ...second.page].map((room) => room.room_code).sort(),
      expected.toSorted(),
    );
    assert.equal((await list("", null, 100)).page.length, 10);
    const initialSearch = await list("  NEEDLE  ");
    assert.deepEqual(initialSearch.page, []);
    assert.equal(initialSearch.isDone, false);
    const laterSearch = await list("  NEEDLE  ", initialSearch.continueCursor);
    assert.deepEqual(
      laterSearch.page.map((room) => room.room_code),
      [expected[0]],
    );
    assert.equal(laterSearch.page[0]?.room_name, "Winter needle");
    assert.equal(laterSearch.isDone, true);
    const searchByCode = await list(joined.roomCode.toLowerCase());
    assert.deepEqual(
      searchByCode.page.map((room) => room.room_code),
      [joined.roomCode],
    );
    assert.ok(
      ![...first.page, ...second.page].some(
        (room) => room.room_code === privateRoom.roomCode,
      ),
    );
    await assert.rejects(
      client.query(api.santaRooms.listForSwitcher, {
        userToken: "invalid-token",
        search: "",
        paginationOpts: { cursor: null, numItems: 10 },
      }),
      /Sign in/,
    );
  },
);
