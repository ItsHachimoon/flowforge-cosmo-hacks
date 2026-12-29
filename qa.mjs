import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (
      !r.url().startsWith("http://127.0.0.1:") &&
      !r.url().startsWith("data:")
    )
      errors.push(r.url());
  });
  const click = (id) => page.click("#" + id),
    get = (id) => page.innerText("#" + id);
  const shot = async (name) => {
    await page.waitForTimeout(450);
    await page.screenshot({
      path: "evidence/v4-legacy/" + name + ".png",
      fullPage: true,
    });
  };
  const url = process.env.URL_LOCAL || "http://127.0.0.1:3000";
  await page.goto(url + "#market");
  page.setDefaultTimeout(30000);
  await page.waitForSelector("#badge1");
  await shot("desktop");
  await click("play");
  await page.waitForFunction(
    () => document.querySelector("#now").innerText > "01:41",
  );
  await click("play");
  await click("heat");
  await shot("heatmap");
  assert.match(await get("readout"), /Peak/);
  await click("waitmap");
  await shot("waiting");
  await click("reset");
  assert.match(await get("readout"), /No activity/);
  await page.locator("#time").press("End");
  assert.match(await get("readout"), /Peak/);
  await click("heat");
  await page.reload();
  await page.waitForSelector("#badge1");
  console.log("PASS live heatmap layers, reset and seek");
  await click("badge1");
  await page.selectOption("#route", "1");
  assert.equal(await get("distance"), "Route blocked");
  await page.selectOption("#route", "0");
  assert.match(await get("distance"), /m to service/);
  await shot("route");
  console.log("PASS WebGL, booth selection and both route classes");
  await click("Select");
  await click("rotate");
  await click("in");
  await click("fit");
  await click("two");
  await click("compare");
  await click("save");
  await click("Tree");
  await page.focus("#scene");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  assert.equal(await page.isDisabled("#undo"), false);
  await click("undo");
  await click("redo");
  await click("undo");
  await click("Select");
  async function tile(a, b) {
    const r = await page.locator("#scene").boundingBox();
    const d = Math.min((r.width - 32) / 17, (r.height - 32) / 13);
    await page.mouse.click(
      r.x + r.width / 2 + (a - 8) * d,
      r.y + r.height / 2 + (b - 6) * d,
    );
  }
  await tile(6, 6);
  await click("move");
  await tile(6, 7);
  await tile(6, 7);
  assert.match(await get("inspect"), /Bench/);
  await click("undo");
  await click("Erase");
  await tile(3, 4);
  await click("Counter");
  await tile(14, 8);
  await page.locator("#time").press("End");
  await click("compare");
  assert.match(await get("content"), /Completed\s+91\s+95/);
  await shot("comparison");
  console.log(
    "PASS 2D keyboard placement, undo/redo, move, barrier removal, counter, timeline and comparison",
  );
  await click("close");
  async function download(id) {
    await click("export");
    const event = page.waitForEvent("download");
    await click(id);
    const file = await event;
    const txt = fs.readFileSync(await file.path(), "utf8");
    await click("close");
    return txt;
  }
  const json = await download("json"),
    csv = await download("csv");
  assert.equal(csv.split("\n").length, 199);
  await click("file");
  await click("clear");
  assert.match(await get("queues"), /No booths/);
  await click("file");
  const upload = (buffer) =>
    page.setInputFiles("#upload", {
      name: "market.json",
      mimeType: "application/json",
      buffer: Buffer.from(buffer),
    });
  await upload("{}");
  await page.waitForSelector("#error:not(:empty)");
  await upload(json);
  await page.waitForSelector("dialog", { state: "hidden" });
  assert.deepEqual(JSON.parse(await download("json")), JSON.parse(json));
  console.log(
    "PASS CSV, clear, malformed import rejection and JSON round trip",
  );
  await click("settings");
  await page.fill("#seed", "7");
  await click("saveSeed");
  await click("data");
  assert.match(await get("content"), /Seed 7/);
  await click("close");
  await click("demo");
  await click("measure");
  await shot("demo");
  await page.click("summary");
  assert.match(await get("content"), /40.5s/);
  await click("try");
  await page.selectOption("#speed", "10");
  await page.waitForFunction(
    () => document.querySelector("#now").innerText > "00:02",
  );
  await click("play");
  assert.equal(await get("status"), "Paused");
  await click("reset");
  assert.equal(await get("now"), "00:00");
  console.log("PASS settings, data, demo playback, pause, reset");
  await click("settings");
  await page.selectOption("#preset", "Lunch rush");
  await page.fill("#service", "12");
  await click("saveSeed");
  assert.match(await get("scenario"), /Custom event/);
  const projectCustom = await download("json");
  assert.equal(JSON.parse(projectCustom).config.service, 12);
  await click("demo");
  await click("measure");
  await click("judgeSearch");
  await page.waitForSelector("#applyPlan");
  await shot("optimizer");
  await page.selectOption("#objective", "queue");
  await page.waitForSelector("#applyPlan");
  assert.match(await get("choice"), /Fruit/);
  await page.selectOption("#objective", "left");
  await page.waitForSelector("#applyPlan");
  assert.match(await get("choice"), /Batik/);
  console.log("PASS objective switch and ranking");
  await page.selectOption("#budget", "0");
  await page.waitForSelector("#applyPlan:disabled");
  assert.equal(await page.locator(".rank").count(), 1);
  await page.selectOption("#budget", "4");
  await page.waitForSelector("#applyPlan:enabled");
  const searchDownload = page.waitForEvent("download");
  await click("searchFile");
  const results = JSON.parse(
    fs.readFileSync(await (await searchDownload).path(), "utf8"),
  );
  assert.equal(results.results.length, 66);
  assert.equal(results.results[0].unfinished, 3.8);
  await click("rank2");
  assert.match(await get("choice"), /Fruit/);
  await click("rank0");
  await click("applyPlan");
  assert.match(await get("content"), /3.8/);
  await shot("paired");
  await click("showWalk");
  await shot("paired-walking");
  await click("close");
  const pair = JSON.parse(await download("report"));
  assert.deepEqual(pair.currentRuns, results.results[0].samples);
  assert.equal(pair.baselineRuns.length, 5);
  fs.writeFileSync(
    "evidence/v4-legacy/replay.json",
    JSON.stringify(pair, null, 2),
  );
  await click("undo");
  const original = JSON.parse(await download("json"));
  assert.deepEqual(original.layout, original.baseline);
  await click("redo");
  await click("file");
  await upload(projectCustom);
  await page.waitForSelector("dialog", { state: "hidden" });
  assert.deepEqual(
    JSON.parse(await download("json")),
    JSON.parse(projectCustom),
  );
  await click("file");
  await upload(JSON.stringify({ ...pair, seed: -1 }));
  await page.waitForSelector("#error:not(:empty)");
  await click("close");
  assert.deepEqual(
    JSON.parse(await download("json")),
    JSON.parse(projectCustom),
  );
  await click("file");
  await upload(JSON.stringify(pair));
  await page.waitForSelector("dialog", { state: "hidden" });
  assert.deepEqual(JSON.parse(await download("report")), pair);
  console.log(
    "PASS scenarios, guided optimization, budget changes, inspection, apply, baseline, undo/redo, search export, report regeneration and invalid import atomicity",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.waitForSelector("#badge1");
  await shot("mobile");
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await click("two");
  await click("Tree");
  await tile(4, 6);
  await click("undo");
  await click("demo");
  await click("measure");
  assert.match(await get("content"), /25.9s/);
  await click("judgeSearch");
  await page.waitForSelector("#applyPlan");
  await shot("mobile-optimizer");
  await page.setViewportSize({ width: 320, height: 700 });
  assert.ok(
    await page.evaluate(
      () =>
        document.querySelector("dialog").scrollWidth <=
        document.querySelector("dialog").clientWidth + 2,
    ),
  );
  await click("applyPlan");
  await shot("narrow");
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    320,
  );
  await click("close");
  await page.setViewportSize({ width: 390, height: 844 });
  console.log(
    "PASS mobile viewport, edit, demo and optimization down to 320px",
  );
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...args) {
      return k.startsWith("webgl") ? null : get.call(this, k, ...args);
    };
  });
  await page.reload();
  await page.waitForSelector("#three:disabled");
  await click("reset");
  await click("play");
  await page.waitForFunction(
    () => document.querySelector("#now").innerText > "00:00",
  );
  await click("play");
  await click("heat");
  await shot("fallback");
  await click("Bench");
  await page.focus("#scene");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  assert.equal(await page.isDisabled("#undo"), false);
  assert.deepEqual(errors, []);
  console.log(
    "PASS no-WebGL fallback, playback, no page errors or external requests",
  );
} finally {
  await browser.close();
}
