import { read, type Project } from "./world";
import { parseProject } from "../scenario";
export function decode(raw: string) {
  if (raw.length > 4000000) throw Error("Project exceeds 4 MB.");
  const v = JSON.parse(raw);
  if (v?.version === 1 || v?.version === 2)
    return { legacy: parseProject(raw) };
  return { project: read(v?.project ?? v) };
}
export const key = "flowforge.festival.3";
export function vault(storage: Storage) {
  const list = () =>
    Object.keys(storage)
      .filter((k) => k.startsWith(key + ".save."))
      .sort();
  return {
    list,
    load: (k = key) => read(JSON.parse(storage.getItem(k) || "null")),
    store: (p: Project, named = false) =>
      storage.setItem(
        named ? key + ".save." + p.name : key,
        JSON.stringify(read(p)),
      ),
  };
}
