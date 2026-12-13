import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";

// Run against a production build with or without Convex configured:
// node tests/browser.smoke.mjs http://localhost:3031 /path/to/chromium
const [url = "http://localhost:3031", executable = "chromium"] =
  process.argv.slice(2);
const profile = await mkdtemp(join(tmpdir(), "floorly-smoke-"));
const browser = spawn(
  executable,
  [
    "--headless",
    "--no-sandbox",
    "--remote-debugging-port=0",
    "--disable-dev-shm-usage",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    `--user-data-dir=${profile}`,
    "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"] },
);
let socket;
try {
  const endpoint = await new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error("Browser did not start")),
      10_000,
    );
    browser.once("error", reject);
    browser.stderr.on("data", (chunk) => {
      const match = chunk
        .toString()
        .match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) {
        clearTimeout(timeout);
        resolve(match[1]);
      }
    });
  });
  socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  const pending = new Map();
  const errors = [];
  let sequence = 0;
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.method === "Runtime.exceptionThrown")
      errors.push(
        message.params.exceptionDetails.exception?.description ??
          message.params.exceptionDetails.text,
      );
    const request = pending.get(message.id);
    if (request) {
      pending.delete(message.id);
      clearTimeout(request.timeout);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    }
  };
  function send(method, params = {}, sessionId) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      const timeout = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`Timed out: ${method}`));
      }, 10_000);
      pending.set(id, { resolve, reject, timeout });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }
  const { targetId } = await send("Target.createTarget", {
    url: "about:blank",
  });
  const { sessionId } = await send("Target.attachToTarget", {
    targetId,
    flatten: true,
  });
  await send("Target.activateTarget", { targetId });
  const command = (method, params) => send(method, params, sessionId);
  async function evaluate(expression) {
    const response = await command("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (response.exceptionDetails)
      throw new Error(
        `${response.exceptionDetails.exception?.description ?? response.exceptionDetails.text}; browser errors: ${errors.join("; ")}`,
      );
    return response.result.value;
  }
  async function waitFor(expression) {
    for (let attempt = 0; attempt < 150; attempt++) {
      if (await evaluate(expression)) return;
      await delay(100);
    }
    throw new Error(`Condition failed: ${expression}`);
  }
  await command("Runtime.enable");
  await command("Page.enable");
  await command("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await command("Page.navigate", { url });
  const click = async (text) => {
    const selector = `Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes(${JSON.stringify(text)}))`;
    await waitFor("!!" + selector);
    await evaluate(selector + ".click()");
  };
  await waitFor(
    "!!document.querySelector('canvas') && !document.body.textContent.includes('Opening the office…')",
  );
  assert.equal(await evaluate("document.querySelectorAll('canvas').length"), 1);
  assert.equal(
    await evaluate("document.body.innerText.includes('Join voice')"),
    false,
  );
  await click("Start tour");
  await click("Next");
  await click("Back");
  await evaluate(
    "document.querySelector('[aria-label=\"Interactive office floor\"]').focus()",
  );
  await delay(100);
  const capture = () => command("Page.captureScreenshot", { format: "png" });
  const before = (await capture()).data;
  await command("Input.dispatchKeyEvent", {
    type: "keyDown",
    key: "d",
    code: "KeyD",
    windowsVirtualKeyCode: 68,
  });
  await delay(400);
  await command("Input.dispatchKeyEvent", {
    type: "keyUp",
    key: "d",
    code: "KeyD",
    windowsVirtualKeyCode: 68,
  });
  const after = (await capture()).data;
  assert.equal(
    before !== after,
    true,
    "keyboard movement must change the rendered floor",
  );
  for (const [width, height] of [
    [1024, 768],
    [768, 1024],
    [390, 844],
  ]) {
    await command("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 768,
    });
    await delay(300);
    assert.equal(
      await evaluate(
        "document.documentElement.scrollWidth <= window.innerWidth && Math.abs(document.querySelector('canvas').width-document.querySelector('canvas').parentElement.clientWidth)<2",
      ),
      true,
      `canvas must fit at ${width}px`,
    );
  }
  await command("Emulation.setTouchEmulationEnabled", { enabled: true });
  const point = await evaluate(
    `(()=>{const r=document.querySelector('[aria-label="Move up"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`,
  );
  assert.ok(point.y < 844);
  const still = (await capture()).data;
  await command("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [point],
  });
  await delay(420);
  await command("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await delay(200);
  assert.notEqual(
    (await capture()).data === still,
    true,
    "touch movement must change the scene",
  );
  await click("Skip tour");
  await click("Replay tour");
  await waitFor("document.body.innerText.includes('Start tour')");
  assert.equal(await evaluate("document.querySelectorAll('canvas').length"), 1);
  assert.deepEqual(errors, [], "preview must not throw browser errors");
  console.log(
    "PASS: preview loads, renders, moves, fits mobile, skips and replays without duplicating the scene.",
  );
  await send("Browser.close");
} finally {
  socket?.close();
  browser.kill();
  await delay(200);
  await rm(profile, { recursive: true, force: true });
}
