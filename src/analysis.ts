import { W, H, cells, x, y, type Layout, type Run } from "./model";
import { batch, mean, tile, type Result, type Sample } from "./search";
import type { Project } from "./scenario";

export const num = (n: number) => Number(n.toFixed(1)).toString();
export function range(values: number[]) {
  return (
    num(mean(values)) +
    " (" +
    num(Math.min(...values)) +
    "–" +
    num(Math.max(...values)) +
    ")"
  );
}
export function metrics(rows: Sample[]) {
  const waits = rows.flatMap((r) => (r.mean == null ? [] : [r.mean]));
  return [
    range(rows.map((r) => r.unfinished)),
    range(rows.map((r) => r.blocked)),
    range(rows.map((r) => r.queueSeconds)),
    waits.length ? range(waits) + " · n=" + waits.length : "—",
  ];
}
export function experiment(p: Project) {
  return {
    ...p,
    atSecond: 300,
    units:
      "seconds, people, person-seconds. Queue area includes unfinished waits.",
    currentRuns: batch(p.layout, p.seed, p.config),
    baselineRuns: p.baseline ? batch(p.baseline, p.seed, p.config) : null,
  };
}
export function chart(run: Run, baseline: Run | undefined, time: number) {
  const max = Math.max(
    1,
    run.frames.at(-1)!.peak,
    baseline?.frames.at(-1)?.peak || 0,
  );
  const line = (r: Run) =>
    r.frames.map((f) => f.t + "," + (43 - (39 * f.count) / max)).join(" ");
  return `<svg viewBox="0 0 300 48" preserveAspectRatio="none" role="img" aria-label="Waiting people over five minutes. Scale zero to ${max}.">
 <path d="M0 43H300 M0 23H300 M0 4H300" stroke="#d5dcd3" stroke-dasharray="3 3"/>
 <polygon points="0,43 ${line(run)} 300,43" fill="#d6ebe2"/>
 ${baseline ? '<polyline points="' + line(baseline) + '" stroke-dasharray="4 3" fill="none" stroke="#d36030" stroke-width="2"/>' : ""}
 <polyline points="${line(run)}" fill="none" stroke="#147565" stroke-width="2"/>
 <path d="M${time} 0v46" stroke="#1c3230" stroke-width="1.6"/>
 </svg>`;
}
export function map(
  l: Layout,
  changes: number[] = [],
  values: number[] = [],
  waiting = false,
) {
  const marks = Array.from({ length: W * H }, (_, p) => {
    const i = l.items.find((i) => cells(i).includes(p));
    const fill = values[p]
      ? heatColor(values[p], waiting)
      : i
        ? {
            Tree: "#88aa79",
            Booth: "#245951",
            Path: "#edd5a4",
            Entry: "#419886",
            Bench: "#bc805d",
            Fence: "#ad6740",
            Counter: "#fa8043",
          }[i.k]
        : "#f2eee3";
    return `<rect x="${x(p) * 10}" y="${y(p) * 10}" width="9.6" height="9.6" rx="1" fill="${fill}"><title>${tile(p)} · ${i?.k || "Open"} ${values[p] || ""}</title></rect>`;
  }).join("");
  return `<svg class="mini" viewBox="-3 -3 176 136" role="img" aria-label="Market plan. Marked changes ${changes.map(tile).join(" ")}">${marks}${changes.map((p) => `<circle cx="${x(p) * 10 + 5}" cy="${y(p) * 10 + 5}" r="6.4" stroke="#b32b21" stroke-width="2" fill="none"/>`).join("")}</svg>`;
}
export const levels = (waiting: boolean) =>
  waiting ? [1, 100, 300, 600, 1200] : [1, 5, 20, 60, 120];
export function heatColor(v: number, waiting = false) {
  const [, b, c, d, e] = levels(waiting);
  return v < b
    ? "#fee090"
    : v < c
      ? "#f7ae4a"
      : v < d
        ? "#ef6234"
        : v < e
          ? "#c62342"
          : "#761f50";
}
export function hot(values: number[]) {
  const max = Math.max(...values);
  return max ? tile(values.indexOf(max)) + " · " + max + " s" : "No activity";
}
export function recommendation(first: Result, pick: Result) {
  const diff = (n: number) => (n > 0 ? "+" + num(n) : num(n));
  const paired = pick.samples.map(
    (r, i) => r.unfinished - first.samples[i].unfinished,
  );
  const changes = first.layout.items
    .filter((i) => !pick.layout.items.some((j) => j.id === i.id))
    .concat(
      pick.layout.items.filter(
        (i) => !first.layout.items.some((j) => j.id === i.id),
      ),
    )
    .map((i) => i.p);
  return `<div class="preview">${map(pick.layout, changes)}<div><h3>${pick.title}</h3><p>${pick.cost} credits · ${pick.missing} missing routes</p><p>Against the current plan, ${diff(pick.unfinished - first.unfinished)} unfinished visits and ${diff(pick.burden - first.burden)} queue person-seconds on average.</p><p>Fewer unfinished in ${paired.filter((v) => v < 0).length}/5 runs, more in ${paired.filter((v) => v > 0).length}/5. Paired changes range from ${diff(Math.min(...paired))} to ${diff(Math.max(...paired))}.</p></div></div>`;
}
