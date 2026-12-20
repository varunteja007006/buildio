import assert from "node:assert/strict";
import process from "node:process";
import test from "node:test";
import { setTimeout as sleep } from "node:timers/promises";

import { ConvexClient, ConvexHttpClient } from "convex/browser";

import { api } from "../../../packages/games-convex-backend/convex/_generated/api.js";

const url = process.env.HOUSIE_TEST_CONVEX_URL;

test(
  "shared rooms preserve history, stream updates, enforce host controls, and run autopilot",
  {
    skip: !url && "Set HOUSIE_TEST_CONVEX_URL to a development deployment",
    timeout: 180_000,
  },
  async (t) => {
    const hostname = new URL(url).hostname;
    assert.ok(
      [
        "localhost",
        "127.0.0.1",
        "[::1]",
        "colorless-squirrel-700.convex.cloud",
      ].includes(hostname),
      "Tests must use a development deployment",
    );
    const host = new ConvexHttpClient(url);
    const viewer = new ConvexHttpClient(url);
    const live = new ConvexClient(url);
    const rooms = [];
    t.after(async () => {
      await Promise.all(
        rooms.map((room) =>
          host.mutation(api.housie.setAutopilot, {
            ...room,
            intervalSeconds: null,
          }),
        ),
      );
      await live.close();
    });
    async function create(numbers) {
      const keys = {
        code: crypto.randomUUID(),
        hostToken: crypto.randomUUID(),
      };
      await host.mutation(api.housie.createRoom, { ...keys, numbers });
      rooms.push(keys);
      return keys;
    }
    const read = (room) =>
      viewer.query(api.housie.getRoom, { code: room.code });
    const empty = await create([]);
    assert.deepEqual((await read(empty)).numbers, []);
    const room = await create([8, 15, 42]);
    const guest = await read(room);
    assert.deepEqual(guest.numbers, [8, 15, 42]);
    assert.equal(guest.isHost, false);
    assert.equal("hostToken" in guest, false);
    assert.equal((await host.query(api.housie.getRoom, room)).isHost, true);
    assert.equal(await read({ code: "missing" }), null);
    const impostor = { code: room.code, hostToken: crypto.randomUUID() };
    for (const [fn, args] of [
      [api.housie.draw, impostor],
      [api.housie.reset, impostor],
      [api.housie.setAutopilot, { ...impostor, intervalSeconds: 30 }],
      [api.housie.createRoom, { ...impostor, numbers: [] }],
    ])
      await assert.rejects(host.mutation(fn, args));
    await assert.rejects(
      host.mutation(api.housie.createRoom, {
        code: crypto.randomUUID(),
        hostToken: crypto.randomUUID(),
        numbers: [2, 2],
      }),
    );
    // Retrying a room creation must not overwrite a game already in progress.
    await host.mutation(api.housie.createRoom, { ...room, numbers: [] });
    assert.deepEqual((await read(room)).numbers, [8, 15, 42]);

    let unsubscribe;
    const updated = new Promise((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error("Viewer did not receive the live draw")),
        10_000,
      );
      unsubscribe = live.onUpdate(
        api.housie.getRoom,
        { code: room.code },
        (snapshot) => {
          if (snapshot?.numbers.length === 4) {
            clearTimeout(timeout);
            resolve(snapshot);
          }
        },
      );
    });
    await host.mutation(api.housie.draw, room);
    assert.equal((await updated).numbers.length, 4);
    unsubscribe();
    await Promise.all(
      Array.from({ length: 4 }, () => host.mutation(api.housie.draw, room)),
    );
    const numbers = (await read(room)).numbers;
    assert.equal(numbers.length, 8);
    assert.equal(new Set(numbers).size, 8);
    for (const intervalSeconds of [30, 90, 150, 210]) {
      await host.mutation(api.housie.setAutopilot, {
        ...room,
        intervalSeconds,
      });
      assert.equal(
        (await read(room)).autopilot.intervalSeconds,
        intervalSeconds,
      );
    }
    await assert.rejects(
      host.mutation(api.housie.setAutopilot, { ...room, intervalSeconds: 31 }),
    );
    await assert.rejects(host.mutation(api.housie.draw, room));
    await host.mutation(api.housie.setAutopilot, {
      ...room,
      intervalSeconds: null,
    });
    assert.equal((await read(room)).autopilot, null);
    await host.mutation(api.housie.reset, room);
    assert.deepEqual((await read(room)).numbers, []);

    const final = await create(Array.from({ length: 99 }, (_, i) => i + 1));
    await Promise.all(
      [empty, final].map((keys) =>
        host.mutation(api.housie.setAutopilot, {
          ...keys,
          intervalSeconds: 30,
        }),
      ),
    );
    t.diagnostic(
      "Waiting for the real 30-second scheduled draws, including a game shared before drawing started",
    );
    // Both jobs become due together but can finish on separate scheduler ticks.
    await sleep(30_000);
    const deadline = Date.now() + 15_000;
    let [started, complete] = await Promise.all([read(empty), read(final)]);
    while (
      (started.numbers.length === 0 || complete.numbers.length === 99) &&
      Date.now() < deadline
    ) {
      await sleep(250);
      [started, complete] = await Promise.all([read(empty), read(final)]);
    }
    assert.equal(started.numbers.length, 1);
    assert.equal(complete.numbers.at(-1), 100);
    assert.equal(complete.numbers.length, 100);
    assert.equal(complete.autopilot, null);
    await host.mutation(api.housie.draw, final);
    assert.equal((await read(final)).numbers.length, 100);
    await assert.rejects(
      host.mutation(api.housie.setAutopilot, { ...final, intervalSeconds: 30 }),
    );
    await host.mutation(api.housie.setAutopilot, {
      ...empty,
      intervalSeconds: null,
    });
    await host.mutation(api.housie.setAutopilot, {
      ...room,
      intervalSeconds: 30,
    });
    await host.mutation(api.housie.reset, room);
    t.diagnostic("Verifying pause and reset cancel pending draws");
    await sleep(32_000);
    assert.equal((await read(empty)).numbers.length, 1);
    assert.deepEqual((await read(room)).numbers, []);
    assert.equal((await read(room)).autopilot, null);
  },
);
