import test from "node:test";
import assert from "node:assert/strict";
import {
  pos,
  near,
  route,
  grid,
  sample,
  improved,
  simulate,
  validate,
  arrivals,
  T,
  W,
  H,
  type Layout,
} from "./src/model";
const market = sample(),
  edit = improved(),
  a = simulate(market, 42),
  b = simulate(edit, 42);
test("shortest path without wrapping rows, even at boundaries", () => {
  const open = grid({ items: [], version: 1 });
  assert.equal(route(open, 16, 17, false).length, 18);
  assert.deepEqual(route(open, 0, 0, true), [0]);
  open[1] = false;
  assert.equal(route(open, 0, 2, false).length, 5);
  assert.deepEqual(route(open, 0, 1, false), []);
});
test("one tile throat and blocked access are distinct", () => {
  const open = Array(W * H).fill(true);
  for (let i = 0; i < W; i++) if (i !== 8) open[W + i] = false;
  assert.equal(route(open, 8, 42, false).length, 3);
  assert.deepEqual(route(open, 8, 42, true), []);
  open[W + 8] = false;
  assert.deepEqual(route(open, 8, 42, false), []);
});
test("sample clearance and changed route", () => {
  assert.deepEqual(
    a.frames[T].classes.map((c) => c.reachable),
    [5, 4],
  );
  assert.deepEqual(
    b.frames[T].classes.map((c) => c.reachable),
    [5, 5],
  );
  assert.equal(b.frames[T].classes[1].blocked, 0);
  for (const r of [...a.routes, ...b.routes])
    for (let j = 1; j < r.path.length; j++)
      assert.ok(near(r.path[j - 1]).includes(r.path[j]));
});
test("seed replay, distinct seeds, identical cross-layout schedules", () => {
  assert.deepEqual(simulate(market, 42), a);
  assert.notDeepEqual(arrivals(42), arrivals(43));
  const signature = (r: typeof a) =>
    r.agents.map((v) => [v.t, v.wide, v.b.id, v.speed, v.duration]);
  assert.deepEqual(signature(a), signature(b));
});
test("one server FIFO with exact service and no idle gap when queued", () => {
  for (const { b } of a.frames[T].rows) {
    let free = 0;
    for (const v of a.agents
      .filter((v) => v.b === b && v.join >= 0)
      .sort((u, v) => u.join - v.join || u.id - v.id)) {
      const start = Math.max(v.join, free);
      assert.equal(v.start, start > T ? -1 : start);
      free = start + v.duration;
      assert.equal(v.end, free > T ? -1 : free);
    }
  }
});
test("parallel capacity and summary statistics from independent records", () => {
  for (const run of [a, b]) {
    let peak = 0;
    for (const f of run.frames) {
      const seen = run.agents.filter((v) => v.t <= f.t);
      const done = seen.filter((v) => v.end >= 0 && v.end <= f.t);
      const starts = seen.filter((v) => v.start >= 0 && v.start <= f.t);
      const queued =
        seen.filter((v) => v.join >= 0 && v.join <= f.t).length - starts.length;
      peak = Math.max(peak, queued);
      assert.equal(f.peak, peak);
      assert.equal(f.count, queued);
      assert.equal(f.done, done.length);
      assert.equal(
        f.mean,
        starts.length
          ? starts.reduce((s, v) => s + v.start - v.join, 0) / starts.length
          : null,
      );
      assert.equal(
        f.p90,
        starts.map((v) => v.start - v.join).sort((u, v) => u - v)[
          Math.ceil(0.9 * starts.length) - 1
        ] ?? null,
      );
      for (const row of f.rows) assert.ok(row.busy <= row.b.servers);
    }
  }
  assert.equal(b.frames[T].rows[4].b.servers, 2);
});
test("conservation, event ordering, blocked visitors and bounds over many seeds", () => {
  for (const l of [market, edit, { version: 1, items: [] } as Layout])
    for (const seed of [0, 7, 42, 987, 4294967295]) {
      const run = simulate(l, seed);
      for (const f of run.frames) {
        assert.equal(f.done + f.unfinished, f.arrived);
        assert.equal(
          f.people.length + f.classes.reduce((s, c) => s + c.blocked, 0),
          f.unfinished,
        );
        assert.ok(
          f.people.every((v) => v.x >= 0 && v.x < W && v.y >= 0 && v.y < H),
        );
        assert.equal(f.people.filter((v) => v.waiting).length, f.count);
      }
      for (const v of run.agents) {
        if (!v.path.length) assert.equal(v.join, -1);
        if (v.start >= 0) assert.ok(v.start >= v.join && v.join >= v.t);
        if (v.end >= 0) assert.equal(v.end - v.start, v.duration);
      }
    }
});
test("JSON round trip, malformed, overlapping and out-of-range layouts", () => {
  assert.deepEqual(validate(JSON.parse(JSON.stringify(market))), market);
  for (const value of [
    null,
    {},
    { ...market, version: 2 },
    { ...market, items: [...market.items, market.items[0]] },
    ...[-1, 16, 205, 221, 1.5].map((p) => ({
      version: 1,
      items: [{ p, id: 1, k: "Booth" }],
    })),
    { version: 1, items: [{ p: 1, id: 2, k: "Alien" }] },
  ])
    assert.throws(() => validate(value as Layout));
});
test("walkway accelerates a clear approach", () => {
  const l: Layout = {
    version: 1,
    items: [
      { k: "Entry", p: pos(1, 11), id: 1 },
      { k: "Booth", p: pos(1, 0), id: 2 },
    ],
  };
  const normal = simulate(l, 42).agents[0];
  for (let j = 2; j < 11; j++)
    l.items.push({ k: "Path", p: pos(1, j), id: j + 10 });
  assert.ok(simulate(l, 42).agents[0].join < normal.join);
});
import { defaults, parseProject, presets } from "./src/scenario";
import {
  candidates,
  rank,
  frontier,
  summary,
  evaluate,
  seeds,
} from "./src/search";
import { network } from "./src/model";
test("default scenario preserves v1 outcomes and RNG order", () => {
  assert.deepEqual(arrivals(42, defaults), arrivals(42));
  const f = a.frames[T];
  assert.deepEqual(
    [f.arrived, f.done, f.unfinished, f.peak, f.p90, f.delay, f.waits.length],
    [99, 91, 8, 27, 101, 59, 93],
  );
  assert.equal(f.mean, 39.73118279569893);
  assert.equal(b.frames[T].mean, 25.927835051546392);
});
test("heat layers conserve elapsed walking and queue time including unfinished waits", () => {
  const sum = (arr: number[]) => arr.reduce((s, v) => s + v, 0);
  for (const run of [a, b, simulate(market, 22, presets["Lunch rush"])]) {
    let area = 0;
    for (const f of run.frames) {
      assert.equal(f.burden, area);
      assert.equal(sum(f.queue), area);
      let walking = 0;
      for (const v of run.agents)
        if (v.path.length && v.t <= f.t)
          walking += (v.join < 0 ? f.t : Math.min(f.t, v.join)) - v.t;
      assert.equal(sum(f.visits), walking);
      area += f.count;
    }
    assert.equal(
      run.frames[T].burden,
      run.agents.reduce(
        (n, v) => (v.join < 0 ? n : n + (v.start < 0 ? T : v.start) - v.join),
        0,
      ),
    );
  }
});
test("zero demand, saturated slow demand and seed wrap", () => {
  const empty = simulate(market, 0, {
    ...defaults,
    early: 0,
    rush: 0,
    late: 0,
  });
  assert.equal(empty.agents.length, 0);
  assert.equal(empty.frames[T].mean, null);
  const full = simulate(market, 0, {
    wide: 100,
    service: 30,
    early: 100,
    rush: 100,
    late: 100,
  });
  assert.equal(full.agents.length, 240);
  assert.ok(
    full.agents.every((a) => a.wide && a.duration >= 30 && a.duration <= 38),
  );
  assert.deepEqual(seeds(4294967295), [4294967295, 0, 1, 2, 3]);
});
test("summary path agrees with full engine for every preset", () => {
  for (const c of Object.values(presets))
    for (const seed of [7, 42, 444])
      assert.deepEqual(
        summary(simulate(edit, seed, c)),
        summary(simulate(edit, seed, c, true)),
      );
});
test("search respects budgets, placement, reachability and input immutability", () => {
  const snapshot = JSON.stringify(market);
  for (const budget of [0, 1, 2, 3, 4]) {
    const plans = candidates(market, budget),
      before = network(market);
    if (!budget) assert.equal(plans.length, 1);
    for (const o of plans) {
      const after = network(validate(o.layout));
      const workers = after.booths.reduce((n, b) => n + b.servers - 1, 0);
      const removed = market.items.filter((i) => !o.layout.items.includes(i));
      assert.ok(removed.length <= 1 && removed.every((i) => i.k === "Fence"));
      assert.ok(workers <= 1);
      assert.equal(workers * 3 + removed.length, o.cost);
      assert.ok(o.cost <= budget);
      assert.ok(
        before.routes.every(
          (r, j) => !r.path.length || after.routes[j].path.length,
        ),
      );
    }
  }
  assert.equal(JSON.stringify(market), snapshot);
  assert.throws(() => candidates(market, -1));
  assert.throws(() => candidates({ version: 1, items: [] }, 4));
});
test("repeatable rank, paired tickets and Pareto ties", () => {
  const solve = () =>
    rank(candidates(market, 4).map((o) => evaluate(o, 42, defaults)));
  const rs = solve();
  assert.deepEqual(rs, solve());
  assert.equal(rs.length, 66);
  assert.equal(rs[0].unfinished, 3.8);
  assert.ok(frontier(rs, rs[0]) && frontier(rs, rs[1]));
  assert.ok(!frontier(rs, { ...rs[0], burden: rs[0].burden + 1 }));
  assert.deepEqual(
    rs[0].samples.map((s) => s.seed),
    seeds(42),
  );
  for (const r of rs)
    assert.deepEqual(
      r.samples.map((s) => s.arrivals),
      rs[0].samples.map((s) => s.arrivals),
    );
  const ids = (l: Layout) =>
    simulate(l, 42, defaults, true).agents.map((v) => [
      v.t,
      v.b.id,
      v.e.id,
      v.duration,
      v.wide,
      v.speed,
    ]);
  assert.deepEqual(ids(market), ids(rs[0].layout));
});
test("v1 migration and validated v2 paired replay", () => {
  const p = { ...parseProject(JSON.stringify(market)), baseline: edit };
  assert.deepEqual(parseProject(JSON.stringify(p)), p);
  for (const change of [
    { seed: 1.1 },
    { model: "other" },
    { time: 301 },
    { budget: -1 },
    { config: { ...defaults, wide: 101 } },
    { baseline: {} },
    { layout: { version: 1, items: [{ k: "Fence", p: "3", id: 1 }] } },
  ])
    assert.throws(() => parseProject(JSON.stringify({ ...p, ...change })));
  assert.throws(() => parseProject("x".repeat(50001)));
});
test("switching secondary objective exposes the queue-time tradeoff", () => {
  const results = candidates(market, 4).map((o) => evaluate(o, 42, defaults));
  const first = rank(results)[0],
    short = rank(results, true)[0];
  assert.equal(short.missing, first.missing);
  assert.ok(short.burden < first.burden && short.unfinished > first.unfinished);
  assert.ok(frontier(results, short));
});
