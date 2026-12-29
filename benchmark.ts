import { network, simulate } from "./src/festival/engine";
import { preset, scenarios } from "./src/festival/world";
import { options, evaluate, rank } from "./src/festival/search";
console.log(
  "Local Node engine timings in ms. Single observations, no rendering or storage.",
);
for (const k of Object.keys(scenarios) as (keyof typeof scenarios)[]) {
  const p = preset(k);
  const t = performance.now(),
    run = simulate(network(p.layout), p.config, p.seed);
  const start = performance.now();
  const candidates = options(p, run);
  const rs = rank(
    candidates.map((o) => evaluate(p, o)),
    p.priority,
  );
  const end = performance.now();
  const b = rs.find((r) => r.desc === "Keep current plan")!,
    r = rs[0];
  const summary = ({
    desc,
    cost,
    missing,
    worst,
    left,
    area,
    spill,
  }: typeof r) => ({
    desc,
    cost: cost.total,
    missing,
    worst,
    left,
    area,
    spill,
  });
  console.log(
    JSON.stringify({
      scenario: k,
      replayMs: Math.round(start - t),
      searchMs: Math.round(end - start),
      plans: rs.length,
      runs: rs.length * 6,
      original: summary(b),
      first: summary(r),
    }),
  );
  if (k === "Campus festival") {
    const open = rs.find(
      (v) => v.cost.staff === 0 && v.cost.barrier === 2 && v.cost.path === 0,
    )!;
    for (const plan of [b, open, r])
      console.log(
        JSON.stringify({
          name: plan.desc,
          trials: plan.rows.map((s) => [
            s.seed,
            s.people,
            s.unfinished,
            s.blocked,
            s.area,
            s.overflow,
          ]),
        }),
      );
  }
}
