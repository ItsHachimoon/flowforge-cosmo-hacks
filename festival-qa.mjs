import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const url = process.env.URL_LOCAL || "http://127.0.0.1:3000";
const page = await browser.newPage({ viewport: { width: 1536, height: 960 } });
const errs = [];
page.on("pageerror", (e) => {
  console.log(e.message);
  errs.push(e.message);
});
page.on("request", (r) => {
  if (![url, "data:", "blob:"].some((prefix) => r.url().startsWith(prefix)))
    errs.push(r.url());
});
page.setDefaultTimeout(20000);
const click = (id) => page.click("#" + id),
  get = (id) => page.innerText("#" + id),
  wait = (id) => page.waitForSelector("#" + id);
const shot = async (file) => {
  await page.waitForTimeout(450);
  await page.screenshot({
    path: "evidence/v4/" + file + ".png",
    fullPage: true,
  });
};
const download = async (id) => {
  const event = page.waitForEvent("download");
  await click(id);
  return fs.readFileSync(await (await event).path(), "utf8");
};
const current = async () => JSON.parse(await download("exportProject"));
const upload = async (data) => {
  await click("hub");
  await page.setInputFiles("#import3", {
    name: "project.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
};
const width = async (w) => {
  await page.setViewportSize({ width: w, height: 780 });
  await page.waitForTimeout(300);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    w,
  );
};
try {
  await page.goto(url);
  await wait("badge1");
  await shot("desktop");
  const original = await current();
  await click("badge1");
  await wait("route3");
  await page.selectOption("#route3", "0");
  await click("focus");
  await shot("stage");
  await click("edit");
  await page.fill("#nslots", "7");
  await page.click("#objectForm button");
  assert.equal((await current()).layout.items[0].slots, 7);
  await click("undo3");
  assert.deepEqual(await current(), original);
  await click("redo3");
  await click("undo3");
  await click("turn");
  await click("less");
  await click("more");
  await click("overview");
  await click("layers");
  await shot("walking");
  await click("wait");
  await shot("queues");
  await click("layers");
  await click("flat");
  await click("Bench");
  await page.focus("#world");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  const added = await current();
  assert.equal(added.layout.items.length, original.layout.items.length + 1);
  await click("Select");
  const tile = async (a, b) => {
    const box = await page.locator("#world").boundingBox(),
      scale = Math.min((box.width - 22) / 34, (box.height - 22) / 26);
    await page.mouse.click(
      box.x + box.width / 2 + (a - 16.5) * scale,
      box.y + box.height / 2 + (b - 12.5) * scale,
    );
  };
  await tile(14, 12);
  await click("move3");
  await tile(13, 12);
  assert.ok(
    (await current()).layout.items.some(
      (i) => i.k === "Bench" && i.p === 12 * 34 + 13,
    ),
  );
  await click("Erase");
  await tile(13, 12);
  assert.deepEqual((await current()).layout, original.layout);
  await click("zone1");
  await page.focus("#world");
  await page.keyboard.press("Shift+ArrowRight");
  await click("overview");
  await click("anchor");
  await click("confirmRef");
  await click("Simulate");
  await page.fill("#npeople", "171");
  await page.fill("#nrush", "99");
  await page.click("#demand button");
  assert.match(await get("notice"), /100%/);
  await page.fill("#nrush", "50");
  await page.fill("#nduration", "350");
  await page.fill("#nseed", "200");
  await page.click("#demand button");
  await click("play3");
  await page.waitForFunction(
    () => document.querySelector("#clock").innerText > "00:01",
  );
  await click("play3");
  await page.locator("#seek").press("End");
  assert.equal(await get("clock"), "05:50");
  await click("reset3");
  assert.equal(await get("clock"), "00:00");
  await click("saveAs");
  await page.fill("#title3", "Chiman review");
  await page.click("#saveAsForm button");
  await page.reload();
  await wait("badge1");
  const saved = await current();
  assert.equal(saved.config.people, 171);
  assert.equal(saved.seed, 200);
  assert.equal(saved.name, "Chiman review");
  await click("hub");
  await click("empty3");
  assert.match(await get("live"), /Place a gate/);
  await click("hub");
  await click("preset3");
  assert.equal((await current()).config.people, 400);
  await click("hub");
  await click("openSaved0");
  assert.deepEqual(await current(), saved);
  await upload({
    ...saved,
    layout: { items: [saved.layout.items[0], saved.layout.items[0]] },
  });
  await wait("error3");
  assert.match(await get("error3"), /duplicate/);
  await click("close3");
  assert.deepEqual(await current(), saved);
  console.log(
    "PASS slot edits, 2D keyboard and pointer placement, move, erase, undo/redo, wave validation, playback, seek, reset, autosave, named copies and invalid import",
  );
  await click("tour");
  await click("tourLoad");
  await shot("tour");
  await click("tourSolve");
  await wait("applyBest");
  await shot("optimizer");
  const batch = JSON.parse(await download("batchFile"));
  console.log(batch.results.length, batch.results[0].desc);
  assert.equal(batch.results.length, 38);
  assert.equal(batch.results[0].cost.total, 10);
  await click("pick2");
  await click("pick0");
  await click("applyBest");
  await page.waitForTimeout(3500);
  await shot("analysis");
  await click("aWalk");
  await page.selectOption("#metric", "departed");
  await click("Report");
  await shot("report");
  console.log(
    "PASS desktop WebGL, focus, camera, tour, worker, analysis and report",
  );
  const report = JSON.parse(await download("downloadReport"));
  assert.equal(report.current.departed, 219);
  assert.equal(report.baseline.departed, 201);
  assert.equal((await download("csv3")).split("\n").length, 481);
  fs.writeFileSync(
    "evidence/v4/festival-replay.json",
    JSON.stringify(report, null, 2),
  );
  fs.writeFileSync("evidence/v4/search.json", JSON.stringify(batch, null, 2));
  await upload(report);
  await page.waitForSelector("dialog", { state: "hidden" });
  await click("Report");
  assert.deepEqual(JSON.parse(await download("downloadReport")), report);
  console.log("PASS CSV and browser replay regeneration");
  await click("hub");
  await click("preset0");
  await width(320);
  await page.waitForTimeout(500);
  await shot("mobile");
  await click("Simulate");
  await shot("mobile-simulation");
  await click("Plan");
  await click("flat");
  await click("Bench");
  await tile(14, 12);
  await click("undo3");
  await click("Optimize");
  await page.evaluate(() => {
    document.getElementById("solve").click();
    document.getElementById("cancel").click();
  });
  assert.match(await get("notice"), /cancelled/);
  await page.fill("#nbudget", "1");
  await page.fill("#nbarrier", "2");
  await page.selectOption("#priority", "queue");
  await click("solve");
  await wait("batchFile");
  assert.equal(JSON.parse(await download("batchFile")).results.length, 1);
  await page.fill("#nbudget", "12");
  await page.fill("#nbarrier", "1");
  await click("solve");
  await wait("applyBest");
  await width(320);
  await click("Optimize");
  await shot("mobile-optimizer");
  await click("applyBest");
  await width(320);
  await click("Report");
  await width(320);
  console.log(
    "PASS 320px workflows, optimizer cancellation, custom costs, priority and budget",
  );
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...args) {
      return k.startsWith("webgl") ? null : get.call(this, k, ...args);
    };
  });
  await page.reload();
  await wait("solid:disabled");
  await click("layers");
  await click("reset3");
  await click("play3");
  await page.waitForFunction(
    () => document.querySelector("#clock").innerText > "00:01",
  );
  await click("play3");
  await click("layers");
  await page.locator("#seek").press("Home");
  await page.locator("#seek").press("PageUp");
  await page.locator("#seek").press("PageUp");
  await page.waitForTimeout(3400);
  await shot("fallback");
  const legacy = {
    version: 1,
    items: [
      { id: 1, k: "Booth", p: 1 },
      { id: 2, k: "Entry", p: 180 },
    ],
  };
  await upload(legacy);
  await wait("campusReturn");
  assert.match(await get("scenario"), /Seed 42/);
  await click("campusReturn");
  await wait("hub");
  await upload({
    version: 2,
    model: "2.0.0",
    layout: legacy,
    baseline: null,
    seed: 89,
    budget: 2,
    time: 92,
    config: { early: 32, rush: 64, late: 30, wide: 24, service: 8 },
  });
  await wait("campusReturn");
  assert.match(await get("scenario"), /Seed 89/);
  assert.equal(await get("now"), "01:32");
  await click("campusReturn");
  await wait("hub");
  assert.equal((await current()).version, 3);
  console.log(
    "PASS forced fallback, legacy v1/v2 imports, return to festival and no external requests",
  );
  assert.deepEqual(errs, []);
} finally {
  await browser.close();
}
