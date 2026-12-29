import { sample, improved, simulate, T, pos } from "./src/model";
for (const [scenario, layout] of Object.entries({
  baseline: sample(),
  barrierOnly: {
    ...sample(),
    items: sample().items.filter((i) => i.p !== pos(3, 4)),
  },
  counterOnly: {
    ...sample(),
    items: [...sample().items, improved().items.at(-1)!],
  },
  both: improved(),
})) {
  const { visits, queue, people, waits, rows, ...metrics } = simulate(
    layout,
    42,
  ).frames[T];
  console.log(
    JSON.stringify({
      scenario,
      seed: 42,
      ...metrics,
      starts: waits.length,
      stationPeaks: rows.map((r) => r.peak),
    }),
  );
}
import { defaults } from "./src/scenario";
import { candidates, evaluate, rank, frontier } from "./src/search";
const results = rank(
  candidates(sample(), 4).map((o) => evaluate(o, 42, defaults)),
);
for (const plan of results) {
  const { layout, ...out } = plan;
  console.log(JSON.stringify({ ...out, pareto: frontier(results, plan) }));
}
