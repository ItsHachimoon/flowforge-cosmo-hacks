import {
  defaults,
  presets,
  presetName,
  parseProject,
  type Config,
  type Project,
} from "./scenario";
import {
  candidates,
  evaluate,
  frontier,
  rank,
  seeds,
  tile,
  nextId,
  type Result,
} from "./search";
import {
  levels,
  num,
  chart,
  hot,
  map,
  experiment,
  recommendation,
  metrics,
} from "./analysis";
let config: Config = defaults,
  budget = 4,
  layer: "visits" | "queue" | null = null;
import {
  type Item,
  type Layout,
  type Kind,
  type Run,
  W,
  H,
  T,
  x,
  y,
  kinds,
  nameOf,
  sample,
  improved,
  validate,
  cells,
  simulate,
} from "./model";
import { viewport, color } from "./view";
import { icon, pic, type Icon } from "./icons";
const $ = (id: string) => document.getElementById(id)!;
const btn = (id: string, i: Icon, title: string, label = "", cl = "") =>
  `<button class="${cl}" id="${id}" title="${title}" aria-label="${title}">${icon(i)}${label}</button>`;
let layout = sample(),
  seed = 42,
  time = 100,
  speed = 2,
  playing = false,
  tool: string = "Select",
  selected = -1,
  hover = -1,
  moving = false;
let run = simulate(layout, seed, config),
  base: Run | undefined,
  history: Layout[] = [],
  future: Layout[] = [];
const clock = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, "0") +
  ":" +
  String(n % 60).padStart(2, "0");
const fmt = (n: number | null) =>
  n === null ? "—" : Number(n.toFixed(1)) + "s";
const labels = [
  "Market booth",
  "Walkway",
  "Entrance",
  "Service counter",
  "Seating",
  "Barrier",
  "Tree",
];
document.querySelector("main")!.innerHTML = `
<header><strong><svg width="33" height="33" viewBox="0 0 36 36"><path fill="#11765d" d="M2 11 18 2l16 9-16 9zM2 16l16 9 13-7v6l-13 8L2 23z"/><path fill="#91cd76" d="m2 11 16-9 6 3-16 9z"/></svg>FLOWFORGE</strong><small class="version">2.0</small>
<button id="file">${icon("FolderOpen")} <span>Project</span> ${icon("ChevronDown", 15)}</button><div class="spacer"></div>
${btn("help", "CircleHelp", "Guide", "<span>Guide</span>")}${btn("demo", "Clapperboard", "Judge demo", "<span>Judge demo</span>", "outline")}${btn("export", "Download", "Export", "<span>Export</span>", "dark")}</header>
<div id="work">
<aside><div class="row"><h2>Layout tools</h2><div class="spacer"></div>${btn("undo", "Undo2", "Undo")}${btn("redo", "Redo2", "Redo")}</div>
<div id="tools"><div class="row modes">${btn("Select", "MousePointer2", "Select", "Select")}${btn("Erase", "Eraser", "Erase", "Erase")}</div>
<h4>Place objects</h4>
${kinds.map((k, j) => `<button id="${k}">${pic(k)}${labels[j]}</button>`).join("")}</div>
<div id="inspect"></div><div class="spacer"></div>
<button id="settings">${icon("Settings2")} Event settings</button></aside>
<section id="stage"><div id="top" class="row"><div id="market"><h1>Pasar Harmoni</h1><small id="scenario"></small></div><div class="spacer"></div><div class="cluster">${btn("three", "Box", "3D view", "3D")}${btn("two", "Grid2X2", "2D view", "2D")}</div><div class="cluster">${btn("heat", "Layers", "Heatmap", "<span>Heatmap</span>")}</div></div>
<div id="scene" tabindex="0" role="application" aria-label="Market grid. Arrow keys move, Enter applies tool, Delete removes, Escape cancels"></div>
<div id="legend" hidden><div class="row"><button id="walkmap">Walking</button><button id="waitmap">Waiting</button></div><div id="scale"><i></i>1<i></i>5<i></i>20<i></i>60<i></i>120+ s</div><div id="readout"></div></div>
<div id="hint" role="status"></div>
<div class="cluster" id="camera">${btn("labels", "MapPin", "Toggle booth labels")}${btn("out", "Minus", "Zoom out")}${btn("in", "Plus", "Zoom in")}${btn("rotate", "RotateCw", "Rotate view")}${btn("fit", "Maximize", "Fit market")}</div>
<div id="transport" class="row">${btn("play", "Play", "Play", "", "green")}${btn("reset", "RotateCcw", "Reset time")}<b id="now"></b><input id="time" type="range" min="0" max="300" aria-label="Timeline"><small>05:00</small><select id="speed" aria-label="Playback speed">${[1, 2, 5, 10, 30].map((i) => "<option " + (i === 2 ? "selected" : "") + ' value="' + i + '">' + i + "×</option>").join("")}</select></div></section>
<article><div class="row"><h2>Simulation</h2><div class="spacer"></div><b id="status"></b></div>
<div id="stats"></div><div id="totals"></div><div id="historyGraph"></div>
<div id="queues"></div><div id="access"></div><div class="spacer"></div>
<button class="green" id="optimize">${icon("ScanSearch")} Optimize layout</button>
<button class="outline" id="compare">${icon("GitCompareArrows")} Compare layouts</button>
<button id="data">${icon("ChartNoAxesCombined")} View run data</button></article></div>
<dialog><div class="row"><h2 id="title"></h2><div class="spacer"></div>${btn("close", "X", "Close")}</div><div id="content"></div></dialog><input type="file" accept=".json" hidden id="upload">`;
const view = viewport($("scene"));
const dialog = document.querySelector("dialog")!;
const on = (id: string, action: () => void) => ($(id).onclick = action);
const item = (p: number) => layout.items.find((i) => cells(i).includes(p));
let routeIndex = 0;
const routes = () =>
  selected < 0 ? [] : run.routes.filter((r) => r.b.id === item(selected)?.id);
function draw() {
  if (layer) {
    const values = run.frames[time][layer];
    const p = hover >= 0 ? hover : selected;
    $("readout").textContent =
      p >= 0
        ? tile(p) + " · " + values[p] + " person-s"
        : "Peak " + hot(values);
  }
  view.update(
    layout,
    displayFrame(),
    selected,
    hover,
    routes()[routeIndex]?.path || [],
    layer ? run.frames[time][layer] : [],
    layer === "queue",
  );
}
const hints: Record<string, string> = {
  Booth: "Place a 2 × 2 booth. Leave space below its left front corner in 2D.",
  Entry: "Place an arrival point on a free tile.",
  Counter: "Place beside a booth to add a server.",
  Path: "Walkway tiles increase walking speed by 18%.",
  Erase: "Click an occupied tile to remove it.",
  Select: "",
};
let timer = 0;
function hint(msg?: string) {
  clearTimeout(timer);
  $("hint").textContent =
    msg ||
    (moving
      ? "Choose a new free tile. Esc cancels."
      : (hints[tool] ?? "Choose an empty tile."));
  if (msg) timer = window.setTimeout(() => hint(), 3400);
}
function tools() {
  for (const k of [...kinds, "Select", "Erase"])
    $(k).classList.toggle("active", k === tool);
  $("undo").toggleAttribute("disabled", !history.length);
  $("redo").toggleAttribute("disabled", !future.length);
  const i = item(selected);
  $("inspect").innerHTML =
    selected < 0
      ? ""
      : `<b>${i ? nameOf(i) : "Empty tile"} · ${x(selected) + 1}, ${y(selected) + 1}</b>${i ? '<div class="row">' + btn("move", "Move", "Move", "Move") + btn("remove", "Trash2", "Delete") + "</div>" : ""}`;
  const options = routes();
  if (options.length) {
    $("inspect").innerHTML +=
      '<select aria-label="Inspect route" id="route">' +
      options
        .map(
          (r, j) =>
            '<option value="' +
            j +
            '">Entry ' +
            r.e.id +
            " · " +
            (r.wide ? "Wider" : "Standard") +
            "</option>",
        )
        .join("") +
      '</select><div id="distance"></div>';
    const menu = $("route") as HTMLSelectElement;
    menu.selectedIndex = routeIndex;
    const show = () => {
      routeIndex = menu.selectedIndex;
      const r = options[routeIndex];
      $("distance").textContent = r.path.length
        ? r.path.length - 1 + " m to service"
        : "Route blocked";
      draw();
    };
    menu.onchange = show;
    show();
  }
  if (i?.k === "Counter") {
    const booth = run.frames[0].rows.find((r) =>
      cells(r.b).some(
        (p) => Math.abs(x(p) - x(i.p)) + Math.abs(y(p) - y(i.p)) === 1,
      ),
    );
    $("inspect").innerHTML +=
      "<div>" +
      (booth
        ? "Staffed at " + nameOf(booth.b)
        : "Detached · no extra service") +
      "</div>";
  }
  if (i) {
    on("move", () => {
      moving = true;
      $("scene").focus({ preventScroll: true });
      hint();
    });
    on("remove", () => commit(layout.items.filter((o) => o !== i)));
  }
  $("three").classList.toggle("active", !view.plan());
  $("two").classList.toggle("active", view.plan());
  $("three").toggleAttribute("disabled", !view.available);
  $("labels").toggleAttribute("disabled", view.plan());
  $("rotate").toggleAttribute("disabled", view.plan());
  hint();
  draw();
}
function pause() {
  playing = false;
  stats();
}
function refresh() {
  playing = false;
  run = simulate(layout, seed, config);
  selected = hover = -1;
  moving = false;
  tools();
  stats();
  if (!run.routes.length)
    hint("Place an entrance and a market booth to serve visitors.");
}
function commit(items: Item[]) {
  try {
    validate({ version: 1, items });
  } catch (e) {
    hint((e as Error).message);
    return;
  }
  history.push(layout);
  future = [];
  layout = { version: 1, items };
  refresh();
}
function apply(p: number) {
  if (p < 0) return;
  const i = item(p),
    old = item(selected);
  if (moving && old)
    commit(layout.items.map((j) => (j === old ? { ...old, p } : j)));
  else if (tool === "Select") {
    routeIndex = 0;
    selected = p;
    tools();
  } else if (tool === "Erase") {
    if (i) commit(layout.items.filter((j) => j !== i));
  } else
    commit([
      ...layout.items,
      {
        k: tool as Kind,
        p,
        id: nextId(layout),
      },
    ]);
}
for (const k of [...kinds, "Select", "Erase"])
  on(k, () => {
    tool = k;
    moving = false;
    selected = -1;
    tools();
  });
on("undo", () => {
  future.push(layout);
  layout = history.pop()!;
  refresh();
});
on("redo", () => {
  history.push(layout);
  layout = future.pop()!;
  refresh();
});
const scene = $("scene");
scene.onclick = (e) => apply(view.pick(e));
scene.onpointermove = (e) => {
  const p = view.pick(e);
  if (p !== hover) {
    hover = p;
    draw();
  }
};
scene.onpointerleave = () => {
  hover = -1;
  draw();
};
scene.onkeydown = (e) => {
  let p = hover < 0 ? Math.floor((W * H) / 2) : hover;
  const n: Record<string, number> = {
    ArrowUp: -W,
    ArrowDown: W,
    ArrowLeft: -1,
    ArrowRight: 1,
  };
  if (n[e.key]) {
    if (
      p + n[e.key] >= 0 &&
      p + n[e.key] < W * H &&
      Math.abs(x(p + n[e.key]) - x(p)) <= 1
    )
      p += n[e.key];
    hover = p;
    draw();
    hint(
      "Tile " +
        (x(p) + 1) +
        ", " +
        (y(p) + 1) +
        " · " +
        (item(p)?.k || "Empty"),
    );
  } else if (e.key === "Enter") apply(p);
  else if (e.key === "Delete")
    commit(layout.items.filter((j) => j !== item(p)));
  else if (e.key === "Escape") $("Select").click();
  else return;
  e.preventDefault();
};
for (const k of ["three", "two"])
  on(k, () => {
    if (view.plan() !== (k === "two")) view.change(1, 0, true);
    tools();
  });
function setLayer(mode: typeof layer) {
  layer = mode;
  $("scale").innerHTML =
    levels(mode === "queue")
      .map((v) => "<i></i>" + v)
      .join("") + "+ s";
  $("legend").hidden = !mode;
  $("heat").classList.toggle("active", !!mode);
  $("heat").setAttribute("aria-pressed", String(!!mode));
  $("walkmap").classList.toggle("active", mode === "visits");
  $("waitmap").classList.toggle("active", mode === "queue");
  draw();
}
on("heat", () => setLayer(layer ? null : "visits"));
on("walkmap", () => setLayer("visits"));
on("waitmap", () => setLayer("queue"));
let labeled = true;
on("labels", () => {
  labeled = !labeled;
  view.labels(labeled);
  $("labels").classList.toggle("dim", !labeled);
});
on("in", () => view.change(1.15));
on("out", () => view.change(1 / 1.15));
on("rotate", () => view.change(1, Math.PI / 4));
on("fit", () => view.change(0));
new ResizeObserver(() => view.resize()).observe(scene);
function stats() {
  $("scenario").textContent =
    presetName(config) +
    " · Seed " +
    seed +
    (innerWidth > 840 ? " · 17 × 13 m" : "");
  $("historyGraph").innerHTML =
    '<div class="row">Queue over 5 min<small>' +
    (base ? "Dashed baseline" : "Peak " + run.frames[T].peak) +
    "</small></div>" +
    chart(run, base, time);
  $("totals").textContent =
    run.frames[time].unfinished +
    " unfinished · " +
    run.frames[time].classes.reduce((v, c) => v + c.blocked, 0) +
    " blocked";

  const f = run.frames[time];
  $("now").textContent = clock(time);
  ($("time") as HTMLInputElement).value = String(time);
  $("time").style.setProperty("--pct", (time / T) * 100 + "%");
  $("status").textContent = playing
    ? "Running"
    : time === T
      ? "Finished"
      : time
        ? "Paused"
        : "Ready";
  $("status").className = playing ? "live" : "";
  $("play").innerHTML = icon(playing ? "Pause" : "Play", 19);
  $("play").title = playing ? "Pause" : "Play";
  $("play").setAttribute("aria-label", $("play").title);
  function stat(i: Icon, title: string, v: string | number) {
    return (
      "<div><span>" +
      icon(i, 15) +
      title +
      "</span><strong>" +
      v +
      "</strong></div>"
    );
  }
  $("stats").innerHTML =
    stat("Users", "Arrivals", f.arrived) +
    stat("CheckCheck", "Completed", f.done) +
    stat("Clock3", "Avg. wait", fmt(f.mean)) +
    stat("Hourglass", "In queue", f.count);
  $("queues").innerHTML =
    '<div class="row"><h3>Live queues</h3><small>People</small></div>' +
    (f.rows
      .map(
        (r) =>
          `<div class="row bar"><i style="background:${color(r.b.id)}"></i>${nameOf(r.b)}<div><div style="width:${(100 * r.count) / Math.max(10, ...f.rows.map((s) => s.count))}%;background:${color(r.b.id)}"></div></div><b>${r.count}</b></div>`,
      )
      .join("") || "No booths");
  $("access").innerHTML =
    "<h3>Route access</h3>" +
    f.classes
      .map(
        (c, j) =>
          `<div class="row">${icon(j ? "Accessibility" : "Footprints")}${j ? "Wider clearance" : "Standard"}<b class="${c.total === c.reachable ? "good" : "warn"}">${c.reachable}/${c.total}</b></div>`,
      )
      .join("");
  draw();
}
// Only interpolate nearby display positions. Timers and statistics stay on integer ticks.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let prev = 0;
function displayFrame() {
  const f = run.frames[time];
  if (!playing || reduced.matches || speed > 5 || time >= T) return f;
  const frac = Math.min(
    1,
    Math.max(0, ((performance.now() - prev) * speed) / 1000),
  );
  const next = new Map(run.frames[time + 1].people.map((a) => [a.id, a]));
  return {
    ...f,
    people: f.people.map((a) => {
      const b = next.get(a.id);
      if (!b || Math.hypot(b.x - a.x, b.y - a.y) > 1.6) return a;
      return { ...a, x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac };
    }),
  };
}
on("play", () => {
  if (time === T) time = 0;
  playing = !playing;
  prev = performance.now();
  stats();
});
on("reset", () => {
  time = 0;
  pause();
});
$("time").oninput = (e) => {
  time = Number((e.target as HTMLInputElement).value);
  pause();
};
$("speed").onchange = (e) => {
  speed = Number((e.target as HTMLSelectElement).value);
  prev = performance.now();
};
setInterval(() => {
  if (playing) {
    const d = Math.floor(((performance.now() - prev) * speed) / 1000);
    if (d) {
      prev += (d * 1000) / speed;
      time = Math.min(T, time + d);
      if (time === T) playing = false;
      stats();
    } else if (!reduced.matches && speed <= 5) draw();
  }
}, 45);
function modal(title: string, html: string) {
  playing = false;
  dialog.classList.remove("large");
  $("title").textContent = title;
  $("content").innerHTML = html;
  dialog.showModal();
  dialog.scrollTop = 0;
  requestAnimationFrame(stats);
}
on("close", () => dialog.close());
function table(rows: (string | number)[][]) {
  return (
    "<table>" +
    rows
      .map(
        (r) => "<tr>" + r.map((v) => "<td>" + v + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</table>"
  );
}
const guide = `<p><b>New in 2.0</b> · Choose Event settings for demand and service. Optimize layout tests one barrier removal and one extra worker within a credit budget. Compare layouts shows paired outcomes across five seeds.</p><p>Heatmap sums walking or waiting person-seconds through the playhead. Waiting is assigned to the service tile. Hover or select a tile for a count. Use 2D for hidden tiles. This fictional exercise cannot certify access or predict safety.</p><p>Plan a fictional Malaysian community market. Press Play or scrub through five simulated minutes. Try <b>Run demo</b> for a worked comparison.</p>
<h3>Edit the market</h3><p>Choose an object and click a free tile. In 2D, booths serve through the tile immediately below their bottom-left square. Keep it clear. A counter touching a booth edge adds one server to the lowest numbered adjacent booth. Seating, trees and barriers block tiles. Walkways speed movement.</p>
<p>Select a booth to trace a route and switch visitor classes. Select a tile to move or delete an object. For keyboard editing, choose a tool, Tab to the grid, use arrows and Enter. Delete removes an object. Escape cancels inside the grid. Changes replay to the current second.</p>
<h3>Test a change</h3><p>Use Compare layouts to save a baseline before editing. Both runs use the same arrivals. View run data for blocked visits and waits. Export to keep your layout before reloading. Everything stays in memory.</p>
<p>Educational simulation only. No crowd forecasts, emergency guidance or accessibility certification.</p>`;
on("help", () => modal("Using FLOWFORGE", guide));
on("settings", () => {
  const labels = {
    early: "Opening · 0–44 s (%)",
    rush: "Rush · 45–134 s (%)",
    late: "Late · 135–239 s (%)",
    wide: "Wider clearance (%)",
    service: "Minimum service (s)",
  };
  const keys = Object.keys(labels) as (keyof Config)[];
  modal(
    "Event settings",
    `<form id="event"><label>Preset<select id="preset"><option>Custom event</option>${Object.keys(
      presets,
    )
      .map((n) => "<option>" + n + "</option>")
      .join("")}</select></label>
 <label>First seed<input required id="seed" type="number" min="0" max="4294967295" value="${seed}"></label>
 ${keys.map((k) => `<label>${labels[k]}<input required id="${k}" type="number" min="${k === "service" ? 1 : 0}" max="${k === "service" ? 30 : 100}" value="${config[k]}"></label>`).join("")}
 <p>One possible arrival per second for four minutes. Service durations are uniform from the minimum through eight seconds above it. Both layouts replay with the same settings.</p>
 <p>Standard speed 1.03–1.28 m/s, wider 0.62–0.87 m/s. Walkways add 18%. Wider routes require an open neighbour on each axis per tile. This proxy cannot certify access.</p>
 <button class="green" id="saveSeed">Apply scenario</button></form>`,
  );
  const select = $("preset") as HTMLSelectElement;
  select.value = presetName(config);
  select.onchange = () => {
    const p = presets[select.value as keyof typeof presets];
    if (p)
      for (const k of keys) ($(k) as HTMLInputElement).value = String(p[k]);
  };
  for (const k of keys) $(k).oninput = () => (select.selectedIndex = 0);
  $("event").onsubmit = (e) => {
    e.preventDefault();
    const value = (k: string) => Number(($(k) as HTMLInputElement).value);
    config = { ...config };
    for (const k of keys) config[k] = value(k);
    seed = value("seed");
    if (base) base = simulate(base.l, seed, config);
    refresh();
    dialog.close();
    hint("Both plans use " + presetName(config) + " · seed " + seed);
  };
});
on("data", () => {
  const f = run.frames[time];
  modal(
    "Run data · " + clock(time),
    `<p>Seed ${seed} · ${f.arrived} arrivals · ${f.done} completed · ${f.unfinished} unfinished (including blocked visits)</p>
 <h3>Waiting time</h3><p>From joining to starting service, for ${f.waits.length} starts so far. Mean ${fmt(f.mean)}, 90th percentile ${fmt(f.p90)}. Peak simultaneous queue across all booths &nbsp;${f.peak}.</p>` +
      table([
        ["Seconds", "0–14", "15–29", "30–59", "60+"],
        [
          "Visitors",
          ...[0, 15, 30, 60].map(
            (v, j) =>
              f.waits.filter((w) => w >= v && w < [15, 30, 60, Infinity][j])
                .length,
          ),
        ],
      ]) +
      table([
        ["Booth", "Servers", "Busy", "Peak queue"],
        ...f.rows.map((r) => [nameOf(r.b), r.b.servers, r.busy, r.peak]),
      ]) +
      table([
        ["Class", "Reachable pairs", "Blocked visits"],
        ...f.classes.map((c, j) => [
          j ? "Wider" : "Standard",
          c.reachable + "/" + c.total,
          c.blocked,
        ]),
      ]) +
      `<p>Estimated movement lost to shared tiles totals ${f.delay} person-seconds. Access counts entrance–booth pairs. No entrance or booth means no route.</p><p>Unreachable pairs<br>${
        run.routes
          .filter((r) => !r.path.length)
          .map(
            (r) =>
              "Entry " +
              r.e.id +
              " → " +
              nameOf(r.b) +
              " (" +
              (r.wide ? "wider" : "standard") +
              ")",
          )
          .join("<br>") || "None"
      }</p>`,
  );
});
function compare(demo = false) {
  const a = base?.frames[time],
    b = run.frames[time];
  const row = (f: typeof b) => [
    f.arrived,
    f.done,
    f.unfinished,
    fmt(f.mean),
    fmt(f.p90),
    f.peak,
    ...f.classes.map((c) => c.reachable + "/" + c.total),
    ...f.classes.map((c) => c.blocked),
    f.delay,
    f.burden,
  ];
  const titles = [
    "Arrivals",
    "Completed",
    "Unfinished",
    "Mean wait",
    "P90 wait",
    "Peak queue",
    "Standard routes",
    "Wider routes",
    "Standard blocked",
    "Wider blocked",
    "Shared tile loss (s)",
    "Queue time (person-s)",
  ];
  const delta = (d: number) => (d > 0 ? "+" + d : String(d));
  const changes = base
    ? run.routes
        .filter((r) =>
          base!.routes.some(
            (o) =>
              o.e.id === r.e.id &&
              o.b.id === r.b.id &&
              r.wide === o.wide &&
              !!r.path.length !== !!o.path.length,
          ),
        )
        .map(
          (r) =>
            nameOf(r.b) +
            " from entry " +
            r.e.id +
            " (" +
            (r.wide ? "wider" : "standard") +
            ") " +
            (r.path.length ? "opened" : "closed") +
            ".",
        )
    : [];
  const note = a
    ? b.rows
        .map((r) => {
          const old = a.rows.find((s) => s.b.id === r.b.id);
          return old && old.b.servers !== r.b.servers
            ? nameOf(r.b) +
                " servers changed from " +
                old.b.servers +
                " to " +
                r.b.servers +
                ". Its peak queue changed from " +
                old.peak +
                " to " +
                r.peak +
                "."
            : "";
        })
        .join(" ")
    : "";
  let isolated = "";
  if (demo) {
    const changed = improved();
    const noFence = simulate(
      { version: 1, items: changed.items.filter((i) => i.k !== "Counter") },
      seed,
    ).frames[T];
    const extra = simulate(
      { version: 1, items: [...sample().items, changed.items.at(-1)!] },
      seed,
    ).frames[T];
    isolated =
      "<details><summary>What if we change only one thing?</summary>" +
      table([
        ["Change", "Mean wait", "Blocked", "Done"],
        ...[noFence, extra].map((f, j) => [
          j ? "Counter only" : "Barrier only",
          fmt(f.mean),
          f.classes[1].blocked,
          f.done,
        ]),
      ]) +
      "<p>Opening the route admits more visitors to the queue. A lower mean can hide excluded visits.</p></details>";
  }
  modal(
    demo ? "2 / 3 · What changes at closing?" : "Compare layouts",
    (a
      ? `<p>Seed ${seed} · ${clock(time)} · Identical arrival schedule and service draws. ${demo ? "Remove one barrier below Kuih and add a second server beside Fruit." : ""}</p>` +
        table([
          ["Metric", "Baseline", "Current"],
          ...titles.map((v, j) => [v, row(a)[j], row(b)[j]]),
        ]) +
        `<p>${changes.slice(0, 4).join(" ")} ${note} Completed visits changed by ${delta(b.done - a.done)}. ${b.classes[1].blocked !== a.classes[1].blocked ? "Wider-route blocks changed by " + delta(b.classes[1].blocked - a.classes[1].blocked) + ". Blocked visitors never enter queues." : ""} Shared tile loss changed by ${delta(b.delay - a.delay)} person-seconds.</p>
 <p>Only starts count toward wait. Layout changes can change who gets served. Check blocked and unfinished totals alongside the mean. Adding or removing destinations can reassign visits.</p>`
      : "<p>Save the current layout, make an edit, then return here to compare both runs at the same time and seed.</p>") +
      (!demo && a
        ? '<button class="green" id="paired">Five seeds & hotspots</button> '
        : "") +
      (demo
        ? isolated +
          '<button id="judgeSearch" class="green">3 / 3 · Search five seeds</button> <button class="outline" id="try">Load both layouts for replay</button><p>Search starts from the sample. Replay starts with the Fruit edit. Both load the default scenario and replace your current comparison.</p>'
        : '<button id="save" class="green">' +
          (base ? "Replace" : "Save") +
          " baseline</button>" +
          (base ? ' <button id="swap">Swap layouts</button>' : "")),
  );
  if (!demo) {
    if (base) on("paired", showPair);
    on("save", () => {
      base = run;
      stats();
      dialog.close();
      hint("Baseline saved. Edit and compare again.");
    });
    if (base)
      on("swap", () => {
        const old = run;
        commit(base!.l.items);
        base = old;
        stats();
        dialog.close();
      });
  }
}
on("compare", () => compare());
on("demo", () => {
  modal(
    "Can a shorter line be a bad sign?",
    `<p class="kicker">Judge tour · 1 / 3</p><p>At this fictional Malaysian fundraiser, a volunteer can work one extra counter. Kuih has a short line. Can everyone actually reach it?</p><div class="maps"><div>${map(sample(), [69, 71])}</div><div><h3>Two barriers, one narrow gap</h3><p>The tile between the rings has no open neighbour to either side. Our wider-clearance rule rejects it. This is a planning proxy, not a test of wheelchair access.</p></div></div><button id="measure" class="green">Test the two changes →</button>`,
  );
  on("measure", worked);
});
function worked() {
  const saved = { time, seed, base, run };
  time = T;
  seed = 42;
  base = simulate(sample(), 42);
  run = simulate(improved(), 42);
  compare(true);
  ({ time, seed, base, run } = saved);
  stats();
  on("try", () => {
    tool = "Select";
    seed = 42;
    config = defaults;
    budget = 4;
    time = 0;
    base = simulate(sample(), 42);
    commit(improved().items);
    dialog.close();
    setLayer("visits");
    $("play").click();
  });
  on("judgeSearch", () => {
    tool = "Select";
    seed = 42;
    config = defaults;
    budget = 4;
    base = undefined;
    time = T;
    commit(sample().items);
    optimize();
  });
}
function download(file: string, data: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data]));
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
on("export", () => {
  modal(
    "Export",
    `<p>Project JSON restores the layout, baseline, time, budget and settings. Download visit records through ${clock(time)}. CSV includes the baseline when saved.</p><button id="json" class="green">Project JSON</button> <button id="report" class="outline">Five-seed report</button> <button id="csv" class="outline">Run CSV</button>`,
  );
  on("report", () =>
    download(
      "flowforge-report.json",
      JSON.stringify(experiment(project()), null, 2),
    ),
  );
  on("json", () =>
    download("harmoni.json", JSON.stringify(project(), null, 2)),
  );
  on("csv", () =>
    download(
      "visits.csv",
      [
        "layout,seed,at_s,visitor,arrival_s,class,entry_id,booth_id,blocked,join_s,start_s,wait_s,duration_s,end_s",
        ...[run, ...(base ? [base] : [])].flatMap((r, j) =>
          r.agents
            .filter((a) => a.t <= time)
            .map((a) => {
              const at = (v: number) => (v >= 0 && v <= time ? v : "");
              return [
                j ? "baseline" : "current",
                seed,
                time,
                a.id,
                a.t,
                a.wide ? "wide" : "standard",
                a.e?.id,
                a.b?.id,
                !a.path.length,
                at(a.join),
                at(a.start),
                at(a.start) !== "" ? a.start - a.join : "",
                a.duration,
                at(a.end),
              ].join(",");
            }),
        ),
      ].join("\r\n"),
    ),
  );
});
on("file", () => {
  modal(
    "Pasar Harmoni",
    '<p>Fictional community market · Local session only</p><button id="import">Import JSON</button><button id="restore">Restore sample</button><button id="clear">Clear grid</button><p id="error" role="alert"></p>',
  );
  on("import", () => $("upload").click());
  on("restore", () => {
    commit(sample().items);
    dialog.close();
  });
  on("clear", () => {
    commit([]);
    dialog.close();
  });
});
const upload = $("upload") as HTMLInputElement;
upload.onchange = async () => {
  try {
    const file = upload.files![0];
    if (file.size > 50000) throw Error();
    const p = parseProject(await file.text());
    config = p.config;
    seed = p.seed;
    budget = p.budget;
    time = p.time;
    base = p.baseline ? simulate(p.baseline, seed, config) : undefined;
    tool = "Select";
    commit(p.layout.items);
    hint("Project loaded · seed " + seed);
    dialog.close();
  } catch {
    if ($("error"))
      $("error").textContent =
        "Cannot open this file. Choose a valid v2 project or v1 layout under 50 KB.";
  }
  upload.value = "";
};
on("optimize", optimize);
$("file").insertAdjacentHTML(
  "afterend",
  '<button id="campusReturn" aria-label="Festival workspace">↗ Festival</button>',
);
on("campusReturn", () => (location.hash = "festival"));
try {
  const raw = sessionStorage.getItem("flowforge.legacy");
  if (raw) {
    const p = parseProject(raw);
    sessionStorage.removeItem("flowforge.legacy");
    config = p.config;
    seed = p.seed;
    budget = p.budget;
    time = p.time;
    layout = p.layout;
    base = p.baseline ? simulate(p.baseline, seed, config) : undefined;
  }
} catch {}
refresh();
if (!view.available) hint("WebGL unavailable. Editing in 2D.");
function project(): Project {
  return {
    version: 2,
    model: "2.0.0",
    config,
    layout,
    seed,
    time,
    budget,
    baseline: base?.l ?? null,
  };
}
function showPair() {
  if (!base) return;
  const result = experiment(project()),
    left = metrics(result.baselineRuns!),
    right = metrics(result.currentRuns);
  modal(
    "Five-seed comparison",
    `<p class="kicker">At closing · ${seeds(seed).join(" / ")}</p>
 <p>Mean and observed range across five runs. Short waits can hide unserved visitors. Queue time counts each second in line, including unfinished waits.</p>` +
      table([
        ["At 05:00", "Baseline", "Current"],
        ...["Unfinished", "Blocked", "Queue person-s", "Mean wait (s)"].map(
          (name, j) => [name, left[j], right[j]],
        ),
      ]) +
      `<p>Wait is the mean of available run means. Only service starts count. These ranges describe five trials and have no statistical coverage guarantee.</p>
 <h3>Hotspots · seed ${seed} at ${clock(time)}</h3>
 <div class="row"><button id="showWalk">Walking</button><button id="showQueue">Waiting</button></div><div id="heatPair" class="maps"></div>
 <p id="thresholds"></p><div id="hotdata"></div>
 <button id="reportPair" class="green">Download five-seed report</button> <button id="back">Back</button>`,
  );
  dialog.classList.add("large");
  function show(k: "visits" | "queue") {
    $("showWalk").classList.toggle("active", k === "visits");
    $("showQueue").classList.toggle("active", k === "queue");
    $("thresholds").textContent =
      "Person-seconds per tile. Yellow, gold, orange, red and plum begin at " +
      levels(k === "queue").join(", ") +
      ". Columns and rows start at 1.";
    const before = base!.frames[time],
      after = run.frames[time];
    const top = before[k]
      .map((v, i) => ({ i, v, w: after[k][i] }))
      .filter((o) => o.v || o.w)
      .sort((a, b) => Math.abs(b.w - b.v) - Math.abs(a.w - a.v) || b.w - a.w)
      .slice(0, 5);
    const label = (p: number) =>
      [...before.rows, ...after.rows].find((r) => r.b.p + 2 * W === p)?.b;
    $("hotdata").innerHTML = top.length
      ? table([
          ["Largest changes", "Before", "After", "Δ s"],
          ...top.map(({ i, v, w }) => [
            (k === "queue" && label(i) ? nameOf(label(i)!) : "") +
              " " +
              tile(i),
            v,
            w,
            w - v,
          ]),
        ])
      : "No elapsed activity";
    $("heatPair").innerHTML = [base!, run]
      .map(
        (r, j) =>
          `<div><b>${j ? "Current" : "Baseline"}</b>${map(r.l, [], r.frames[time][k], k === "queue")}<small>${hot(r.frames[time][k])}</small></div>`,
      )
      .join("");
  }
  show("queue");
  on("showWalk", () => show("visits"));
  on("showQueue", () => show("queue"));
  on("back", () => compare());
  on("reportPair", () =>
    download("flowforge-report.json", JSON.stringify(result, null, 2)),
  );
}
function optimize() {
  modal(
    "Optimize layout",
    `<div class="row settings"><label>Budget <select id="budget">${[0, 1, 2, 3, 4].map((i) => '<option value="' + i + '" ' + (i === budget ? "selected" : "") + ">" + i + " credits</option>").join("")}</select></label><label>Then minimize<select id="objective"><option value="left">Unfinished</option><option value="queue">Queue time</option></select></label></div><small>Seeds ${seeds(seed).join(", ")}</small>
 <p>Preserve access first. Remove one barrier for 1 credit or staff one new counter for 3, or combine both. Credits represent effort, not money. Every previously reachable route must stay open.</p>
 <details><summary>How the search works</summary><p>Includes no change. Tests the first 12 barriers by ID and first free, unshared, route-preserving counter tile per booth in row order, excluding the removed tile. Up to eight booths and four entrances. Lower is better. Rank by missing routes across both classes, then the selected objective, then the other objective, then cost. Ties keep generation order. A diamond marks plans where improving one measure requires giving up another among these options. No global optimum is implied.</p></details>
 <div id="results" aria-live="polite"></div>`,
  );
  dialog.classList.add("large");
  const menu = $("budget") as HTMLSelectElement;
  let token = 0;
  async function solve() {
    const current = ++token;
    budget = Number(menu.value);
    const box = $("results");
    try {
      const options = candidates(layout, budget);
      const rows: Result[] = [];
      for (const o of options) {
        if (!box.isConnected || !dialog.open || current !== token) return;
        if (rows.length % 3 === 0) {
          box.innerHTML = `<p>Testing ${rows.length} of ${options.length} plans…</p><progress value="${rows.length}" max="${options.length}"></progress>`;
          await new Promise((resolve) => setTimeout(resolve, 0));
          if (!box.isConnected || !dialog.open || current !== token) return;
        }
        rows.push(evaluate(o, seed, config));
      }
      const queueFirst =
        ($("objective") as HTMLSelectElement).value === "queue";
      const sorted = rank(rows, queueFirst);
      const start = rows[0];
      box.innerHTML = `<div class="row"><h3>${rows.length} plans · ${rows.length * 5} runs</h3><button id="searchFile">${icon("Download")} Results</button></div>
 <div id="choice"></div><div class="rankhead"><b>Ranked plans</b><b>Cost</b><b>Miss</b><b>Left</b><b>Queue s</b></div>
 <div id="ranks">${sorted.map((r, j) => `<button class="rank" id="rank${j}"><span>${frontier(rows, r) ? "◆ " : ""}${r.title}</span><span>${r.cost}</span><span>${r.missing}</span><span>${num(r.unfinished)}</span><span>${num(r.burden)}</span></button>`).join("")}</div>
 <p>◆ Pareto frontier · Miss = unreachable entrance–booth pairs across both classes. Left = mean unfinished visits. Queue s = mean person-seconds waiting, including those still in line. All measured at 05:00.</p>`;
      const select = (j: number) => {
        const r = sorted[j];
        sorted.forEach((_, i) =>
          $("rank" + i).setAttribute("aria-pressed", String(i === j)),
        );
        $("choice").innerHTML =
          `<div class="kicker">${j === 0 ? "Top ranked" : "Plan " + (j + 1)} · ${frontier(rows, r) ? "Pareto frontier" : "Dominated"}</div>` +
          recommendation(start, r) +
          `<div class="row"><button id="applyPlan" class="green" ${!r.cost ? "disabled" : ""}>Apply & compare</button><details><summary>By seed</summary>${table([["Seed", "Left before", "After", "Queue s before", "After"], ...r.samples.map((s, k) => [s.seed, start.samples[k].unfinished, s.unfinished, start.samples[k].queueSeconds, s.queueSeconds])])}</details></div>`;
        on("applyPlan", () => {
          base = run;
          tool = "Select";
          time = T;
          commit(r.layout.items);
          setLayer("queue");
          showPair();
        });
      };
      sorted.forEach((_, j) => on("rank" + j, () => select(j)));
      select(0);
      on("searchFile", () =>
        download(
          "flowforge-search.json",
          JSON.stringify(
            {
              project: project(),
              atSecond: 300,
              order: queueFirst
                ? ["missing", "burden", "unfinished", "cost"]
                : ["missing", "unfinished", "burden", "cost"],
              seeds: seeds(seed),
              results: sorted.map((r) => ({ ...r, pareto: frontier(rows, r) })),
            },
            null,
            2,
          ),
        ),
      );
    } catch (e) {
      box.textContent = (e as Error).message;
    }
  }
  menu.onchange = solve;
  $("objective").onchange = solve;
  solve();
}
