import { network, simulate, type Run } from "./engine";
import {
  cells,
  counts,
  make,
  next,
  coord,
  validate,
  type Project,
  type Layout,
  type Costs,
  type Item,
} from "./world";
export function resources(ref: Layout, l: Layout, c: Costs) {
  const staff = counts(l).stations.reduce(
    (s, b) =>
      s +
      Math.max(
        0,
        b.slots -
          (ref.items.find((i) => i.id === b.id && i.k === b.k)?.slots ?? 0),
      ),
    0,
  );
  const barrier = ref.items.filter(
    (i) =>
      i.k === "Fence" && !l.items.some((j) => j.k === "Fence" && j.p === i.p),
  ).length;
  const path = l.items.filter(
    (i) =>
      i.k === "Path" && !ref.items.some((j) => j.k === "Path" && j.p === i.p),
  ).length;
  const total = staff * c.staff + barrier * c.barrier + path * c.path;
  return { staff, barrier, path, total, remaining: c.budget - total };
}
export const mean = (values: number[]) =>
  values.reduce((s, v) => s + v, 0) / values.length;
export const trialSeeds = (p: Project) =>
  [0, 1, 2].map((i) => (p.seed + i) >>> 0);
export function trials(p: Project, l: Layout) {
  const net = network(l);
  const rows = [
    p.config.people,
    Math.min(500, Math.ceil(p.config.people * 1.25)),
  ].flatMap((people, j) =>
    trialSeeds(p).map((seed) => ({
      condition: j ? "surge" : "planned",
      ...simulate(net, { ...p.config, people }, seed, false).summary,
    })),
  );
  return {
    rows,
    missing: net.missing,
    worst: Math.max(...rows.map((r) => r.unfinished)),
    area: mean(rows.map((r) => r.area)),
    left: mean(rows.map((r) => r.unfinished)),
    spill: mean(rows.map((r) => r.overflow)),
  };
}
export function options(p: Project, run: Run) {
  const l = p.layout;
  if (!run.net.stations.length || !run.net.gates.length)
    throw Error("Add at least one gate and one destination.");
  const ref = p.baseline ?? l;
  if (resources(ref, l, p.costs).remaining < 0)
    throw Error(
      "The current plan exceeds the budget. Increase it or revise the layout.",
    );
  const result: {
    layout: Layout;
    desc: string;
    cost: ReturnType<typeof resources>;
  }[] = [];
  const original = run.net.routes;
  const fences = l.items
    .filter((i) => i.k === "Fence")
    .sort((a, b) => a.id - b.id)
    .slice(0, 16);
  const remove = (fs: Item[]): Layout => ({
    items: l.items.filter((i) => !fs.includes(i)),
  });
  const good = fences
    .map((f) => ({ f, n: network(remove([f])).missing }))
    .filter((f) => f.n < run.net.missing)
    .sort((a, b) => a.n - b.n);
  const best = good[0]?.f;
  const second =
    best &&
    good.find(
      ({ f }) => f !== best && network(remove([f, best])).missing < good[0].n,
    )?.f;
  const sets: Item[][] = [[]];
  if (best) sets.push([best]);
  if (best && second) sets.push([second], [best, second]);
  const ranked = run.last.rows
    .filter((r) => r.b.slots < 16)
    .sort((a, b) => b.peak - a.peak || a.b.id - b.b.id);
  const [a, b] = ranked.slice(0, 2).map((r) => r.b);
  const staffs: Item[][] = [[]];
  if (a) staffs.push([a]);
  if (b) staffs.push([b], [a, b]);
  if (a?.slots < 15) staffs.push([a, a]);
  const used = new Set(l.items.flatMap(cells));
  const tiles = Array.from(run.last.walk.keys())
    .filter((q) => !used.has(q) && run.last.walk[q] > 0)
    .sort((a, b) => run.last.walk[b] - run.last.walk[a])
    .slice(0, 3);
  for (const fs of sets)
    for (const staff of staffs)
      for (const roads of tiles.length ? [[], tiles] : [[]]) {
        const layout: Layout = {
          items: remove(fs).items.map((i) => ({
            ...i,
            slots: i.slots + staff.filter((j) => j.id === i.id).length,
          })),
        };
        for (const q of roads) layout.items.push(make("Path", q, next(layout)));
        const cost = resources(ref, layout, p.costs);
        if (cost.remaining < 0) continue;
        const net = network(validate(layout));
        if (
          original.some((r, j) => r.steps.length && !net.routes[j].steps.length)
        )
          continue;
        const desc =
          [
            ...fs.map((i) => "Open " + coord(i.p)),
            ...[...new Set(staff)].map(
              (i) => "+" + staff.filter((j) => j === i).length + " " + i.name,
            ),
            ...(roads.length ? ["Pave " + roads.length + " tiles"] : []),
          ].join(" · ") || "Keep current plan";
        result.push({ layout, desc, cost });
      }
  return result;
}
export function evaluate(p: Project, o: ReturnType<typeof options>[number]) {
  return { ...o, ...trials(p, o.layout) };
}
export type Result = ReturnType<typeof evaluate>;
export function rank(rows: Result[], priority: Project["priority"]) {
  return [...rows].sort(
    (a, b) =>
      a.missing - b.missing ||
      (priority === "finish" ? a.worst - b.worst : a.area - b.area) ||
      a.left - b.left ||
      a.area - b.area ||
      a.cost.total - b.cost.total,
  );
}
export function frontier(rows: Result[], r: Result) {
  const axes = (o: Result) => [
    o.missing,
    o.worst,
    o.left,
    o.area,
    o.cost.total,
  ];
  const vals = axes(r);
  return !rows.some(
    (o) =>
      axes(o).every((n, j) => n <= vals[j]) &&
      axes(o).some((n, j) => n < vals[j]),
  );
}
