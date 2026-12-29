import { build } from "esbuild";
import fs from "node:fs";
const read = (p) => fs.readFileSync(p, "utf8");
const worker = await build({
  entryPoints: ["src/festival/worker.ts"],
  bundle: true,
  minify: true,
  write: false,
});
const result = await build({
  entryPoints: ["src/entry.ts"],
  define: { WORKER_SOURCE: JSON.stringify(worker.outputFiles[0].text) },
  bundle: true,
  minify: true,
  write: false,
  legalComments: "inline",
});
const font = (family, p) =>
  "@font-face{font-family:" +
  family +
  ";src:url(data:font/woff2;base64," +
  fs.readFileSync("node_modules/" + p + ".woff2").toString("base64") +
  ') format("woff2");font-weight:100 900}';
const localFont = (family, p, weight) =>
  '@font-face{font-family:"' + family + '";src:url(data:font/ttf;base64,' +
  fs.readFileSync("assets/fonts/" + p).toString("base64") +
  ') format("truetype");font-weight:' + weight + ';font-display:swap}';
fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync(
  "dist/index.html",
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>FLOWFORGE 4 · Synthetic event lab</title><style>' +
    font(
      "Manrope",
      "@fontsource-variable/manrope/files/manrope-latin-wght-normal",
    ) +
    font(
      "Plex",
      "@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal",
    ) +
    font(
      "Fraunces",
      "@fontsource-variable/fraunces/files/fraunces-latin-wght-normal",
    ) +
    localFont("Bricolage Grotesque", "BricolageGrotesque.ttf", "200 800") +
    localFont("Instrument Serif", "InstrumentSerif-Regular.ttf", "400") +
    read("src/style.css") +
    read("src/festival/workspace.css") +
    read("src/festival/v4.css") +
    "</style><body><main>Building market…</main><script>" +
    result.outputFiles[0].text.replaceAll("</script", "<\\/script") +
    "</script></body></html>",
);
fs.writeFileSync(
  "dist/NOTICES.txt",
  [
    "@fontsource-variable/fraunces",
    "three",
    "lucide",
    "@fontsource-variable/manrope",
    "@fontsource/ibm-plex-mono",
  ]
    .map((p) => p + "\n" + read("node_modules/" + p + "/LICENSE"))
    .join("\n\n") + "\n\nBricolage Grotesque — SIL OFL\n" + read("assets/fonts/BricolageGrotesque-OFL.txt") + "\n\nInstrument Serif — SIL OFL\n" + read("assets/fonts/InstrumentSerif-OFL.txt"),
);
fs.copyFileSync("launch.py", "dist/launch.py");
