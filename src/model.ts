import type { Config } from "./scenario";
export const W = 17,
  H = 13,
  T = 300;
export const kinds = [
  "Booth",
  "Path",
  "Entry",
  "Counter",
  "Bench",
  "Fence",
  "Tree",
] as const;
export type Kind = (typeof kinds)[number];
export type Item = { k: Kind; p: number; id: number };
export type Layout = { version: 1; items: Item[] };
export const pos = (x: number, y: number) => x + y * W,
  x = (p: number) => p % W,
  y = (p: number) => Math.floor(p / W);
export const near = (p: number) =>
  [p + W, p + 1, p - 1, p - W].filter(
    (i) => i >= 0 && i < W * H && Math.abs(x(i) - x(p)) <= 1,
  );
export const cells = ({ k, p }: Item) =>
  k === "Booth" ? [p, p + 1, p + W, p + W + 1] : [p];
export function validate(a: Layout) {
  if (a?.version !== 1 || !Array.isArray(a.items) || a.items.length > W * H)
    throw Error("Expected a FLOWFORGE v1 layout.");
  const used = new Set<number>(),
    ids = new Set<number>();
  for (const i of a.items) {
    if (
      !i ||
      !kinds.includes(i.k) ||
      !Number.isSafeInteger(i.id) ||
      i.id < 1 ||
      i.id > 1e8 ||
      ids.has(i.id) ||
      !Number.isInteger(i.p) ||
      i.p < 0 ||
      (i.k === "Booth" && x(i.p) === W - 1)
    )
      throw Error("Invalid object or boundary.");
    ids.add(i.id);
    for (const c of cells(i)) {
      if (c >= W * H || used.has(c))
        throw Error("Keep objects inside the grid without overlap.");
      used.add(c);
    }
  }
  return a;
}
export function sample() {
  let items: Item[] = [];
  function add(k: Kind, ...points: number[][]) {
    for (const [a, b] of points)
      items.push({ k, p: pos(a, b), id: items.length + 1 });
  }
  add("Booth", [2, 2], [7, 1], [12, 2], [2, 7], [12, 7]);
  add("Entry", [8, 12]);
  add(
    "Tree",
    [0, 1],
    [1, 0],
    [5, 0],
    [10, 0],
    [15, 1],
    [16, 2],
    [0, 6],
    [0, 10],
    [2, 11],
    [15, 10],
    [16, 7],
    [15, 5],
  );
  add("Bench", [6, 6], [9, 6], [5, 10], [11, 11]);
  add(
    "Fence",
    [1, 4],
    [3, 4],
    [5, 12],
    [6, 12],
    [10, 12],
    [11, 12],
    [15, 8],
    [15, 9],
    [0, 3],
    [0, 4],
  );
  for (let j = 3; j < 12; j++) add("Path", [8, j]);
  for (let i = 2; i < 15; i++) if (i !== 8) add("Path", [i, 5]);
  return validate({ version: 1, items });
}
export function improved() {
  const l = sample();
  l.items = l.items.filter((i) => i.p !== pos(3, 4));
  l.items.push({ id: 100, k: "Counter", p: pos(14, 8) });
  return validate(l);
}
export const names = ["Kuih", "Satay", "Batik", "Kopi", "Fruit"];
export const nameOf = (i: Item) =>
  i.k === "Booth" ? names[i.id - 1] || "Booth " + i.id : i.k;
export function grid(l: Layout) {
  const open = Array<boolean>(W * H).fill(true);
  for (const i of l.items)
    if (!["Path", "Entry"].includes(i.k))
      for (const c of cells(i)) open[c] = false;
  return open;
}
export function route(
  open: boolean[],
  from: number,
  to: number,
  wide: boolean,
) {
  const ok = (p: number) =>
    open[p] &&
    (!wide ||
      (near(p).some((n) => open[n] && x(n) !== x(p)) &&
        near(p).some((n) => open[n] && y(n) !== y(p))));
  if (!ok(from) || !ok(to)) return [];
  let q = [from],
    prev = new Map([[from, -1]]);
  for (const p of q) {
    if (p === to) {
      const path = [];
      for (let n = p; n >= 0; n = prev.get(n)!) path.unshift(n);
      return path;
    }
    for (const n of near(p))
      if (!prev.has(n) && ok(n)) {
        q.push(n);
        prev.set(n, p);
      }
  }
  return [];
}
export function arrivals(seed: number, config?: Config) {
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const list = [];
  for (let t = 0; t < 240; t++)
    if (
      random() <
      (t < 45
        ? (config?.early ?? 32)
        : t < 135
          ? (config?.rush ?? 64)
          : (config?.late ?? 30)) /
        100
    )
      list.push({
        t,
        wide: random() < (config?.wide ?? 24) / 100,
        choice: random(),
        gate: random(),
        duration: (config?.service ?? 8) + Math.floor(random() * 9),
        pace: random(),
      });
  return list;
}
export function network(l: Layout) {
  validate(l);
  const of = (k: Kind) =>
    l.items.filter((i) => i.k === k).sort((a, b) => a.id - b.id);
  const open = grid(l),
    entries = of("Entry"),
    paths = new Set(of("Path").map((i) => i.p));
  const booths = of("Booth").map((b) => ({ ...b, servers: 1 }));
  for (const c of of("Counter")) {
    const b = booths.find((b) => cells(b).some((p) => near(p).includes(c.p)));
    if (b) b.servers++;
  }
  const routes = booths.flatMap((b) =>
    entries.flatMap((e) =>
      [false, true].map((wide) => ({
        b,
        e,
        wide,
        path: route(open, e.p, b.p + 2 * W, wide),
      })),
    ),
  );
  return { routes, entries, paths, booths };
}
export function simulate(
  l: Layout,
  seed: number,
  config?: Config,
  summaryOnly = false,
) {
  const { routes, entries, paths, booths } = network(l);
  const agents = arrivals(seed, config).map((a, id) => {
    const b = booths[Math.floor(a.choice * booths.length)],
      e = entries[Math.floor(a.gate * entries.length)];
    const path =
      routes.find((r) => r.b === b && r.e === e && r.wide === a.wide)?.path ||
      [];
    return {
      ...a,
      id,
      b,
      e,
      path,
      speed: (a.wide ? 0.62 : 1.03) + 0.25 * a.pace,
      d: 0,
      join: -1,
      start: -1,
      end: -1,
      delay: 0,
    };
  });
  type Agent = (typeof agents)[number];
  const stations = booths.map((b) => ({
    b,
    line: [] as Agent[],
    busy: [] as Agent[],
    peak: 0,
  }));
  const frames = [];
  let peak = 0,
    burden = 0;
  const visits = Array<number>(W * H).fill(0),
    queue = visits.slice();
  for (let t = 0; t <= T; t++) {
    const present = agents.filter((a) => a.t <= t),
      active = present.filter((a) => a.path.length && a.end < 0);
    const occupancy = new Map<number, number>();
    for (const a of active) {
      const p = a.path[Math.floor(a.d)];
      occupancy.set(p, (occupancy.get(p) || 0) + 1);
    }
    for (const a of active)
      if (a.join < 0) {
        const p = a.path[Math.floor(a.d)],
          factor = 1 + Math.max(0, (occupancy.get(p) || 0) - 1) * 0.35;
        if (t > a.t) {
          if (!summaryOnly) visits[p]++;
          a.delay += 1 - 1 / factor;
          a.d = Math.min(
            a.path.length - 1,
            a.d + (a.speed * (paths.has(p) ? 1.18 : 1)) / factor,
          );
        }
        if (a.d === a.path.length - 1) {
          a.join = t;
          stations.find((s) => s.b === a.b)!.line.push(a);
        }
      }
    const rows = stations.map((s) => {
      s.busy = s.busy.filter((a) => {
        if (a.start + a.duration > t) return true;
        a.end = t;
        return false;
      });
      while (s.line.length && s.busy.length < s.b.servers) {
        const a = s.line.shift()!;
        a.start = t;
        s.busy.push(a);
      }
      s.peak = Math.max(s.peak, s.line.length);
      return {
        b: s.b,
        count: s.line.length,
        peak: s.peak,
        busy: s.busy.length,
      };
    });
    const count = rows.reduce((v, s) => v + s.count, 0);
    peak = Math.max(peak, count);
    // Each post-dispatch state lasts until the next tick. Do not charge beyond closing.
    if (t < T) burden += count;
    if (summaryOnly && t < T) continue;
    if (!summaryOnly && t > 0) {
      for (const a of active) {
        if (a.join >= 0 && a.join < t && (a.start < 0 || a.start >= t))
          queue[a.path.at(-1)!]++;
      }
    }
    const people = active
      .filter((a) => a.end < 0)
      .map((a) => {
        const s = stations.find((s) => s.b === a.b)!,
          rank = s.line.indexOf(a);
        const d = rank < 0 ? a.d : Math.max(0, a.d - (rank + 1) * 0.62);
        const p = a.path[Math.floor(d)],
          q = a.path[Math.ceil(d)],
          f = d % 1;
        return {
          id: a.id,
          wide: a.wide,
          x: x(p) + (x(q) - x(p)) * f,
          y: y(p) + (y(q) - y(p)) * f,
          waiting: rank >= 0,
        };
      });
    const waits = present
      .filter((a) => a.start >= 0)
      .map((a) => a.start - a.join)
      .sort((a, b) => a - b);
    const done = present.filter((a) => a.end >= 0).length;

    const classes = [false, true].map((w) => {
      const rs = routes.filter((r) => r.wide === w);
      return {
        total: rs.length,
        reachable: rs.filter((r) => r.path.length).length,
        blocked: present.filter((a) => a.wide === w && !a.path.length).length,
      };
    });
    frames.push({
      t,
      burden: t === T ? burden : burden - count,
      visits: visits.slice(),
      queue: queue.slice(),
      people,
      rows,
      waits,
      count,
      peak,
      done,
      unfinished: present.length - done,
      arrived: present.length,
      classes,
      mean: waits.length
        ? waits.reduce((a, b) => a + b, 0) / waits.length
        : null,
      p90: waits[Math.ceil(0.9 * waits.length) - 1] ?? null,
      delay: Math.round(present.reduce((v, a) => v + a.delay, 0)),
    });
  }
  return { frames, agents, routes, l, seed };
}
export type Run = ReturnType<typeof simulate>;
