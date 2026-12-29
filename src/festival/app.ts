import {
  W,
  H,
  N,
  cells,
  coord,
  shapes,
  zone,
  zones,
  centers,
  kinds,
  labels,
  colors,
  scenarios,
  preset,
  read,
  validate,
  limits,
  serves,
  next,
  make,
  x,
  y,
  title,
  type Project,
  type Layout,
  type Kind,
  type Item,
  type Config,
  type Costs,
} from "./world";
import { network, simulate, digest, type Run } from "./engine";
import { mean, resources, trials, trialSeeds, type Result } from "./search";
import { viewport } from "./scene";
import { icon, pic, type Icon } from "../icons";
import {
  btn,
  clock,
  fmt,
  table,
  chart,
  mini,
  ledger,
  comparison,
  legend,
  breakdown,
  sensitivity,
  assumptions,
  grades,
} from "./visuals";
import { decode, vault, key } from "./storage";
declare const WORKER_SOURCE: string;
const $ = (id: string) => document.getElementById(id)!;
const input = (id: string) => $(id) as HTMLInputElement;
const show = (id: string, html: string) => ($(id).innerHTML = html);
const has = (id: string) => !!$(id);
let p = preset(),
  storageOK = true;
try {
  if (localStorage.getItem(key)) p = vault(localStorage).load();
} catch {
  storageOK = false;
}
const pages = ["Plan", "Simulate", "Analyze", "Optimize", "Report"] as const;
const symbols: Icon[] = [
  "MapIcon",
  "Play",
  "ChartSpline",
  "ScanSearch",
  "FileText",
];
const extra: Partial<Record<Kind, Icon>> = {
  Stage: "Music",
  Help: "HeartPulse",
  Water: "Droplets",
  Rest: "Tent",
};
let page: (typeof pages)[number] = "Plan",
  tool = "Select",
  selected = -1,
  cursor = -1,
  moving = false,
  layer: "walk" | "wait" | null = null,
  trace: number[] = [],
  playing = false,
  speed = 5,
  previous = 0,
  shown = true,
  compareMap: "walk" | "wait" = "wait";
let run: Run,
  base: Run | null,
  history: Layout[] = [],
  future: Layout[] = [],
  worker: Worker | undefined,
  results: (Result & { frontier: boolean })[] = [],
  chosen = 0,
  metric: "queued" | "spill" | "departed" = "queued";
const main = document.querySelector("main")!;
main.className = "ff";
main.innerHTML = `
<div class="mast"><strong class="brand"><svg viewBox="0 0 36 36" width="35" height="35" aria-hidden="true"><rect width="36" height="36" rx="9" fill="#C8F46E"/><path d="M9 25V11h18M9 18h13M17 25l10-10M20 15h7v7" fill="none" stroke="#15232B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="brandword"><span>FLOWFORGE<sup>04</sup></span><span class="modelmark">SIMULATION ONLY</span></span></strong>
<nav>${pages.map((s, j) => btn(s, symbols[j], s)).join("")}</nav>
<div class="right">${btn("guide", "CircleHelp", "", "", "Guide")}${btn("tour", "Clapperboard", "Judge demo")}</div></div>
<div class="projectbar">${btn("hub", "FolderOpen", "Projects")}<div class="projectidentity"><span class="overline">Workspace / Event plan</span><h1 id="projectName"></h1></div>${btn("rename", "Pencil", "", "", "Rename project")}<div class="spacer"></div><div class="model-state"><i></i><span>SIMULATION ONLY</span></div><small id="saved"></small>${btn("saveAs", "Save", "Save as", "line")}${btn("exportProject", "Download", "Export", "primary")}</div>
<div id="studio"><div id="left"></div><div id="center">
<div class="maptop"><div class="group">${btn("solid", "Box", "3D")}${btn("flat", "Grid2X2", "2D")}</div><div class="group">${btn("layers", "Layers", "Heatmap")}${btn("showNames", "MapPin", "", "", "Toggle names")}</div><div class="spacer"></div><small class="map-scale"><span>MODEL GRID</span><b>34 × 26 m</b></small></div>
<div id="world" role="application" aria-label="Festival editor. Arrow keys move, Enter applies the tool. Shift and arrows pan." tabindex="0"></div>
<div id="mapfoot"><div id="read"></div><div class="group">${btn("less", "Minus", "", "", "Zoom out")}${btn("more", "Plus", "", "", "Zoom in")}${btn("turn", "RotateCw", "", "", "Rotate")}${btn("overview", "Maximize", "", "", "Overview")}</div></div>
<div id="playbar">${btn("play3", "Play", "", "primary", "Play")}${btn("reset3", "RotateCcw", "", "", "Reset")}<small id="clock"></small><input aria-label="Timeline" id="seek" type="range" min="0"><small id="end"></small><select id="rate" aria-label="Speed">${[1, 2, 5, 10, 30].map((s) => '<option value="' + s + '" ' + (s === 5 ? "selected" : "") + ">" + s + "×</option>").join("")}</select></div>
</div><div id="right"></div></div><div id="desk" hidden></div>
<dialog id="pop"><div class="row"><h2 id="caption"></h2>${btn("close3", "X", "", "", "Close")}</div><div id="body3"></div><div role="alert" id="error3"></div></dialog><input type="file" hidden accept=".json" id="import3"><div id="notice" role="status"></div>`;
const world = $("world"),
  view = viewport(world),
  pop = $("pop") as HTMLDialogElement;
const editing = () => page === "Plan" || page === "Simulate";
function modal(name: string, html: string) {
  stop();
  $("caption").textContent = name;
  show("body3", html);
  show("error3", "");
  pop.showModal();
  pop.scrollTop = 0;
}
let toast = 0;
function notify(msg: string) {
  clearTimeout(toast);
  $("notice").textContent = msg;
  toast = window.setTimeout(() => ($("notice").textContent = ""), 3400);
}
function error(e: unknown) {
  const message = e instanceof Error ? e.message : "Could not complete action";
  if (pop.open) $("error3").textContent = message;
  else notify(message);
}
function autosave() {
  try {
    if (storageOK) vault(localStorage).store(p);
  } catch {
    storageOK = false;
  }
  $("saved").textContent = storageOK
    ? "✓ Saved locally"
    : "Storage unavailable · export";
}
function download(name: string, data: unknown) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([typeof data === "string" ? data : JSON.stringify(data, null, 2)]),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
const item = (q: number) => p.layout.items.find((i) => cells(i).includes(q));
function stop() {
  playing = false;
  if (run && editing()) stats();
  autosave();
}
function cancel() {
  worker?.terminate();
  worker = undefined;
}
function recalc() {
  cancel();
  results = [];
  chosen = 0;
  playing = false;
  moving = false;
  trace = [];
  selected = cursor = -1;
  run = simulate(network(p.layout), p.config, p.seed);
  base = p.baseline ? simulate(network(p.baseline), p.config, p.seed) : null;
  render();
  autosave();
}
function commit(items: Item[]) {
  const l = validate({ items });
  history.push(p.layout);
  future = [];
  p.layout = l;
  recalc();
}
function load(project: Project) {
  p = read(project);
  history = [];
  future = [];
  page = "Plan";
  tool = "Select";
  layer = null;
  pop.close();
  view.change(0);
  recalc();
}
function inspect() {
  const i = item(selected);
  if (!i)
    return (
      "<p>" +
      (kinds.includes(tool as Kind)
        ? labels[tool as Kind] +
          " · " +
          shapes[tool as Kind].join(" × ") +
          " m. " +
          (serves(tool as Kind)
            ? "Leave the front tile open below it in 2D."
            : "Choose a clear tile.")
        : tool === "Erase"
          ? "Choose an object to remove."
          : "Select an object for routes and capacity. Drag to pan or use Shift + arrows.") +
      "</p>"
    );
  const rs = run.net.routes.filter((r) => r.b.id === i.id);
  return `<div class="row"><h3>${i.name}</h3>${btn("focus", "Crosshair", "", "", "Focus selection")}</div><small>${zones[zone(i.p)]} · ${coord(i.p)}</small>
 ${rs.length ? `<p>${i.slots} parallel places · ${rs.filter((r) => r.steps.length).length}/${rs.length} routes</p><select aria-label="Trace route" id="route3"><option value="">Trace a route</option>${rs.map((r, j) => '<option value="' + j + '">' + r.g.name + " · " + (r.wide ? "Wider" : "Standard") + " · " + (r.steps.length ? r.steps.length - 1 + " m" : "Blocked") + "</option>").join("")}</select>` : ""}
 <div class="actions">${btn("edit", "Pencil", "Edit")}${btn("move3", "Move", "Move")}${btn("delete3", "Trash2", "", "", "Delete")}</div>`;
}
function toolbox() {
  show(
    "left",
    `<div class="panel-eyebrow">01 / LAYOUT EDITOR</div><div class="row"><h2>Site plan</h2><div>${btn("undo3", "Undo2", "", "", "Undo")}${btn("redo3", "Redo2", "", "", "Redo")}</div></div>
 <div class="pair">${btn("Select", "MousePointer2", "Select")}${btn("Erase", "Eraser", "Erase")}</div>
 <h4>Place objects</h4><div class="tools">${kinds.map((k) => `<button id="${k}" title="${labels[k]} · ${shapes[k].join(" × ")} m">${extra[k] ? '<i style="color:' + colors[k] + '">' + icon(extra[k]!, 23) + "</i>" : pic(k as "Tree")}${labels[k]}</button>`).join("")}</div>
 <div id="inspect3">${inspect()}</div><h4>Focus zone</h4>${zones.map((z, j) => `<button class="zone" id="zone${j}"><i style="background:${grades[j]}"></i>${z}${icon("ArrowUpRight", 14)}</button>`).join("")}`,
  );
  $(tool).classList.add("on");
  $("undo3").toggleAttribute("disabled", !history.length);
  $("redo3").toggleAttribute("disabled", !future.length);
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function display(f: Run["last"]) {
  if (!playing || speed > 5 || reduced.matches || p.time >= p.config.duration)
    return f;
  const alpha = Math.min(
    1,
    Math.max(0, ((performance.now() - previous) * speed) / 1000),
  );
  const next = new Map(run.frames[p.time + 1].people.map((a) => [a.id, a]));
  return {
    ...f,
    people: f.people.map((a) => {
      const b = next.get(a.id);
      if (!b || Math.hypot(a.x - b.x, a.y - b.y) > 1.6) return a;
      return {
        ...a,
        x: a.x + (b.x - a.x) * alpha,
        y: a.y + (b.y - a.y) * alpha,
      };
    }),
  };
}
function draw() {
  if (!editing()) return;
  const f = run.frames[p.time],
    q = cursor < 0 ? selected : cursor;
  view.update(
    p.layout,
    display(f),
    selected,
    cursor,
    trace,
    layer ? f[layer] : [],
    layer === "wait",
  );
  $("solid").classList.toggle("on", !view.plan());
  $("flat").classList.toggle("on", view.plan());
  $("solid").toggleAttribute("disabled", !view.available);
  $("turn").toggleAttribute("disabled", view.plan());
  $("showNames").toggleAttribute("disabled", view.plan());
  $("layers").classList.toggle("on", !!layer);
  show(
    "read",
    layer
      ? `<div class="pair">${btn("walk", "Footprints", "Walking", layer === "walk" ? "on" : "")}${btn("wait", "Clock3", "Queue", layer === "wait" ? "on" : "")}</div>${legend(layer === "wait")}<small>${q < 0 ? "Peak " + Math.max(...f[layer]) : coord(q) + " · " + f[layer][q]} person-s</small>`
      : `<small>${moving ? "Move · pick a clear tile" : q >= 0 ? coord(q) + " · " + (item(q)?.name || zones[zone(q)]) : tool === "Select" ? "Drag to pan · Scroll to zoom" : tool}</small>`,
  );
}
function stats() {
  if (!editing()) return;
  const f = run.frames[p.time],
    peak = Math.max(1, ...f.rows.map((s) => s.count)),
    top = [...f.rows]
      .sort((a, b) => b.count - a.count || b.peak - a.peak)
      .slice(0, 5);
  input("seek").max = String(p.config.duration);
  input("seek").value = String(p.time);
  $("clock").textContent = clock(p.time);
  $("end").textContent = clock(p.config.duration);
  show("play3", icon(playing ? "Pause" : "Play"));
  $("play3").setAttribute("aria-label", playing ? "Pause" : "Play");
  $("play3").title = playing ? "Pause" : "Play";
  show(
    "live",
    `${!run.net.routes.length ? '<p class="empty">Place a gate and a service destination to enable visits.</p>' : ""}<div class="panel-eyebrow">MODEL OUTPUT / AT CURSOR</div><div class="row"><h2>Visitor flow</h2><b class="status">${playing ? "Running" : p.time === p.config.duration ? "Closed" : "Paused"}</b></div>
 <div class="numbers">${[
   ["Arrived", f.arrived],
   ["On site", f.arrived - f.departed - f.blocked],
   ["In queue", f.queued],
   ["Departed", f.departed],
 ]
   .map(([k, v], i) => '<div class="metric metric-' + i + '"><span>' + k + '</span><strong>' + v + '</strong></div>')
   .join("")}</div>
 <div class="live-alert"><span><b>${f.unfinished}</b> unfinished</span><span><b>${f.blocked}</b> blocked</span></div>
 <div class="section"><div class="row"><h3>Queue timeline</h3><small>${f.spill} spill</small></div>${chart(run, base, p.time)}<div class="chart-legend"><span><i></i> Current</span><span><i></i> Baseline</span></div></div>
 ${
   page === "Simulate"
     ? `<div class="heatstats"><h3>On site now</h3>${[
         ["Walking in", f.inbound],
         ["Waiting", f.queued],
         ["In service", f.busy],
         ["Walking out", f.outbound],
       ]
         .map(
           ([name, n]) =>
             '<div class="row"><span>' + name + "</span><b>" + n + "</b></div>",
         )
         .join(
           "",
         )}<p>Mean wait · ${fmt(f.mean)}${f.mean === null ? "" : " s"} · ${f.served} served</p></div>`
     : ""
 }
 <div class="section"><div class="row"><h3>Longest queues</h3><small>People</small></div>${top.map((s) => `<button class="station" id="station${s.b.id}"><span>${s.b.name}</span><i><i style="width:${(100 * s.count) / peak}%;background:${colors[s.b.k]}"></i></i>${s.count}</button>`).join("") || "<p>Place a destination</p>"}</div>
 <div class="section"><div class="row"><h3>Route coverage</h3><small>Proxy</small></div>${[
   false,
   true,
 ]
   .map((w) => {
     const rs = run.net.routes.filter((r) => r.wide === w);
     return (
       '<div class="row route">' +
       (w ? "Wider clearance" : "Standard") +
       "<b>" +
       rs.filter((r) => r.steps.length).length +
       " / " +
       rs.length +
       "</b></div>"
     );
   })
   .join("")}</div>`,
  );
  draw();
}
function configForm() {
  const c = p.config;
  return `<div class="panel-eyebrow">02 / SCENARIO INPUTS</div><h2>Demand</h2><p>Exact ticket count · three arrival waves. Late share is the remainder.</p><form id="demand">
 ${Object.entries({
   people: "Attendance",
   duration: "Duration (s)",
   opening: "Opening %",
   rush: "Rush %",
   wide: "Wider group %",
   main: "First gate %",
   stage: "Stage share %",
   limit: "Line limit",
   seed: "Seed",
 })
   .map(([key, n]) => {
     const k = key as keyof Config;
     return numberField(
       k,
       n,
       key === "seed" ? p.seed : c[k],
       limits[k] || [0, 4294967295],
     );
   })
   .join("")}
 <button class="primary">Replay scenario</button></form><p>First gate · ${run.net.gates[0]?.name || "None"}. Other gates split the remainder. The line limit sets when overflow begins.</p>`;
}
function numberField(
  k: string,
  label: string,
  v: number,
  [min, max]: number[],
) {
  return `<label>${label}<input type="number" id="n${k}" value="${v}" min="${min}" max="${max}" required></label>`;
}
function render() {
  $("projectName").textContent = p.name;
  for (const k of pages) {
    $(k).classList.toggle("current", page === k);
    $(k).setAttribute("aria-pressed", String(page === k));
  }
  $("studio").hidden = !editing();
  $("desk").hidden = editing();
  if (editing()) {
    show("desk", "");
    if (page === "Plan") toolbox();
    else show("left", configForm());
    show(
      "right",
      '<div id="live"></div>' +
        btn("runSearch", "ScanSearch", "Optimize layout", "primary full") +
        btn("anchor", "GitCompareArrows", "Set baseline", "line full"),
    );
    view.resize();
    stats();
  } else {
    show("left", "");
    show("right", "");
    if (page === "Analyze") analyze();
    if (page === "Optimize") searchPage();
    if (page === "Report") report();
  }
}
function go(to: typeof page) {
  stop();
  cancel();
  page = to;
  moving = false;
  tool = "Select";
  trace = [];
  selected = cursor = -1;
  render();
  window.scrollTo(0, 0);
}
function apply(q: number) {
  if (q < 0) return;
  if (page === "Simulate") {
    selected = q;
    draw();
    return;
  }
  const old = item(selected),
    hit = item(q);
  if (moving && old)
    commit(p.layout.items.map((i) => (i === old ? { ...i, p: q } : i)));
  else if (tool === "Select") {
    selected = q;
    trace = [];
    toolbox();
    draw();
  } else if (tool === "Erase") {
    if (hit) commit(p.layout.items.filter((i) => i !== hit));
  } else commit([...p.layout.items, make(tool as Kind, q, next(p.layout))]);
}
function head(k: string, desc: string, actions = "") {
  return `<div class="row heading"><div><div class="heading-meta"><span class="section-tag">SYNTHETIC EXPERIMENT</span><small>SEED ${p.seed} · ${p.config.people} TICKETS · ${clock(p.config.duration)}</small></div><h2>${k}</h2><p>${desc}</p></div><div class="actions">${actions}</div></div>`;
}
function outcomeBand(a: Run, b: Run | null) {
  if (!b) return "";
  const cards = [
    {title: "Unfinished visits", before: b.summary.unfinished, after: a.summary.unfinished, unit: "people", info: "Lower means more visitors finish"},
    {title: "Total queue time", before: b.summary.area, after: a.summary.area, unit: "person-s", info: "All waits, including unfinished"},
    {title: "Blocked visits", before: b.summary.blocked, after: a.summary.blocked, unit: "people", info: "Simplified route-clearance model"}
  ];
  return '<div class="tradeoff"><div class="tradeoff-head"><h3>Decision evidence</h3><small>AT CLOSING · SAME SEED AND DEMAND</small></div><div class="evidence-grid">' +
    cards.map(c => {
      const diff=c.after-c.before;
      const direction=diff === 0 ? "No change" : diff < 0 ? "Lower" : "Higher";
      return '<article class="evidence-card"><span class="evidence-label">'+c.title+'</span><div class="evidence-values"><small>'+fmt(c.before)+'</small><span aria-hidden="true">→</span><strong>'+fmt(c.after)+'</strong><small>'+c.unit+'</small></div><span class="delta '+(diff<0?"better":diff>0?"worse":"same")+'">'+direction+' · '+(diff>0?"+":"")+fmt(diff)+'</span><p>'+c.info+'</p></article>';
    }).join("") + '</div><p class="evidence-note">Baseline → current. A reduction in unfinished visits can coincide with longer queues. These outputs are simulated, not measured field results or safety approval.</p></div>';
}
function analyze() {
  const b = base!,
    q = compareMap === "wait";
  const top = Array.from(run.last[compareMap].keys())
    .map((i) => ({ i, a: b.last[compareMap][i], v: run.last[compareMap][i] }))
    .filter((i) => i.a || i.v)
    .sort((a, b) => Math.abs(b.v - b.a) - Math.abs(a.v - a.a) || b.v - a.v)
    .slice(0, 5);
  show(
    "desk",
    head(
      "Flow analysis",
      "Closing outcomes · shared demand and seed. A change to gates or destinations can reassign tickets.",
      btn("anchor", "GitCompareArrows", "Set baseline", "line") +
        btn("runSearch", "ScanSearch", "Optimize", "primary"),
    ) + outcomeBand(run, base) +
      `
 <div class="columns"><section><div class="row"><h3>Where time accumulates</h3><div class="group">${btn("aWalk", "Footprints", "Walking", q ? "" : "on")}${btn("aWait", "Clock3", "Queue", q ? "on" : "")}</div></div>
 <div class="maps3">${[b, run].map((r, j) => "<div><h4>" + (j ? "Current" : "Baseline") + "</h4>" + mini(j ? p.layout : p.baseline!, r.last[compareMap], q) + "</div>").join("")}</div>${legend(q)}
 <p>${q ? "Queue time follows the occupied tile, including overflow." : "Walking includes arrival and return trips."} Counts sum elapsed person-seconds per tile.</p>
 ${table([["Largest shifts · col, row", "Before", "After", "Δ s"], ...top.map(({ i, a, v }) => [coord(i), a, v, v - a])])}
 <div class="row"><h3>Through time</h3><select id="metric" aria-label="Chart measure">${["queued", "spill", "departed"].map((m) => "<option " + (metric === m ? "selected" : "") + ">" + m + "</option>").join("")}</select></div>${chart(run, b, p.time, metric)}<p>Teal · current &nbsp; Dashed · baseline &nbsp; Cursor · ${clock(p.time)}</p>
 </section><section><h3>Visit outcomes</h3>${comparison(run, b)}<p>${assumptions}</p><h3>Current groups</h3>${breakdown(run)}<p>Rows group the same visitors by clearance, gate, assigned zone and wave. Groups overlap.</p></section></div>`,
  );
}
function reportData() {
  return {
    project: p,
    assumptions,
    engine: p.model,
    units: "metres, people, seconds and person-seconds",
    cost: resources(p.baseline!, p.layout, p.costs),
    current: run.summary,
    baseline: base!.summary,
    currentBatch: trials(p, p.layout),
    baselineBatch: trials(p, p.baseline!),
    visits: digest(run),
    baselineVisits: digest(base!),
  };
}
function report() {
  const r = reportData();
  show(
    "desk",
    head(
      "Experiment report",
      "At closing · " + p.name,
      btn("downloadReport", "Download", "Replay JSON", "primary") +
        btn("csv3", "FileText", "Visits CSV", "line"),
    ) + outcomeBand(run, base) +
      `
 <div class="columns"><section><h3>Event plan</h3>${mini(p.layout, undefined, false, p.baseline!)}
 <p>Changes ringed in red against the saved baseline. 34 × 26 one-metre tiles.</p>
 ${table([["Destination", "Zone", "Tile", "Slots"], ...run.net.stations.map((i) => [i.name, zones[zone(i.p)], coord(i.p), i.slots])])}
 <h3>Resources</h3>${ledger(p)}
 </section><section><h3>Closing snapshot</h3>${comparison(run, base)}<h3>Matched demand trials</h3><p>Three seeds at planned attendance and +25% rounded up. Unfinished includes blocked visitors.</p>
 ${table([["Seed", "People", "Left before", "Left after", "Spill s after"], ...r.currentBatch.rows.map((s, j) => [s.seed, s.people, r.baselineBatch.rows[j].unfinished, s.unfinished, s.overflow])])}
 <h3>Assumptions</h3><p>${assumptions}</p>
 <p>Opening ${p.config.opening}% · Rush ${p.config.rush}% · Late ${100 - p.config.opening - p.config.rush}%. Wider group ${p.config.wide}%. Stage preference ${p.config.stage}%. First gate share ${p.config.main}%. Line limit ${p.config.limit} per destination.</p>
 <p>Interface V4 · Simulation engine 3.0.0 · Import the JSON through Projects to reconstruct this experiment. Results are recomputed. CSV contains both visit logs with −1 for events not reached.</p></section></div>`,
  );
}
function searchPage() {
  show(
    "desk",
    head(
      "Resource planner",
      "Test affordable interventions against matched synthetic visitors. Every open route must stay open.",
      btn("anchor", "GitCompareArrows", "Set baseline", "line"),
    ) +
      `
 <div class="columns search3"><section><h3>Intervention budget</h3><form id="costForm">
 ${Object.entries({
   budget: "Credits available",
   staff: "Extra service slot",
   barrier: "Remove barrier",
   path: "Pave one tile",
 })
   .map(([k, n]) =>
     numberField(
       k,
       n,
       p.costs[k as keyof Costs],
       k === "budget" ? [0, 200] : [1, 30],
     ),
   )
   .join("")}
 <label>After route coverage<select id="priority"><option value="finish">Worst unfinished</option><option value="queue" ${p.priority === "queue" ? "selected" : ""}>Mean queue time</option></select></label>
 <button class="primary full" id="solve">Update & search</button></form>
 <h3>Current allocation</h3><div id="currentLedger">${ledger(p)}</div>
 <details><summary>Search constraints</summary><p>Tests up to two route-opening removals from the first 16 barriers by ID, up to two slots at the two busiest destinations by peak queue, and an optional package of up to three high-use path tiles. No lost routes. Existing edits count against budget. Costs measure planning effort only.</p><p>Orders by missing routes, chosen priority, mean unfinished, mean queue time and credits. Diamonds mark non-dominated plans across cost, missing routes, worst and mean unfinished and mean queue time. Search is bounded. Results describe this sample only.</p></details>
 </section><section id="searchBody"></section></div>`,
  );
  if (results.length) showResults();
  else
    show(
      "searchBody",
      "<div class='optimizer-intro'><div class='panel-eyebrow'>WHAT-IF / MATCHED TRIALS</div><h3>Test the trade-off, not just the queue.</h3><p>Compare three seeds at planned and surge demand. Increase capacity, remove barriers or improve paths.</p></div>" +
        btn("startSearch", "ScanSearch", "Run search", "primary") +
        mini(p.layout),
    );
}
function solve() {
  $("notice").textContent = "";
  cancel();
  results = [];
  chosen = 0;
  autosave();
  show("currentLedger", ledger(p));
  show(
    "searchBody",
    '<h3>Evaluating layouts</h3><p id="progress">Preparing paired schedules…</p>' +
      btn("cancel", "X", "Cancel", "line"),
  );
  const url = URL.createObjectURL(
    new Blob([WORKER_SOURCE], { type: "text/javascript" }),
  );
  const w = (worker = new Worker(url));
  URL.revokeObjectURL(url);
  w.onerror = () => {
    cancel();
    show(
      "searchBody",
      "<p>Worker unavailable. Allow local blob workers and try again.</p>",
    );
  };
  w.onmessage = ({ data }) => {
    if (w !== worker) return;
    if (data.error) {
      cancel();
      $("searchBody").textContent = data.error;
    } else if (data.results) {
      results = data.results;
      cancel();
      showResults();
    } else
      $("progress").textContent =
        data.count +
        " of " +
        data.total +
        " plans · " +
        data.count * 6 +
        " runs";
  };
  w.postMessage(p);
}
function showResults() {
  const r = results[chosen],
    o = results.find((r) => r.desc === "Keep current plan")!;
  const delta = (n: number) => (n > 0 ? "+" : "") + fmt(n);
  show(
    "searchBody",
    `<div class="row"><h3>${results.length} plans · ${results.length * 6} runs</h3>${btn("batchFile", "Download", "Results", "line")}</div><p>Seeds ${trialSeeds(p).join(", ")} · ${p.config.people} and ${Math.ceil(p.config.people * 1.25)} visitors. Three paired runs per load.</p>
 <div class="featured"><div>${mini(r.layout, undefined, false, p.layout)}</div><div><small>${chosen ? "ALTERNATIVE " + (chosen + 1) : "TOP RANKED"} · ${r.cost.total} CREDITS</small><h3>${r.desc}</h3><p>Vs current · ${delta(r.left - o.left)} unfinished on average, ${delta(r.area - o.area)} queue person-s and ${delta(r.spill - o.spill)} overflow person-s. Worst unfinished ${o.worst} → ${r.worst}.</p>
 ${r !== o ? btn("applyBest", "Check", "Apply & analyze", "primary") : "Current plan"}</div></div>
 <div class="candidate-evidence"><div><span>Mean unfinished</span><strong>${fmt(o.left)} <i>→</i> ${fmt(r.left)}</strong><small>People · six matched runs</small></div><div><span>Mean total queue time</span><strong>${fmt(o.area)} <i>→</i> ${fmt(r.area)}</strong><small>Person-seconds · six matched runs</small></div></div>
 <div class="heatstats"><div class="row"><h3>Demand sensitivity</h3><small>Unfinished · mean of 3</small></div>
 ${[0, 3]
   .map((offset) => {
     const values = (v: Result) =>
       v.rows.slice(offset, offset + 3).map((s) => s.unfinished);
     const ns = values(r);
     return (
       '<div class="row"><span>' +
       (offset ? "Surge" : "Planned") +
       " · " +
       r.rows[offset].people +
       "</span><b>" +
       fmt(mean(values(o))) +
       " → " +
       fmt(mean(ns)) +
       " (" +
       Math.min(...ns) +
       "–" +
       Math.max(...ns) +
       ")</b></div>"
     );
   })
   .join("")}</div>
 <details><summary>Selected costs and six trial results</summary>${ledger(p, r.layout)}${sensitivity(o, r)}<p>Applying preserves the saved baseline. The table above compares the current design with the selected alternative.</p></details>
 <div class="ranking"><div><b>Ranked options</b><b>Cost</b><b>Miss</b><b>Worst</b><b>Left</b><b>Queue s</b></div>${results.map((v, j) => `<button id="pick${j}" aria-pressed="${j === chosen}"><span>${v.frontier ? "◆ " : ""}${v.desc}</span><span>${v.cost.total}</span><span>${v.missing}</span><span>${v.worst}</span><span>${fmt(v.left)}</span><span>${fmt(v.area)}</span></button>`).join("")}</div>
 <p>◆ Pareto frontier · Miss counts missing route pairs across classes. Worst and Left show maximum and mean unfinished. Queue s is mean person-seconds waiting, including unfinished waits.</p>`,
  );
}
function hub() {
  let saves: string[] = [];
  try {
    saves = vault(localStorage).list();
  } catch {}
  modal(
    "Projects",
    `<p>Autosave keeps one active festival in this browser. Save a named copy before switching. Export to move between devices.</p>${btn("importBtn", "FolderOpen", "Import JSON", "primary")} ${btn("legacy", "Store", "Original v2 market", "line")}
 <h4>Scenario library</h4>${Object.entries(scenarios)
   .map(
     ([k, c], j) =>
       `<button class="library" id="preset${j}">${k}<small>${c.people} · ${clock(c.duration)}</small></button>`,
   )
   .join("")}
 <button class="library" id="empty3">Empty festival grid<small>34 × 26 m</small></button><h4>Named copies</h4>${saves.map((k, j) => '<button class="library" id="openSaved' + j + '"></button>').join("") || "<p>No named copies yet</p>"}<p>Original market opens the separate 17 × 13 model. Export edits there before returning.</p>`,
  );
  saves.forEach((k, j) => {
    $("openSaved" + j).textContent = k.slice((key + ".save.").length);
    $("openSaved" + j).onclick = () => {
      try {
        load(vault(localStorage).load(k));
      } catch (e) {
        error(e);
      }
    };
  });
}
function tour() {
  modal(
    "One stage, two bottlenecks",
    `<small>GUIDED EXPERIMENT · 1 / 3</small><p>A campus festival has 12 effort credits. Two narrow approaches keep some visitors from reaching a food booth and the stage. What happens if more people can join the stage line?</p>${mini(preset().layout)}<p>This walkthrough uses fictional attendance. Save a named copy first to keep the active project.</p>${btn("tourLoad", "ArrowRight", "Load festival & test", "primary")}`,
  );
}
function showTour() {
  const changed = {
    items: p.layout.items.filter(
      (i) => i.p !== 5 * W + 2 && i.p !== 5 * W + 15,
    ),
  };
  const s = simulate(network(changed), p.config, p.seed, false).summary,
    b = run.summary;
  modal(
    "Opening the approaches",
    `<small>GUIDED EXPERIMENT · 2 / 3 · SEED ${p.seed}</small><p>The rings mark the two barriers in this trial. Every visitor keeps the same gate, destination and service draw.</p>${mini(changed, undefined, false, p.layout)}${table(
      [
        ["At closing", "Original", "Open"],
        ["Blocked", b.blocked, s.blocked],
        ["Queue person-s", b.area, s.area],
        ["Unfinished", b.unfinished, s.unfinished],
      ],
    )}<p>Newly admitted visitors also need service. Now test capacity against the original layout at both planned and surge demand.</p>${btn("tourSolve", "ScanSearch", "3 / 3 · Compare options", "primary")}`,
  );
}
function act(id: string) {
  if ((pages as readonly string[]).includes(id)) {
    go(id as typeof page);
    return;
  }
  if ([...kinds, "Erase", "Select"].includes(id)) {
    tool = id;
    moving = false;
    selected = -1;
    trace = [];
    toolbox();
    draw();
    // On stacked layouts, selecting a placement tool below the map should
    // bring the actual editing surface back into view immediately.
    if (matchMedia("(max-width: 900px)").matches) {
      world.scrollIntoView({ block: "center", behavior: "auto" });
    }
    return;
  }
  if (id.startsWith("zone")) {
    view.focus(centers[+id.slice(4)]);
    if (matchMedia("(max-width: 900px)").matches) {
      world.scrollIntoView({ block: "center", behavior: "auto" });
    }
    return;
  }
  if (id.startsWith("preset")) {
    load(
      preset(Object.keys(scenarios)[+id.slice(6)] as keyof typeof scenarios),
    );
    return;
  }
  if (id.startsWith("station")) {
    const b = run.net.stations.find((i) => i.id === +id.slice(7))!;
    go("Plan");
    apply(b.p);
    view.focus(b.p);
    return;
  }
  if (id.startsWith("pick")) {
    const s = main.querySelector(".ranking")!.scrollTop;
    chosen = +id.slice(4);
    showResults();
    main.querySelector(".ranking")!.scrollTop = s;
    $(id).focus({ preventScroll: true });
    return;
  }
  switch (id) {
    case "guide":
      modal(
        "Workspace guide",
        `<h3>Plan and simulate</h3><p>Choose a tool and place it on open tiles. Select an object to edit, move, focus or remove it. Services use the tile directly below their footprint, left of centre for even widths. Trace routes from the inspector. Switch to 2D for precision. Drag to pan, scroll to zoom or reset with Overview.</p><p>Keyboard: Tab to the map. Arrows move, Shift + arrows pan, Enter selects or places, Delete removes, Escape cancels. F focuses a tile. Use Simulate to change the waves. Play and scrub in either view.</p><h3>Map key</h3><p>Gold paths speed walking. Violet visitors use wider clearance in 3D, navy visitors are returning. Purple dots indicate wider clearance in 2D. Stage, booths, rest tents, help and water serve visitors. Benches, trees and barriers block movement. Queue overflow occupies the approach. Tile colours show cumulative time. In plan view E is a gate, S stage, W water, H help, R rest, B bench, F barrier, T tree. Booths use IDs. Zone colours indicate food, green, makers and welcome areas.</p><h3>Compare</h3><p>Set baseline before editing. The optimizer charges for extra slots, removed barriers and paved tiles against this baseline. It does not price a full event. Save a named copy or export before replacing a project.</p><p>${assumptions}</p>`,
      );
      break;
    case "tour":
      tour();
      break;
    case "tourLoad":
      load(preset());
      showTour();
      break;
    case "tourSolve":
      pop.close();
      go("Optimize");
      solve();
      break;
    case "hub":
      hub();
      break;
    case "legacy":
      location.hash = "market";
      break;
    case "empty3":
      load({
        ...preset(),
        layout: { items: [] },
        baseline: { items: [] },
        time: 0,
        name: "Untitled festival",
      });
      break;
    case "saveAs":
    case "rename":
      modal(
        id === "rename" ? "Rename project" : "Save a named copy",
        `<form id="${id}Form"><label>Name<input id="title3" required maxlength="36" value="${p.name}"></label><p>${id === "rename" ? "Updates the active project." : "A matching name replaces that saved copy."}</p><button class="primary">Save</button></form>`,
      );
      break;
    case "exportProject":
      download("festival.json", p);
      break;
    case "importBtn":
      input("import3").click();
      break;
    case "close3":
      pop.close();
      break;
    case "anchor":
      modal(
        "Replace baseline?",
        `<p>The current layout becomes the new reference for comparisons and resource spending. Export first to keep the previous reference.</p>${btn("confirmRef", "Check", "Set baseline", "primary")}`,
      );
      break;
    case "confirmRef":
      pop.close();
      p.baseline = p.layout;
      recalc();
      notify("Baseline saved");
      break;
    case "undo3":
      future.push(p.layout);
      p.layout = history.pop()!;
      recalc();
      break;
    case "redo3":
      history.push(p.layout);
      p.layout = future.pop()!;
      recalc();
      break;
    case "delete3":
      commit(p.layout.items.filter((i) => i !== item(selected)));
      break;
    case "move3":
      moving = true;
      trace = [];
      cursor = selected;
      world.focus();
      draw();
      break;
    case "focus":
      view.focus(selected);
      break;
    case "edit": {
      const i = item(selected)!;
      modal(
        labels[i.k],
        `<form id="objectForm"><label>Name<input required maxlength="36" id="objName" value="${i.name}"></label>${serves(i.k) ? numberField("slots", "Parallel service slots", i.slots, [1, 16]) : ""}<button class="primary">Update object</button></form>`,
      );
      break;
    }
    case "flat":
    case "solid":
      if (view.plan() !== (id === "flat")) view.change(1, 0, true);
      draw();
      break;
    case "overview":
      view.change(0);
      break;
    case "turn":
      view.change(1, Math.PI / 4);
      break;
    case "less":
    case "more":
      view.change(id === "more" ? 1.25 : 0.8);
      break;
    case "showNames":
      shown = !shown;
      view.labels(shown);
      $("showNames").setAttribute("aria-pressed", String(shown));
      break;
    case "layers":
      layer = layer ? null : "walk";
      draw();
      break;
    case "walk":
    case "wait":
      layer = id;
      draw();
      break;
    case "aWalk":
    case "aWait":
      compareMap = id === "aWalk" ? "walk" : "wait";
      analyze();
      break;
    case "play3":
      if (p.time === p.config.duration) p.time = 0;
      playing = !playing;
      previous = performance.now();
      stats();
      autosave();
      break;
    case "reset3":
      p.time = 0;
      stop();
      break;
    case "runSearch":
      go("Optimize");
      solve();
      break;
    case "startSearch":
      solve();
      break;
    case "cancel":
      cancel();
      searchPage();
      notify("Search cancelled");
      break;
    case "batchFile":
      download("alternatives.json", { project: p, results });
      break;
    case "applyBest": {
      const best = results[chosen];
      p.time = p.config.duration;
      page = "Analyze";
      commit(best.layout.items);
      notify("Applied · undo in Plan");
      break;
    }
    case "downloadReport":
      download("festival-report.json", reportData());
      break;
    case "csv3": {
      const rows = [
        ...digest(run).map((r) => ({ plan: "current", ...r })),
        ...digest(base!).map((r) => ({ plan: "baseline", ...r })),
      ];
      download(
        "visits.csv",
        [
          "plan,id,t,wave,wide,gate,destination,duration,blocked,join,start,end,exit",
          ...rows.map((r) => Object.values(r).join(",")),
        ].join("\r\n"),
      );
      break;
    }
  }
}
main.onclick = (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (b?.id)
    try {
      act(b.id);
    } catch (e) {
      error(e);
    }
};
main.onsubmit = (e) => {
  e.preventDefault();
  try {
    const id = (e.target as HTMLElement).id;
    const n = (k: string) => Number(input("n" + k).value);
    if (id === "renameForm" || id === "saveAsForm") {
      const name = title(input("title3").value);
      if (id === "saveAsForm") vault(localStorage).store({ ...p, name }, true);
      p.name = name;
      pop.close();
      $("projectName").textContent = p.name;
      if (page === "Report") report();
      autosave();
      notify("Saved " + name);
    } else if (id === "objectForm") {
      const i = item(selected)!;
      commit(
        p.layout.items.map((j) =>
          i === j
            ? {
                ...i,
                name: title(input("objName").value),
                slots: serves(i.k) ? n("slots") : 0,
              }
            : j,
        ),
      );
      pop.close();
    } else if (id === "demand") {
      const config = { ...p.config };
      for (const k of Object.keys(config) as (keyof Config)[]) config[k] = n(k);
      p = read({ ...p, config, seed: n("seed"), time: 0 });
      recalc();
      notify("Scenario replayed from 00:00");
    } else if (id === "costForm") {
      const costs = { ...p.costs };
      for (const k of Object.keys(costs) as (keyof Costs)[]) costs[k] = n(k);
      p = read({
        ...p,
        costs,
        priority: input("priority").value as Project["priority"],
      });
      solve();
    }
  } catch (e) {
    error(e);
  }
};
input("import3").onchange = async () => {
  const f = input("import3").files?.[0];
  if (!f) return;
  try {
    if (f.size > 4000000) throw Error("Use a project under 4 MB.");
    const data = decode(await f.text());
    if (data.legacy) {
      sessionStorage.setItem("flowforge.legacy", JSON.stringify(data.legacy));
      location.hash = "market";
    } else load(data.project!);
  } catch (e) {
    error(e);
  } finally {
    input("import3").value = "";
  }
};
main.onchange = (e) => {
  const i = e.target as HTMLInputElement;
  if (i.id === "route3") {
    const r = run.net.routes.filter((r) => r.b.id === item(selected)?.id)[
      Number(i.value)
    ];
    trace = i.value ? r.steps : [];
    if (i.value && !trace.length) notify("Route blocked");
    draw();
  }
  if (i.id === "metric") {
    metric = i.value as typeof metric;
    analyze();
  }
  if (i.id === "rate") {
    speed = Number(i.value);
    previous = performance.now();
  }
};
$("seek").oninput = () => {
  p.time = Number(input("seek").value);
  stop();
};
setInterval(() => {
  if (!playing) return;
  const ticks = Math.floor(((performance.now() - previous) * speed) / 1000);
  if (ticks) {
    previous += (ticks * 1000) / speed;
    p.time = Math.min(p.config.duration, p.time + ticks);
    if (p.time === p.config.duration) playing = false;
    stats();
    autosave();
  } else if (speed <= 5 && !reduced.matches) draw();
}, 45);
let drag: { x: number; y: number; q: number; pan: boolean } | undefined;
world.onpointerdown = (e) => {
  if (e.button) return;
  drag = { x: e.clientX, y: e.clientY, q: view.pick(e), pan: false };
  world.setPointerCapture(e.pointerId);
};
world.onpointermove = (e) => {
  if (drag) {
    const a = e.clientX - drag.x,
      b = e.clientY - drag.y;
    if (drag.pan || Math.hypot(a, b) > 5) {
      drag.pan = true;
      view.pan(a, b);
      drag.x = e.clientX;
      drag.y = e.clientY;
    }
  } else if (!playing) {
    const q = view.pick(e);
    if (cursor !== q) {
      cursor = q;
      draw();
    }
  }
};
world.onpointerleave = () => {
  if (cursor >= 0 && !drag) {
    cursor = -1;
    draw();
  }
};
world.onpointercancel = () => (drag = undefined);
world.onpointerup = () => {
  const d = drag;
  drag = undefined;
  if (d && !d.pan)
    try {
      apply(d.q);
    } catch (e) {
      error(e);
    }
};
world.onwheel = (e) => {
  e.preventDefault();
  view.change(e.deltaY > 0 ? 0.9 : 1 / 0.9);
};
world.onkeydown = (e) => {
  const dirs: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowDown: W,
    ArrowUp: -W,
  };
  const d = dirs[e.key];
  let q = cursor < 0 ? (selected < 0 ? 13 * W + 16 : selected) : cursor;
  try {
    if (d) {
      if (e.shiftKey)
        view.pan(
          Math.abs(d) === 1 ? -d * 45 : 0,
          Math.abs(d) > 1 ? (-d / W) * 45 : 0,
        );
      else {
        if (q + d >= 0 && q + d < N && Math.abs(x(q) - x(q + d)) < 2) q += d;
        cursor = q;
        draw();
        notify(coord(q) + " · " + (item(q)?.name || "Open"));
      }
    } else if (e.key === "Enter") apply(q);
    else if (e.key === "Delete" && page === "Plan" && item(q))
      commit(p.layout.items.filter((i) => i !== item(q)));
    else if (e.key === "Escape" && page === "Plan") act("Select");
    else if (e.key.toLowerCase() === "f") view.focus(q);
    else return;
    e.preventDefault();
  } catch (e) {
    error(e);
  }
};
new ResizeObserver(() => {
  if (editing()) view.resize();
}).observe(world);
recalc();
if (!view.available) notify("WebGL unavailable · 2D mode");
