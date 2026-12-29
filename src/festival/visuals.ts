import {
  colors,
  zone,
  zones,
  x,
  y,
  cells,
  coord,
  type Layout,
  type Project,
} from "./world";
import { heatColor } from "../analysis";
import { resources, mean, type Result } from "./search";
import { icon, type Icon } from "../icons";
import type { Frame, Run } from "./engine";
export const clock = (t: number) =>
  [Math.floor(t / 60), t % 60].map((n) => String(n).padStart(2, "0")).join(":");
export const fmt = (v: number | null) =>
  v === null ? "—" : Number(v.toFixed(1)).toLocaleString("en-US");
export const btn = (
  id: string,
  i: Icon,
  label = "",
  cls = "",
  title = label || id,
) =>
  `<button id="${id}" title="${title}" aria-label="${title}" class="${cls}">${icon(i)}${label ? "<span>" + label + "</span>" : ""}</button>`;
export function table(rows: (number | string)[][]) {
  return (
    '<div class="scroll"><table>' +
    rows
      .map(
        (r, j) =>
          "<tr>" +
          r
            .map((v) => (j ? "<td>" + v + "</td>" : "<th>" + v + "</th>"))
            .join("") +
          "</tr>",
      )
      .join("") +
    "</table></div>"
  );
}
export const grades = ["#f3e5cc", "#cce1a6", "#eed6c1", "#e1e3d2"];
export function mini(
  l: Layout,
  heat?: Uint32Array,
  waiting = false,
  ref?: Layout,
) {
  const changed = ref
    ? [
        ...l.items.filter(
          (i) =>
            !ref.items.some(
              (j) => j.id === i.id && i.p === j.p && i.slots === j.slots,
            ),
        ),
        ...ref.items.filter((i) => !l.items.some((j) => j.id === i.id)),
      ]
    : [];
  const rect = (p: number, c: string) =>
    `<rect x="${x(p) * 10}" y="${y(p) * 10}" width="10" height="10" fill="${c}" />`;
  let out =
    '<svg class="atlas" viewBox="-3 -3 346 266" role="img" aria-label="Event plan, north at top"><path fill="#f3e5cc" d="M0 0h120v190H0z"/><path fill="#cce1a6" d="M120 0h110v190H120z"/><path fill="#eed6c1" d="M230 0h110v190H230z"/><path fill="#e1e3d2" d="M0 190h340v70H0z"/>';
  for (const i of l.items)
    out += cells(i)
      .map((p) => rect(p, colors[i.k]))
      .join("");
  heat?.forEach((v, p) => {
    if (v) out += rect(p, heatColor(v, waiting));
  });
  return (
    out +
    changed
      .map(
        (i) =>
          `<circle cx="${x(i.p) * 10 + 5}" cy="${y(i.p) * 10 + 5}" r="8" fill="none" stroke="#aa2142" stroke-width="3"/>`,
      )
      .join("") +
    "</svg>"
  );
}
export function chart(
  run: Run,
  base: Run | null,
  time: number,
  key: "queued" | "spill" | "departed" = "queued",
) {
  const scale = Math.max(
    1,
    ...run.frames.map((f) => f[key]),
    ...(base?.frames.map((f) => f[key]) || []),
  );
  const T = run.last.t;
  const line = (r: Run) =>
    r.frames
      .map((f) => (300 * f.t) / T + "," + (78 - (74 * f[key]) / scale))
      .join(" ");
  return `<div class="graph"><svg viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label="${key} from zero to ${scale}">
 <path d="M0 78H300M0 42H300M0 4H300" stroke="#c5ccc1" stroke-dasharray="2 3"/>
 <polygon points="0,78 ${line(run)} 300,78" fill="#cfe7db"/>
 <polyline points="${line(run)}" fill="none" stroke="#136d5b" stroke-width="2"/>
 ${base ? '<polyline points="' + line(base) + '" stroke="#ca6036" stroke-width="1.6" stroke-dasharray="5 3" fill="none"/>' : ""}
 <path d="M${(time * 300) / T} 0v80" stroke="#143930" stroke-width="1.7"/></svg>
 <div class="row"><small>00:00</small><small>Max ${scale}</small><small>${clock(T)}</small></div></div>`;
}
export function ledger(p: Project, l = p.layout) {
  const r = resources(p.baseline ?? p.layout, l, p.costs);
  return (
    table([
      ["Change", "Units", "Rate", "Credits"],
      ...(["staff", "barrier", "path"] as const).map((k, j) => [
        ["Extra slots", "Barriers removed", "New path tiles"][j],
        r[k],
        p.costs[k],
        r[k] * p.costs[k],
      ]),
      ["Used", "", "", r.total],
      ["Remaining", "", "", r.remaining],
    ]) +
    `<p>Relative to baseline. ${p.costs.budget} planning credits available. No monetary value.</p>`
  );
}
export function comparison(run: Run, base: Run | null) {
  const f = run.summary,
    b = base?.summary;
  return table([
    ["At closing", "Baseline", "Current"],
    ...(
      [
        ["Blocked", "blocked"],
        ["Served", "served"],
        ["Departed", "departed"],
        ["Unfinished", "unfinished"],
        ["Queue person-s", "area"],
        ["Spill person-s", "overflow"],
        ["Peak queue", "peak"],
        ["Mean wait (s)", "mean"],
        ["P90 wait (s)", "p90"],
      ] as const
    ).map(([name, k]) => [name, b ? fmt(b[k]) : "—", fmt(f[k])]),
  ]);
}
export function sensitivity(o: Result, r: Result) {
  return table([
    [
      "Load",
      "Seed",
      "Left before",
      "Left after",
      "Queue s before",
      "Queue s after",
    ],
    ...r.rows.map((s, j) => [
      s.people,
      s.seed,
      o.rows[j].unfinished,
      s.unfinished,
      o.rows[j].area,
      s.area,
    ]),
  ]);
}
export const legend = (queue: boolean) =>
  '<div class="swatches">Person-s ' +
  (queue ? [1, 100, 300, 600, 1200] : [1, 5, 20, 60, 120])
    .map(
      (n) => '<i style="background:' + heatColor(n, queue) + '"></i>' + n + "+",
    )
    .join("") +
  "</div>";
export function breakdown(run: Run) {
  const ag = run.agents;
  function row(name: string, a: typeof ag) {
    return [
      name,
      a.length,
      a.filter((v) => !v.steps.length).length,
      a.filter((v) => v.exit >= 0).length,
      a.filter((v) => v.exit < 0).length,
    ];
  }
  return table([
    ["Group", "Arrived", "Blocked", "Left site", "Unfinished"],
    row(
      "Standard",
      ag.filter((v) => !v.wide),
    ),
    row(
      "Wider",
      ag.filter((v) => v.wide),
    ),
    ...run.net.gates.map((g) =>
      row(
        g.name,
        ag.filter((v) => v.gateId === g.id),
      ),
    ),
    ...zones.map((z, j) =>
      row(
        z,
        ag.filter((v) =>
          run.net.stations.some((b) => b.id === v.destId && zone(b.p) === j),
        ),
      ),
    ),
    ...["Opening", "Rush", "Late"].map((w, j) =>
      row(
        w,
        ag.filter((v) => v.wave === j),
      ),
    ),
  ]);
}
export const assumptions =
  "Fictional event · One destination per person. Visitors return to their gate after service. Unfinished includes blocked, walking, queued and serving visitors. Wait statistics include service starts only. Wider clearance requires a free neighbour on each axis per tile. This model cannot certify access, forecast real crowds or guide emergencies.";
