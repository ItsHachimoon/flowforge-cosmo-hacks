import test from "node:test";
import assert from "node:assert/strict";
import {
  preset,
  read,
  make,
  pos,
  counts,
  zone,
  zones,
  shapes,
  near,
  cells,
  validate,
  scenarios,
  target,
  N,
  W,
  H,
} from "./src/festival/world";
import { simulate, network, tickets, digest } from "./src/festival/engine";
import {
  evaluate,
  rank,
  options,
  resources,
  trials,
  trialSeeds,
  frontier,
} from "./src/festival/search";
import { decode, vault, key } from "./src/festival/storage";
import { sample } from "./src/model";
import { defaults } from "./src/scenario";
const p = preset(),
  net = network(p.layout),
  run = simulate(net, p.config, p.seed);
test("festival footprint, zones and edges", () => {
  assert.equal(N, 884);
  assert.equal(W, 34);
  assert.equal(H, 26);
  assert.equal(new Set(net.stations.map((b) => zone(b.p))).size, zones.length);
  assert.equal(net.gates.length, 3);
  assert.equal(net.stations.length, 13);
  assert.equal(cells(net.stations[0]).length, 18);
  assert.ok(!near[33].includes(34));
  assert.deepEqual(near[0], [1, 34]);
  assert.equal(counts(p.layout).stations[0].k, "Stage");
  for (const k of Object.keys(shapes) as (keyof typeof shapes)[]) {
    const [w, h] = shapes[k];
    const placed = make(k, pos(W - w, H - h), 1);
    assert.ok(cells(placed).includes(N - 1));
    if (w > 1 || h > 1)
      assert.throws(() => validate({ items: [make(k, N - 1, 1)] }));
  }
});
test("every reachable walk respects endpoints, adjacency, barriers and wider rule", () => {
  const blocked = new Set(
    p.layout.items
      .filter((i) => !["Entry", "Path"].includes(i.k))
      .flatMap(cells),
  );
  assert.equal(net.missing, 6);
  for (const { g, b, wide, steps } of net.routes) {
    if (!steps.length) {
      assert.ok(wide);
      continue;
    }
    assert.equal(g.p, steps[0]);
    assert.equal(steps.at(-1), target(b));
    steps.forEach((q, j) => {
      assert.ok(!blocked.has(q));
      if (j) assert.ok(near[q].includes(steps[j - 1]));
      if (wide)
        for (const diff of [1, W])
          assert.ok(
            near[q].some((z) => Math.abs(q - z) === diff && !blocked.has(z)),
          );
    });
  }
});
test("every preset conserves actual heads, heat and queue area at every tick", () => {
  for (const key of Object.keys(scenarios) as (keyof typeof scenarios)[]) {
    const s = preset(key),
      r = simulate(network(s.layout), s.config, 42);
    let area = 0,
      spill = 0,
      walk = 0;
    for (const f of r.frames) {
      assert.equal(
        f.inbound + f.queued + f.busy + f.outbound + f.departed + f.blocked,
        f.arrived,
      );
      assert.equal(f.served, f.outbound + f.departed);
      assert.equal(f.unfinished + f.departed, f.arrived);
      assert.equal(f.people.length + f.blocked, f.unfinished);
      assert.equal(new Set(f.people.map((a) => a.id)).size, f.people.length);
      assert.equal(f.people.filter((a) => a.waiting).length, f.queued);
      assert.equal(f.area, area);
      assert.equal(f.overflow, spill);
      assert.equal(
        f.wait.reduce((a, b) => a + b, 0),
        area,
      );
      assert.equal(
        f.walk.reduce((a, b) => a + b, 0),
        walk,
      );
      assert.equal(
        f.spill,
        f.rows.reduce((n, b) => n + Math.max(0, b.count - s.config.limit), 0),
      );
      assert.ok(f.rows.every((b) => b.busy <= b.b.slots));
      area += f.queued;
      spill += f.spill;
      walk += f.inbound + f.outbound;
    }
    assert.equal(r.last.arrived, s.config.people);
    assert.equal(
      r.last.area,
      r.agents.reduce(
        (n, a) =>
          n +
          (a.join < 0
            ? 0
            : (a.start < 0 ? s.config.duration : a.start) - a.join),
        0,
      ),
    );
    assert.deepEqual(r.summary, simulate(r.net, s.config, 42, false).summary);
  }
});
test("FIFO dispatch and reverse trip after exact service duration", () => {
  for (const b of net.stations) {
    const frees = Array(b.slots).fill(0);
    for (const a of run.agents
      .filter((a) => a.destId === b.id && a.join >= 0)
      .sort((a, b) => a.join - b.join || a.t - b.t || a.id - b.id)) {
      frees.sort((a, b) => a - b);
      const start = Math.max(frees[0], a.join);
      frees[0] = start + a.duration;
      assert.equal(a.start, start > p.config.duration ? -1 : start);
      if (a.end >= 0) assert.equal(a.end - a.start, a.duration);
      if (a.exit >= 0) {
        assert.ok(a.exit > a.end);
        assert.equal(a.p, a.steps[0]);
      }
    }
  }
});
test("limits change spatial spillback and downstream movement without changing ticket draws", () => {
  const a = simulate(net, { ...p.config, limit: 0 }, 42),
    b = simulate(net, { ...p.config, limit: 30 }, 42);
  assert.equal(a.last.overflow, a.last.area);
  assert.ok(a.last.overflow > b.last.overflow);
  assert.ok(a.agents.some((v, j) => v.join !== b.agents[j].join));
  assert.deepEqual(
    tickets({ ...p.config, limit: 0 }, 42),
    tickets({ ...p.config, limit: 30 }, 42),
  );
});
test("empty map, zero attendance, unreachable booth, zero-length approach and extremes", () => {
  assert.equal(
    simulate(network({ items: [] }), p.config, 0).last.blocked,
    p.config.people,
  );
  assert.equal(simulate(net, { ...p.config, people: 0 }, 0).summary.p90, null);
  const g = make("Entry", pos(0, 2), 1),
    b = make("Booth", 0, 2);
  const zero = simulate(
    network({ items: [g, b] }),
    { ...p.config, wide: 0, people: 1 },
    0,
  );
  assert.equal(zero.agents[0].join, zero.agents[0].t);
  assert.equal(zero.last.departed, 1);
  assert.equal(
    simulate(
      network({ items: [g, make("Booth", pos(2, 24), 2)] }),
      p.config,
      12,
    ).last.blocked,
    240,
  );
  const extreme = simulate(
    net,
    {
      ...p.config,
      people: 400,
      duration: 600,
      main: 100,
      stage: 100,
      wide: 100,
    },
    4294967295,
  );
  assert.ok(
    extreme.agents.every(
      (a) =>
        a.wide && a.gateId === g.id + 13 && a.destId === 1 && !a.steps.length,
    ),
  );
  assert.equal(extreme.last.blocked, 400);
});
test("wave allocation, separable gates, deterministic prefix and nonidentical seeds", () => {
  const cfg = { ...p.config, people: 100, main: 0, opening: 0, rush: 0 };
  const r = simulate(net, cfg, 81);
  assert.ok(
    r.agents.every((a) => a.wave === 2 && a.gateId !== net.gates[0].id),
  );
  assert.deepEqual(
    tickets(cfg, 81),
    tickets({ ...cfg, people: 125 }, 81).filter((a) => a.id < 100),
  );
  assert.notDeepEqual(tickets(cfg, 81), tickets(cfg, 82));
  assert.deepEqual(digest(r), digest(simulate(net, cfg, 81)));
});
test("validation, project reconstruction and safe legacy migration", () => {
  assert.deepEqual(
    decode(JSON.stringify({ project: p, results: ["ignored"] })).project,
    p,
  );
  assert.equal(decode(JSON.stringify(sample())).legacy?.seed, 42);
  assert.equal(
    decode(
      JSON.stringify({
        version: 2,
        model: "2.0.0",
        config: defaults,
        layout: sample(),
        seed: 5,
        time: 0,
        budget: 4,
        baseline: null,
      }),
    ).legacy?.seed,
    5,
  );
  const bad = [
    { name: "<svg>" },
    { version: 4 },
    { time: -1 },
    { priority: "other" },
    { layout: { items: [make("Tree", 1, 1), make("Bench", 1, 2)] } },
    { layout: { items: [make("Booth", 1, 1, "Food", 0)] } },
    { costs: { ...p.costs, staff: -1 } },
    { config: { ...p.config, rush: 99 } },
    { config: { ...p.config, people: 500 } },
    { config: { ...p.config, duration: 180.5 } },
    { baseline: {} },
  ];
  for (const fields of bad)
    assert.throws(() => decode(JSON.stringify({ ...p, ...fields })));
  assert.throws(() => decode("bad"));
});
test("autosave and named copies persist independently, corrupt input rejected", () => {
  const mem: Record<string, string> = {};
  const v = vault(
    Object.assign(mem, {
      getItem: (k: string) => mem[k],
      setItem: (k: string, s: string) => {
        mem[k] = s;
      },
    }) as unknown as Storage,
  );
  v.store(p, true);
  v.store({ ...p, seed: 5 });
  assert.equal(v.load().seed, 5);
  assert.equal(v.load(v.list()[0]).seed, 42);
  mem[key] = "{}";
  assert.throws(() => v.load());
});
test("all generated plans respect route set, footprints, slots, paired destinations and spending", () => {
  const original = JSON.stringify(p),
    plans = options(p, run);
  assert.equal(plans.length, 38);
  const signature = (r: typeof run) =>
    r.agents.map((a) => [
      a.id,
      a.wave,
      a.t,
      a.gateId,
      a.destId,
      a.duration,
      a.wide,
      a.pace,
    ]);
  for (const o of plans) {
    assert.ok(
      o.cost.total <= 12 &&
        o.cost.staff <= 2 &&
        o.cost.barrier <= 2 &&
        o.cost.path <= 3,
    );
    assert.equal(o.cost.total, 4 * o.cost.staff + o.cost.barrier + o.cost.path);
    const n = network(validate(o.layout));
    assert.ok(
      net.routes.every((r, j) => !r.steps.length || n.routes[j].steps.length),
    );
    assert.deepEqual(
      signature(simulate(n, p.config, p.seed, false)),
      signature(run),
    );
  }
  assert.equal(JSON.stringify(p), original);
  assert.equal(
    options({ ...p, costs: { ...p.costs, budget: 0 } }, run).length,
    1,
  );
  const q = { ...p, costs: { ...p.costs, staff: 15 } };
  assert.ok(options(q, run).every((o) => !o.cost.staff));
  assert.throws(() =>
    options(
      { ...p, layout: plans.at(-1)!.layout, costs: { ...p.costs, budget: 0 } },
      run,
    ),
  );
});
test("repeatable six-run ranking, Pareto screen, sensitivity and custom priority", () => {
  const solve = () =>
    rank(
      options(p, run).map((o) => evaluate(p, o)),
      "finish",
    );
  const r = solve();
  assert.deepEqual(r, solve());
  assert.equal(r[0].rows.length, 6);
  assert.deepEqual(
    r[0].rows.map((v) => v.people),
    [240, 240, 240, 300, 300, 300],
  );
  assert.ok(frontier(r, r[0]));
  assert.equal(r[0].missing, 0);
  assert.deepEqual(trialSeeds({ ...p, seed: 4294967295 }), [4294967295, 0, 1]);
  const higher = { ...r[0], worst: r[0].worst + 2, area: r[0].area - 1 };
  assert.equal(rank([r[0], higher], "queue")[0], higher);
  assert.equal(rank([higher, r[0]], "finish")[0], r[0]);
  const same = resources(p.layout, r[0].layout, p.costs);
  assert.deepEqual(same, r[0].cost);
});
