import { simulate, network } from "./engine";
import { options, evaluate, rank, frontier, type Result } from "./search";
import { read } from "./world";
self.onmessage = (e) => {
  try {
    const project = read(e.data);
    const plans = options(
      project,
      simulate(network(project.layout), project.config, project.seed),
    );
    const rows: Result[] = [];
    for (const o of plans) {
      rows.push(evaluate(project, o));
      self.postMessage({ count: rows.length, total: plans.length });
    }
    self.postMessage({
      results: rank(rows, project.priority).map((r) => ({
        ...r,
        frontier: frontier(rows, r),
      })),
    });
  } catch (e) {
    self.postMessage({ error: (e as Error).message });
  }
};
