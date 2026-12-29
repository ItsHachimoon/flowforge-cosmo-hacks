export const W = 34,
  H = 26,
  N = W * H;
export const pos = (a: number, b: number) => a + b * W,
  x = (p: number) => p % W,
  y = (p: number) => Math.floor(p / W);
export const coord = (p: number) => [x(p) + 1, y(p) + 1].join(", ");
export const near = Array.from({ length: N }, (_, p) =>
  [p - W, p + 1, p + W, p - 1].filter(
    (q) => q >= 0 && q < N && Math.abs(x(q) - x(p)) <= 1,
  ),
);
export const shapes = {
  Booth: [2, 2],
  Stage: [6, 3],
  Water: [2, 1],
  Help: [2, 2],
  Rest: [3, 2],
  Entry: [1, 1],
  Path: [1, 1],
  Bench: [1, 1],
  Fence: [1, 1],
  Tree: [1, 1],
};
export type Kind = keyof typeof shapes;
export const kinds = Object.keys(shapes) as Kind[];
export const labels: Record<Kind, string> = {
  Booth: "Booth",
  Stage: "Stage",
  Water: "Water",
  Help: "Help point",
  Rest: "Rest tent",
  Entry: "Gate",
  Path: "Path",
  Bench: "Bench",
  Fence: "Barrier",
  Tree: "Tree",
};
export const colors: Record<Kind, string> = {
  Booth: "#e48939",
  Stage: "#6364aa",
  Water: "#368aba",
  Help: "#cc5745",
  Rest: "#8ca86a",
  Entry: "#158372",
  Path: "#f5c36e",
  Bench: "#be7741",
  Fence: "#774834",
  Tree: "#75a05f",
};
export const zones = [
  "Food court",
  "Festival green",
  "Makers lane",
  "Welcome plaza",
];
export const zone = (p: number) =>
  y(p) >= 19 ? 3 : x(p) < 12 ? 0 : x(p) < 23 ? 1 : 2;
export const centers = [pos(6, 9), pos(17, 7), pos(28, 10), pos(17, 22)];
export const serves = (k: Kind) =>
  ["Stage", "Booth", "Water", "Help", "Rest"].includes(k);
export type Item = {
  id: number;
  p: number;
  k: Kind;
  name: string;
  slots: number;
};
export type Layout = { items: Item[] };
export const nameOf = (i: Item) => i.name;
export function cells(i: Item) {
  const [w, h] = shapes[i.k];
  return Array.from(
    { length: w * h },
    (_, n) => i.p + (n % w) + W * Math.floor(n / w),
  );
}
export const target = (i: Item) =>
  i.p + shapes[i.k][1] * W + Math.floor((shapes[i.k][0] - 1) / 2);
export const counts = (l: Layout) => ({
  stations: l.items.filter((i) => serves(i.k)).sort((a, b) => a.id - b.id),
  gates: l.items.filter((i) => i.k === "Entry").sort((a, b) => a.id - b.id),
});
export function title(s: string) {
  if (
    typeof s !== "string" ||
    !s.trim() ||
    s.length > 36 ||
    /[<>&"'`\x00-\x1f]/.test(s)
  )
    throw Error("Use 1–36 characters without quotes or markup.");
  return s.trim();
}
export function int(v: number, min: number, max: number) {
  if (!Number.isInteger(v) || v < min || v > max)
    throw Error("Enter a whole number from " + min + " to " + max + ".");
  return v;
}
export function validate(l: Layout): Layout {
  if (!Array.isArray(l?.items) || l.items.length > N)
    throw Error("Invalid grid.");
  const ids = new Set(),
    occupied = new Set();
  const items = l.items.map(({ k, p, id, name, slots }) => {
    if (!kinds.includes(k) || ids.has(id))
      throw Error("Invalid kind or duplicate ID.");
    ids.add(int(id, 1, 999999));
    int(p, 0, N - 1);
    const i = {
      k,
      p,
      id,
      name: title(name),
      slots: int(slots, serves(k) ? 1 : 0, serves(k) ? 16 : 0),
    };
    if (x(p) + shapes[k][0] > W || y(p) + shapes[k][1] > H)
      throw Error("Object crosses the map edge.");
    for (const q of cells(i)) {
      if (occupied.has(q))
        throw Error("Tile already occupied. Choose a clear footprint.");
      occupied.add(q);
    }
    return i;
  });
  const { stations, gates } = counts({ items });
  if (stations.length > 24 || gates.length > 5)
    throw Error("Up to 24 destinations and five gates.");
  return { items };
}
export function make(
  k: Kind,
  p: number,
  id: number,
  name = labels[k] + " " + id,
  slots = serves(k) ? (k === "Stage" ? 6 : k === "Rest" ? 4 : 1) : 0,
): Item {
  return { k, p, id, name, slots };
}
export function next(l: Layout) {
  let n = 1;
  const ids = new Set(l.items.map((i) => i.id));
  while (ids.has(n)) n++;
  return n;
}
export function campus() {
  const items: Item[] = [];
  function add(k: Kind, a: number, b: number, name?: string, slots?: number) {
    items.push(make(k, pos(a, b), items.length + 1, name, slots));
  }
  add("Stage", 14, 2, "Main stage", 6);
  add("Booth", 3, 3, "Nasi lemak");
  add("Booth", 8, 3, "Kuih");
  add("Booth", 3, 9, "Satay");
  add("Booth", 8, 9, "Kopi");
  add("Booth", 25, 4, "Batik");
  add("Booth", 29, 4, "Print studio");
  add("Booth", 25, 10, "Crafts");
  add("Water", 9, 16, "Water west", 2);
  add("Water", 23, 16, "Water east", 2);
  add("Help", 19, 21, "Info desk");
  add("Rest", 4, 17, "Shade garden", 5);
  add("Rest", 28, 15, "Quiet tent", 4);
  add("Entry", 16, 25, "South gate");
  add("Entry", 0, 13, "West gate");
  add("Entry", 33, 13, "East gate");
  for (const [a, b] of [
    [2, 5],
    [4, 5],
    [15, 5],
    [17, 5],
    [13, 25],
    [14, 25],
    [18, 25],
    [19, 25],
    [1, 7],
    [1, 8],
    [31, 18],
    [31, 19],
  ])
    add("Fence", a, b);
  for (const a of [13, 15, 18, 20]) for (const b of [8, 10]) add("Bench", a, b);
  for (const a of [3, 6, 9, 24, 27, 30]) add("Bench", a, 21);
  for (const [a, b] of [
    [1, 1],
    [4, 0],
    [7, 1],
    [11, 1],
    [12, 4],
    [21, 3],
    [23, 0],
    [28, 1],
    [32, 2],
    [1, 10],
    [6, 7],
    [11, 8],
    [22, 8],
    [28, 8],
    [32, 10],
    [1, 16],
    [2, 18],
    [7, 20],
    [12, 17],
    [21, 17],
    [26, 17],
    [32, 15],
    [1, 23],
    [10, 23],
    [22, 23],
    [31, 22],
  ])
    add("Tree", a, b);
  for (const a of [3, 6, 9, 24, 27, 30]) add("Tree", a, 24);
  const occupied = new Set(items.flatMap(cells));
  for (let p = 0; p < N; p++) {
    const a = x(p),
      b = y(p);
    if (
      !occupied.has(p) &&
      (b === 13 ||
        b === 14 ||
        (a === 16 && b >= 6) ||
        (a === 17 && b >= 11) ||
        ([6, 23].includes(a) && b >= 3 && b < 20) ||
        (b === 19 && a >= 5 && a <= 28))
    )
      add("Path", a, b);
  }
  return validate({ items });
}
export const scenarios = {
  "Campus festival": {
    people: 240,
    duration: 420,
    opening: 25,
    rush: 45,
    wide: 22,
    main: 55,
    stage: 34,
    limit: 6,
  },
  "Stage rush": {
    people: 325,
    duration: 420,
    opening: 12,
    rush: 70,
    wide: 25,
    main: 70,
    stage: 58,
    limit: 4,
  },
  "Food fair": {
    people: 210,
    duration: 480,
    opening: 30,
    rush: 42,
    wide: 15,
    main: 35,
    stage: 8,
    limit: 8,
  },
  "Packed gates": {
    people: 400,
    duration: 300,
    opening: 18,
    rush: 60,
    wide: 35,
    main: 93,
    stage: 45,
    limit: 3,
  },
};
export type Config = (typeof scenarios)["Campus festival"];
export const costs = { budget: 12, staff: 4, barrier: 1, path: 1 };
export type Costs = typeof costs;
export type Project = {
  version: 3;
  model: "3.0.0";
  name: string;
  layout: Layout;
  baseline: Layout;
  config: Config;
  seed: number;
  time: number;
  costs: Costs;
  priority: "finish" | "queue";
};
export function preset(
  key: keyof typeof scenarios = "Campus festival",
): Project {
  const layout = campus();
  if (key === "Food fair")
    layout.items = layout.items.filter(
      (i) => i.k !== "Fence" || i.p !== pos(15, 5),
    );
  return {
    version: 3,
    model: "3.0.0",
    name: key === "Campus festival" ? "Festival Merdeka" : key,
    layout,
    baseline: structuredClone(layout),
    config: { ...scenarios[key] },
    seed: 42,
    time: 180,
    costs: { ...costs },
    priority: "finish",
  };
}
export const limits = {
  people: [0, 400],
  duration: [180, 600],
  opening: [0, 100],
  rush: [0, 100],
  wide: [0, 100],
  main: [0, 100],
  stage: [0, 100],
  limit: [0, 30],
};
export function read(v: Project): Project {
  if (
    v?.version !== 3 ||
    v.model !== "3.0.0" ||
    !["finish", "queue"].includes(v.priority)
  )
    throw Error("Unsupported project version.");
  const config = { ...scenarios["Campus festival"] },
    c = { ...costs };
  for (const k of Object.keys(config) as (keyof Config)[])
    config[k] = int(v.config[k], limits[k][0], limits[k][1]);
  if (config.opening + config.rush > 100)
    throw Error("Opening and rush shares cannot exceed 100% together.");
  for (const k of Object.keys(c) as (keyof Costs)[])
    c[k] = int(v.costs[k], k === "budget" ? 0 : 1, k === "budget" ? 200 : 30);
  return {
    version: 3,
    model: "3.0.0",
    name: title(v.name),
    layout: validate(v.layout),
    baseline: validate(v.baseline),
    config,
    seed: int(v.seed, 0, 4294967295),
    time: int(v.time, 0, config.duration),
    priority: v.priority,
    costs: c,
  };
}
