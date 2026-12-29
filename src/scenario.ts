import { validate, type Layout, T } from "./model";
export const presets = {
  "Community market": { early: 32, rush: 64, late: 30, wide: 24, service: 8 },
  "Lunch rush": { early: 42, rush: 90, late: 38, wide: 24, service: 9 },
  "Quiet morning": { early: 12, rush: 34, late: 20, wide: 18, service: 6 },
  "Clearance study": { early: 32, rush: 64, late: 30, wide: 50, service: 8 },
};
export type Config = (typeof presets)["Community market"];
export const defaults = presets["Community market"];
export const presetName = (s: Config) =>
  Object.entries(presets).find(([, v]) =>
    Object.keys(v).every((k) => v[k as keyof Config] === s[k as keyof Config]),
  )?.[0] || "Custom event";
export type Project = {
  version: 2;
  model: "2.0.0";
  layout: Layout;
  baseline: Layout | null;
  config: Config;
  seed: number;
  time: number;
  budget: number;
};
function integer(n: number, max: number, min = 0) {
  if (!Number.isInteger(n) || n < min || n > max)
    throw Error("Setting outside allowed range");
  return n;
}
function clean(l: Layout): Layout {
  return {
    version: 1,
    items: validate(l).items.map(({ k, p, id }) => ({ k, p, id })),
  };
}
export function parseProject(raw: string): Project {
  if (raw.length > 50000) throw Error("File too large");
  const v = JSON.parse(raw);
  if (v?.version === 1)
    return {
      version: 2,
      model: "2.0.0",
      layout: clean(v),
      baseline: null,
      config: defaults,
      seed: 42,
      time: 0,
      budget: 4,
    };
  if (v?.version !== 2 || v.model !== "2.0.0") throw Error("Unknown version");
  const { early, rush, late, wide, service } = v.config;
  return {
    version: 2,
    model: v.model,
    layout: clean(v.layout),
    baseline: v.baseline === null ? null : clean(v.baseline),
    config: {
      early: integer(early, 100),
      rush: integer(rush, 100),
      late: integer(late, 100),
      wide: integer(wide, 100),
      service: integer(service, 30, 1),
    },
    seed: integer(v.seed, 4294967295),
    time: integer(v.time, T),
    budget: integer(v.budget, 4),
  };
}
