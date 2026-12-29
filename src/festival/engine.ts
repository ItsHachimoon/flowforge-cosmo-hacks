import {
  N,
  W,
  cells,
  counts,
  near,
  target,
  x,
  y,
  type Layout,
  type Config,
  type Item,
} from "./world";
export function network(l: Layout) {
  const { stations, gates } = counts(l);
  const open = new Uint8Array(N).fill(1),
    path = new Uint8Array(N);
  for (const i of l.items)
    if (i.k === "Path") path[i.p] = 1;
    else if (i.k !== "Entry") for (const p of cells(i)) open[p] = 0;
  const wide = open.map(
    (v, p) =>
      +(
        !!v &&
        near[p].some((q) => open[q] && x(q) !== x(p)) &&
        near[p].some((q) => open[q] && y(q) !== y(p))
      ),
  );
  const routes = gates.flatMap((g) =>
    [false, true].flatMap((w) => {
      const ok = w ? wide : open,
        prev = new Int16Array(N).fill(-1);
      const q = ok[g.p] ? [g.p] : [];
      prev[g.p] = g.p;
      for (let j = 0; j < q.length; j++)
        for (const n of near[q[j]])
          if (ok[n] && prev[n] < 0) {
            prev[n] = q[j];
            q.push(n);
          }
      return stations.map((b) => {
        const end = target(b),
          steps: number[] = [];
        if (ok[end] && prev[end] >= 0) {
          for (let p = end; p !== g.p; p = prev[p]) steps.push(p);
          steps.push(g.p);
          steps.reverse();
        }
        return { g, b, wide: w, steps };
      });
    }),
  );
  return {
    stations,
    gates,
    routes,
    path,
    missing: routes.filter((r) => !r.steps.length).length,
  };
}
export type Net = ReturnType<typeof network>;
export function tickets(c: Config, seed: number) {
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  return Array.from({ length: c.people }, (_, id) => {
    const waveDraw = rand() * 100,
      wave = waveDraw < c.opening ? 0 : waveDraw < c.opening + c.rush ? 1 : 2;
    const t = Math.floor(
      c.duration * ([0, 0.23, 0.51][wave] + (rand() + rand()) * 0.115),
    );
    return {
      id,
      t,
      wave,
      wide: rand() * 100 < c.wide,
      gate: rand(),
      stage: rand() * 100 < c.stage,
      dest: rand(),
      pace: rand(),
      service: rand(),
    };
  }).sort((a, b) => a.t - b.t || a.id - b.id);
}
export const durations: Record<string, number> = {
  Stage: 38,
  Booth: 14,
  Rest: 26,
  Help: 9,
  Water: 5,
};
export type Person = {
  id: number;
  x: number;
  y: number;
  wide: boolean;
  waiting: boolean;
  out: boolean;
};
export type Frame = {
  t: number;
  arrived: number;
  blocked: number;
  inbound: number;
  outbound: number;
  queued: number;
  busy: number;
  departed: number;
  served: number;
  unfinished: number;
  peak: number;
  spill: number;
  area: number;
  overflow: number;
  mean: number | null;
  rows: { b: Item; count: number; busy: number; peak: number }[];
  people: Person[];
  walk: Uint32Array;
  wait: Uint32Array;
};
export function simulate(net: Net, c: Config, seed: number, detail = true) {
  const { stations, gates, routes, path } = net;
  const stages = stations
    .map((b, j) => (b.k === "Stage" ? j : -1))
    .filter((j) => j >= 0);
  const other = stations
    .map((b, j) => (b.k !== "Stage" ? j : -1))
    .filter((j) => j >= 0);
  const agents = tickets(c, seed).map((v) => {
    const pick = (v.stage && stages.length) || !other.length ? stages : other;
    const bi = pick[Math.floor(v.dest * pick.length)];
    const main = c.main / 100;
    const gi =
      gates.length <= 1 || v.gate < main
        ? 0
        : 1 + Math.floor(((v.gate - main) / (1 - main)) * (gates.length - 1));
    const b = stations[bi],
      g = gates[gi];
    const steps =
      routes[(2 * gi + Number(v.wide)) * stations.length + bi]?.steps || [];
    return {
      ...v,
      bi,
      gateId: g?.id ?? 0,
      destId: b?.id ?? 0,
      steps,
      speed: (v.wide ? 0.66 : 1.04) + 0.23 * v.pace,
      duration: Math.floor((durations[b?.k] || 0) * (0.8 + 0.4 * v.service)),
      join: -1,
      start: -1,
      end: -1,
      exit: -1,
      d: 0,
      p: g?.p ?? 0,
      rank: -1,
    };
  });
  type Agent = (typeof agents)[number];
  const lines = stations.map((b) => ({
    b,
    line: [] as Agent[],
    busy: [] as Agent[],
    peak: 0,
  }));
  const frames: Frame[] = [],
    occ = new Uint16Array(N),
    walk = new Uint32Array(N),
    wait = new Uint32Array(N);
  let active: Agent[] = [],
    cursor = 0,
    peak = 0,
    area = 0,
    overflow = 0,
    departed = 0,
    served = 0,
    started = 0,
    totalWait = 0,
    blocked = 0;
  const positions = (a: Agent): Person => {
    const n =
      a.rank < 0
        ? a.d
        : Math.max(0, a.steps.length - 1 - Math.max(0, a.rank + 1 - c.limit));
    const p = a.steps[Math.floor(n)],
      q = a.steps[Math.ceil(n)],
      f = n % 1;
    return {
      id: a.id,
      wide: a.wide,
      waiting: a.rank >= 0,
      out: a.end >= 0,
      x: x(p) + (x(q) - x(p)) * f,
      y: y(p) + (y(q) - y(p)) * f,
    };
  };
  for (let t = 0; t <= c.duration; t++) {
    // Prior post-dispatch occupancy sets the cost of the elapsed second.
    for (const a of active) {
      if (a.join >= 0 && a.end < 0) {
        if (detail && a.start < 0) wait[a.p]++;
        continue;
      }
      if (detail) walk[a.p]++;
      const step =
        (a.speed * (path[a.p] ? 1.2 : 1)) /
        (1 + 0.28 * Math.min(10, Math.max(0, occ[a.p] - 1)));
      a.d = Math.max(
        0,
        Math.min(a.steps.length - 1, a.d + (a.end < 0 ? step : -step)),
      );
      a.p = a.steps[Math.floor(a.d)];
      if (a.end >= 0 && a.d === 0) {
        a.exit = t;
        departed++;
      }
    }
    active = active.filter((a) => a.exit < 0);
    while (cursor < agents.length && agents[cursor].t === t) {
      const a = agents[cursor++];
      if (a.steps.length) active.push(a);
      else blocked++;
    }
    for (const a of active)
      if (a.join < 0 && a.d === a.steps.length - 1) {
        a.join = t;
        lines[a.bi].line.push(a);
      }
    let queued = 0,
      busy = 0,
      spill = 0;
    for (const s of lines) {
      s.busy = s.busy.filter((a) => {
        if (t < a.start + a.duration) return true;
        a.end = t;
        served++;
        return false;
      });
      while (s.line.length && s.busy.length < s.b.slots) {
        const a = s.line.shift()!;
        a.start = t;
        a.rank = -1;
        a.p = a.steps.at(-1)!;
        started++;
        totalWait += t - a.join;
        s.busy.push(a);
      }
      for (let j = 0; j < s.line.length; j++) {
        const a = s.line[j];
        a.rank = j;
        a.p =
          a.steps[
            Math.max(0, a.steps.length - 1 - Math.max(0, j + 1 - c.limit))
          ];
      }
      s.peak = Math.max(s.peak, s.line.length);
      queued += s.line.length;
      busy += s.busy.length;
      spill += Math.max(0, s.line.length - c.limit);
    }
    occ.fill(0);
    for (const a of active) occ[a.p]++;
    peak = Math.max(peak, queued);
    if (detail || t === c.duration) {
      const outbound = served - departed;
      frames.push({
        t,
        arrived: cursor,
        blocked,
        inbound: active.length - outbound - busy - queued,
        outbound,
        queued,
        busy,
        departed,
        served,
        unfinished: cursor - departed,
        peak,
        spill,
        area,
        overflow,
        mean: started ? totalWait / started : null,
        rows: lines.map((s) => ({
          b: s.b,
          count: s.line.length,
          busy: s.busy.length,
          peak: s.peak,
        })),
        people: detail ? active.map(positions) : [],
        walk: detail ? walk.slice() : walk,
        wait: detail ? wait.slice() : wait,
      });
    }
    if (t < c.duration) {
      area += queued;
      overflow += spill;
    }
  }
  const last = frames.at(-1)!;
  const waits = agents
    .filter((a) => a.start >= 0)
    .map((a) => a.start - a.join)
    .sort((a, b) => a - b);
  const summary = {
    seed,
    people: c.people,
    blocked,
    served,
    departed,
    unfinished: last.unfinished,
    area,
    overflow,
    peak,
    mean: last.mean,
    p90: waits[Math.ceil(0.9 * waits.length) - 1] ?? null,
    missing: net.missing,
  };
  return { frames, agents, summary, net, last };
}
export type Run = ReturnType<typeof simulate>;
export function digest(run: Run) {
  return run.agents.map((a) => ({
    id: a.id,
    t: a.t,
    wave: a.wave,
    wide: a.wide,
    gate: a.gateId,
    destination: a.destId,
    duration: a.duration,
    blocked: !a.steps.length,
    join: a.join,
    start: a.start,
    end: a.end,
    exit: a.exit,
  }));
}
