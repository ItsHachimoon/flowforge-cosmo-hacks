import {
  network,
  simulate,
  near,
  cells,
  x,
  y,
  nameOf,
  type Layout,
  type Run,
  type Item,
} from "./model";
import type { Config } from "./scenario";
export function summary(r: Run) {
  const f = r.frames.at(-1)!;
  return {
    seed: r.seed,
    arrivals: f.arrived,
    started: f.waits.length,
    completed: f.done,
    unfinished: f.unfinished,
    blocked: f.classes.reduce((s, c) => s + c.blocked, 0),
    missing: f.classes.reduce((s, c) => s + c.total - c.reachable, 0),
    mean: f.mean,
    p90: f.p90,
    peak: f.peak,
    queueSeconds: f.burden,
  };
}
export const seeds = (seed: number) =>
  Array.from({ length: 5 }, (_, j) => (seed + j) >>> 0);
export const batch = (layout: Layout, seed: number, c: Config) =>
  seeds(seed).map((s) => summary(simulate(layout, s, c, true)));
export type Sample = ReturnType<typeof summary>;
export const mean = (ns: number[]) => ns.reduce((a, b) => a + b, 0) / ns.length;
export const tile = (p: number) => "(" + [x(p) + 1, y(p) + 1].join(", ") + ")";
export function nextId(l: Layout) {
  let id = Math.max(5, ...l.items.map((i) => i.id)) + 1;
  if (id > 1e8) {
    id = 6;
    while (l.items.some((i) => i.id === id)) id++;
  }
  return id;
}
const coordinate = (i: Item) => tile(i.p);
export function candidates(l: Layout, budget: number) {
  if (!Number.isInteger(budget) || budget < 0 || budget > 4)
    throw Error("Choose 0–4 credits.");
  const byId = (k: string) =>
    l.items.filter((i) => i.k === k).sort((a, b) => a.id - b.id);
  const booths = byId("Booth"),
    entries = byId("Entry");
  if (!entries.length || !booths.length)
    throw Error("Place an entrance and a booth first.");
  if (booths.length > 8 || entries.length > 4)
    throw Error(
      "Search supports up to eight booths and four entrances. Editing and playback remain available.",
    );
  const original = network(l).routes;
  // Array indices stay aligned because no entrances or booths change.
  const safe = (plan: Layout) => {
    const after = network(plan).routes;
    return original.every((r, j) => !r.path.length || after[j].path.length);
  };
  const options = [{ layout: l, cost: 0, title: "Keep current layout" }];
  const fences = byId("Fence").slice(0, 12);
  for (const fence of [undefined, ...fences]) {
    const cost = fence ? 1 : 0;
    if (cost > budget) continue;
    const layout: Layout = {
      version: 1,
      items: l.items.filter((i) => i !== fence),
    };
    const title = fence ? "Remove barrier " + coordinate(fence) : "";
    if (fence) options.push({ layout, cost, title });
    if (cost + 3 > budget) continue;
    const occupied = new Set(layout.items.flatMap(cells));
    for (const booth of booths) {
      // Test a single reproducible placement per station, skipping shared edges.
      const edges = [...new Set(cells(booth).flatMap(near))].sort(
        (a, b) => a - b,
      );
      for (const p of edges) {
        if (
          occupied.has(p) ||
          p === fence?.p ||
          booths.some(
            (b) => b !== booth && cells(b).some((q) => near(q).includes(p)),
          )
        )
          continue;
        const plan: Layout = {
          version: 1,
          items: [...layout.items, { id: nextId(layout), k: "Counter", p }],
        };
        if (!safe(plan)) continue;
        options.push({
          layout: plan,
          cost: cost + 3,
          title:
            (title ? title + " + " : "") +
            nameOf(booth) +
            " counter " +
            tile(p),
        });
        break;
      }
    }
  }
  return options;
}
export function evaluate(
  option: ReturnType<typeof candidates>[number],
  seed: number,
  c: Config,
) {
  const samples = batch(option.layout, seed, c);
  return {
    ...option,
    samples,
    missing: samples[0].missing,
    unfinished: mean(samples.map((r) => r.unfinished)),
    burden: mean(samples.map((r) => r.queueSeconds)),
  };
}
export type Result = ReturnType<typeof evaluate>;
export function rank(rows: Result[], queueFirst = false) {
  return [...rows].sort(
    (a, b) =>
      a.missing - b.missing ||
      (queueFirst ? a.burden - b.burden : 0) ||
      a.unfinished - b.unfinished ||
      a.burden - b.burden ||
      a.cost - b.cost,
  );
}
export function frontier(rows: Result[], r: Result) {
  const axes = ["cost", "missing", "unfinished", "burden"] as const;
  return !rows.some(
    (o) => axes.every((k) => o[k] <= r[k]) && axes.some((k) => o[k] < r[k]),
  );
}
