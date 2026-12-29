import { heatColor as tint } from "../analysis";
import * as M from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  W,
  H,
  nameOf,
  cells,
  x,
  y,
  pos,
  shapes,
  serves,
  colors,
  zone,
  type Layout,
} from "./world";
import type { Frame } from "./engine";
export const hues = ["#ef8158", "#279783", "#f6b035", "#4698b8", "#e36448"];
export const color = (id: number) => hues[(id - 1) % 5];
const cream = "#fff2d4",
  wood = "#a8683a",
  dark = "#544232",
  leaf = "#709849";
const vec = M.Vector3;
export function viewport(el: HTMLElement) {
  const canvas = document.createElement("canvas"),
    flat = document.createElement("canvas");
  el.prepend(canvas, flat);
  const ctx = flat.getContext("2d")!;
  let gl: M.WebGLRenderer | undefined;
  try {
    gl = new M.WebGLRenderer({ canvas, antialias: true, alpha: true });
    gl.shadowMap.enabled = true;
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.type = M.PCFSoftShadowMap;
    gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  } catch {}
  const scene = new M.Scene(),
    cam = new M.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const sun = new M.DirectionalLight(0xfff3df, 2.05);
  sun.position.set(-16, 31, 13);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -24,
    right: 24,
    top: 24,
    bottom: -24,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.018;
  scene.add(sun, new M.HemisphereLight(0xf3f9ff, 0xffdead, 1.62));
  let trace: number[] = [],
    heat: number[] | Uint32Array = [],
    waiting = false;
  const overlay = new M.InstancedMesh(
    new M.BoxGeometry(0.97, 0.033, 0.97),
    new M.MeshBasicMaterial(),
    W * H,
  );
  overlay.frustumCulled = false;
  scene.add(overlay);
  const markers = new M.InstancedMesh(
    new M.CircleGeometry(0.13, 16).rotateX(-Math.PI / 2),
    new M.MeshBasicMaterial({ color: "#067762" }),
    W * H,
  );
  markers.frustumCulled = false;
  scene.add(markers);
  let panX = 0,
    panY = 0,
    angle = 0.35,
    zoom = 1,
    plan = !gl,
    width = 0,
    height = 0,
    scale = 1,
    layout: Layout,
    frame: Frame,
    selected = -1,
    hover = -1;
  const parts: M.BufferGeometry[] = [];
  const mat = new M.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 1,
  });
  function part(
    g: M.BufferGeometry,
    a: number,
    h: number,
    b: number,
    c: string,
    r = 0,
  ) {
    g.rotateY(r);
    g.translate(a, h, b);
    const geom = g.index ? g.toNonIndexed() : g;
    geom.deleteAttribute("uv");
    const col = new M.Color(c),
      n = geom.attributes.position.count;
    geom.setAttribute(
      "color",
      new M.Float32BufferAttribute(
        Array.from({ length: n }, () => col.toArray()).flat(),
        3,
      ),
    );
    parts.push(geom);
  }
  function box(
    a: number,
    h: number,
    b: number,
    w: number,
    d: number,
    l: number,
    c: string,
    r = 0,
  ) {
    part(new M.BoxGeometry(w, d, l), a, h, b, c, r);
  }
  function ball(
    a: number,
    h: number,
    b: number,
    size: number,
    c: string,
    v = 1,
  ) {
    part(new M.DodecahedronGeometry(size).scale(1, v, 1), a, h, b, c, a + b);
  }
  function rod(
    a: number,
    h: number,
    b: number,
    w: number,
    d: number,
    c: string,
  ) {
    part(new M.CylinderGeometry(w, w, d, 10), a, h, b, c);
  }
  function merged() {
    const mesh = new M.Mesh(mergeGeometries(parts), mat);
    parts.length = 0;
    mesh.receiveShadow = mesh.castShadow = true;
    scene.add(mesh);
    return mesh;
  }
  let ground: M.Mesh | undefined;
  const hits: number[] = [];
  const badges = document.createElement("div");
  el.append(badges);
  function build(l: Layout) {
    hits.length = 0;
    badges.innerHTML = l.items
      .filter((i) => serves(i.k))
      .map(
        (i) =>
          `<span class="badge" data-cell="${i.p}" id="badge${i.id}"><i style="background:${i.k === "Booth" ? color(i.id) : colors[i.k]}"></i>${nameOf(i)}<b></b></span>`,
      )
      .join("");
    let end = 0;
    function record(p: number, first: number) {
      for (let j = first; j < parts.length; j++)
        for (let n = 0; n < parts[j].attributes.position.count / 3; n++)
          hits[end++] = p;
    }
    if (ground) {
      scene.remove(ground);
      ground.geometry.dispose();
    }
    box(0, -0.48, 0, 34.06, 0.52, 26.06, "#66815f");
    box(0, -0.22, 0, 34.12, 0.26, 26.12, "#c9ae80");
    box(0, -0.08, 0, 34.02, 0.12, 26.02, "#efe6d2");
    record(-1, 0);
    for (let p = 0; p < W * H; p++) {
      const first = parts.length;
      const i = l.items.find((i) => i.p === p),
        a = x(p) - 16.5,
        b = y(p) - 12.5;
      const grass =
        i?.k === "Tree" || (!i && (Math.abs(a) > 15 || Math.abs(b) > 11.5));
      box(
        a,
        -0.023,
        b,
        0.989,
        0.052,
        0.989,
        grass
          ? "#acc877"
          : i?.k === "Path"
            ? "#f7ce89"
            : [
                ["#eee2c8", "#ebdec2"],
                ["#b7cf86", "#bad28b"],
                ["#e8d3b9", "#eddbc4"],
                ["#ddd9c6", "#e3dfcb"],
              ][zone(p)][(x(p) + y(p)) % 2],
      );
      if (grass && i?.k !== "Tree" && p % 7 === 0)
        for (let n = 0; n < 3; n++)
          ball(
            a + 0.23 * Math.sin(n + p),
            0.15,
            b + 0.25 * Math.cos(n + p),
            0.24,
            ["#97b952", "#81aa54", "#b3ca68"][n],
          );
      if (grass && p % 5 === 0)
        for (let j = 0; j < 4; j++) {
          const u = a + 0.32 * Math.sin(j * 3 + p),
            v = b + 0.32 * Math.cos(j * 4 + p);
          ball(u, 0.34, v, 0.078, j % 2 ? "#ff9954" : "#fff7ca");
        }
      if (!i) {
        record(p, first);
        continue;
      }
      const c = color(i.id);
      switch (i.k) {
        case "Stage": {
          const A = a + 2.5,
            B = b + 1;
          box(A, 0.44, B, 6, 0.88, 3, "#324545");
          box(A, 0.92, B, 6.1, 0.14, 3.1, "#a87044");
          box(A, 2.55, B - 1.28, 5.9, 3.4, 0.18, "#153e43");
          box(A, 2.6, B - 1.13, 4.55, 2.45, 0.12, "#585594");
          // Sunburst backdrop, twin speaker stacks and pennants.
          part(
            new M.CylinderGeometry(0.83, 0.83, 0.09, 24).rotateX(Math.PI / 2),
            A,
            2.55,
            B - 0.97,
            "#ffd360",
          );
          for (let j = -6; j <= 6; j++)
            box(
              A + j * 0.31,
              1.78,
              B - 0.84,
              0.2,
              0.33 + 0.55 * Math.cos(j * 2) ** 2,
              0.09,
              "#f18b50",
            );
          for (const v of [-1, 1]) {
            for (const u of [-1, 1]) {
              rod(A + v * 2.76, 2.67, B + u * 1.33, 0.075, 3.5, dark);
              rod(A + v * 2.76, 4.9, B + u * 1.33, 0.04, 1.8, dark);
              box(
                A + v * 2.76 + 0.37,
                5.46,
                B + u * 1.33,
                0.76,
                0.49,
                0.055,
                u < 0 ? "#ffbf37" : "#ff6547",
              );
            }
            box(A + v * 2.47, 1.94, B + 0.7, 0.78, 2, 0.73, "#263436");
            for (let j = 0; j < 2; j++)
              part(
                new M.CylinderGeometry(0.27, 0.27, 0.09, 12).rotateX(
                  Math.PI / 2,
                ),
                A + v * 2.47,
                1.48 + 0.85 * j,
                B + 1.08,
                "#54676b",
              );
          }
          for (let j = -5; j <= 5; j++) {
            box(
              A + j * 0.61,
              4.38,
              B,
              0.61,
              0.23,
              3.55,
              j % 2 ? "#394c73" : "#526593",
            );
            ball(A + j * 0.55, 4.08, B + 1.51, 0.13, cream);
          }
          box(A, 4.25, B + 1.73, 6.8, 0.18, 0.16, "#ffc459");
          for (let j = -4; j <= 4; j++)
            part(
              new M.ConeGeometry(0.21, 0.41, 4).rotateZ(Math.PI),
              A + j * 0.62,
              3.98,
              B + 1.76,
              j % 2 ? "#ff7844" : cream,
            );
          box(A, 1.38, B + 0.53, 1.64, 0.88, 0.7, "#142d33");
          for (let j = -2; j <= 2; j++)
            box(A + j * 0.28, 1.33, B + 0.91, 0.13, 0.45, 0.08, "#fbc950");
          ball(A, 2.29, B, 0.27, wood);
          rod(A, 1.89, B, 0.24, 0.61, cream);
          break;
        }
        case "Rest": {
          const A = a + 1;
          box(A, 0.23, b + 0.48, 2.9, 0.43, 1.94, wood);
          for (const v of [-1, 1]) {
            box(A + v, 0.61, b + 0.5, 0.49, 0.41, 1.5, cream);
            rod(A + v * 0.92, 1.48, b + 0.43, 0.045, 2.4, dark);
            part(
              new M.ConeGeometry(1.29, 0.78, 8),
              A + v * 0.92,
              2.45,
              b + 0.43,
              v === 1 ? "#71a481" : "#ffae43",
            );
            ball(A + v * 0.92, 2.88, b + 0.43, 0.09, cream);
          }
          break;
        }
        case "Water":
          box(a + 0.5, 0.52, b, 1.96, 1.04, 0.86, "#267694");
          box(a + 0.5, 1.1, b, 2, 0.14, 1, cream);
          for (const v of [0, 1]) {
            rod(a + v, 1.55, b, 0.24, 0.74, "#65bee4");
            rod(a + v, 1.95, b, 0.19, 0.12, cream);
          }
          break;
        case "Help":
          box(a + 0.5, 0.85, b + 0.5, 1.97, 1.7, 1.91, "#fcf3db");
          box(a + 0.5, 1.82, b + 0.5, 2.18, 0.28, 2.1, "#e25232");
          box(a + 0.5, 1, b + 1.47, 1.4, 0.74, 0.05, "#25473d");
          box(a + 0.5, 0.59, b + 1.58, 1.73, 0.12, 0.31, wood);
          box(a + 0.5, 2.42, b + 0.53, 1, 0.98, 0.1, cream);
          box(a + 0.5, 2.42, b + 0.6, 0.23, 0.78, 0.06, "#ef5938");
          box(a + 0.5, 2.42, b + 0.6, 0.78, 0.23, 0.06, "#ef5938");
          break;
        case "Tree":
          if (p % 3 === 0) {
            for (let n = 0; n < 9; n++)
              part(
                new M.ConeGeometry(0.28, 1.32, 5)
                  .rotateZ(1.15)
                  .rotateY(n * 2.4),
                a + 0.44 * Math.cos(n * 2.4),
                2.32 + 0.13 * Math.sin(n),
                b - 0.44 * Math.sin(n * 2.4),
                ["#4f924e", "#327653", "#97b347"][n % 3],
              );
            rod(a, 1.1, b, 0.105, 2.2, wood);
            for (let n = 0; n < 4; n++)
              ball(
                a + 0.17 * Math.cos(n * 2),
                2,
                b + 0.17 * Math.sin(n * 2),
                0.135,
                "#9b642c",
              );
            break;
          }
          rod(a, 0.72, b, 0.12, 1.45, wood);
          for (let n = 0; n < 5; n++)
            ball(
              a + 0.36 * Math.cos(n * 4),
              1.45 + n * 0.17 + Math.sin(p) * 0.26,
              b + 0.32 * Math.sin(n * 4),
              0.62 + 0.09 * Math.cos(p + n),
              ["#508454", leaf, "#80ac56", "#699e4b", "#94bc57"][(n + p) % 5],
              1.13,
            );
          for (let n = -1; n <= 1; n++)
            ball(a + n * 0.3, 0.17, b + 0.2, 0.28, leaf);
          break;
        case "Fence":
          const side = Math.abs(a) > 14;
          for (const v of [-1, 1]) {
            box(
              a + (side ? 0 : v * 0.43),
              0.38,
              b + (side ? v * 0.43 : 0),
              0.11,
              0.76,
              0.11,
              wood,
            );
            box(
              a,
              0.39 + v * 0.17,
              b,
              side ? 0.09 : 1,
              0.13,
              side ? 1 : 0.09,
              "#ce965a",
            );
          }
          break;
        case "Bench":
          for (const v of [-1, 1])
            box(a + v * 0.36, 0.22, b, 0.09, 0.44, 0.55, dark);
          for (let j = -1; j <= 1; j++)
            box(a, 0.46, b + j * 0.2, 0.98, 0.09, 0.18, "#ce874a");
          box(a, 0.7, b - 0.29, 0.96, 0.24, 0.07, wood);
          break;
        case "Entry":
          for (const v of [-1, 1]) {
            box(a + v * 0.91, 0.99, b, 0.13, 2, 0.14, wood);
            box(a + v * 0.91, 2.12, b, 0.14, 0.38, 0.15, wood);
          }
          box(a, 1.93, b, 2.28, 0.42, 0.18, "#137662");
          box(a, 2.2, b, 2.4, 0.09, 0.45, wood);
          for (const v of [-1, 1]) {
            rod(a + v * 0.91, 2.55, b, 0.026, 0.8, dark);
            box(a + v * 0.91 + 0.2, 2.76, b, 0.42, 0.29, 0.04, "#ee6944");
            ball(a + v * 0.91, 1.83, b + 0.22, 0.145, "#ffbb32", 1.4);
          }
          for (let j = -2; j <= 2; j++)
            part(
              new M.ConeGeometry(0.17, 0.3, 4).rotateZ(Math.PI),
              a + j * 0.36,
              1.58,
              b,
              j % 2 ? cream : "#ffad45",
            );
          break;
        case "Booth": {
          const A = a + 0.5,
            B = b + 0.5;
          for (const v of [-1, 1])
            for (const u of [-1, 1])
              box(A + u * 0.92, 0.87, B + v * 0.87, 0.071, 1.74, 0.071, dark);
          // Stall attendant and hanging lamps stay within the booth footprint.
          rod(A, 0.83, B, 0.21, 0.7, cream);
          ball(A, 1.27, B, 0.185, "#b37851");
          ball(A, 1.36, B, 0.19, dark, 0.7);
          for (const z of [-1, 1]) {
            rod(A + z * 0.87, 1.42, B + 0.94, 0.03, 0.4, wood);
            ball(A + z * 0.87, 1.27, B + 0.94, 0.117, "#ffb528", 1.3);
          }
          box(A, 0.73, B - 0.89, 1.88, 1.46, 0.055, c);
          box(A, 0.38, B + 0.65, 1.98, 0.76, 0.55, wood);
          for (let n = 0; n < 10; n++)
            box(
              a - 0.38 + n * 0.196,
              0.36,
              B + 0.94,
              0.178,
              0.68,
              0.05,
              n % 2 ? "#d49252" : "#ce8048",
            );
          box(A, 0.78, B + 0.65, 2.1, 0.11, 0.68, cream);
          for (let j = -1; j <= 1; j++) {
            box(A + j * 0.6, 0.91, B + 0.68, 0.55, 0.15, 0.42, wood);
            for (let m = 0; m < 6; m++)
              ball(
                A + j * 0.6 + ((m % 3) - 1) * 0.15,
                1.03,
                B + 0.58 + Math.floor(m / 3) * 0.18,
                0.105,
                ["#ea5530", "#ffba26", "#83b745"][(j + i.id) % 3],
              );
          }
          for (let j = 0; j < 8; j++) {
            const tint = j % 2 ? cream : c;
            for (const v of [-1, 1]) {
              part(
                new M.BoxGeometry(0.29, 0.085, 1.31).rotateX(v * 0.49),
                A + (j - 3.5) * 0.288,
                2.03,
                B + v * 0.565,
                tint,
              );
              box(
                A + (j - 3.5) * 0.288,
                1.63,
                B + v * 1.126,
                0.289,
                0.22,
                0.072,
                tint,
              );
            }
          }
          box(A, 2.36, B, 2.34, 0.09, 0.1, c);
          for (const sign of [-1, 1]) {
            part(
              new M.CylinderGeometry(0.62, 0.62, 0.045, 3)
                .rotateZ(Math.PI / 2)
                .scale(1, 0.68, 1.99),
              A + sign * 1.08,
              1.93,
              B,
              c,
            );
          }
          for (let j = 0; j < 8; j++)
            part(
              new M.CylinderGeometry(0.14, 0.14, 0.065, 10).rotateX(
                Math.PI / 2,
              ),
              A + (j - 3.5) * 0.288,
              1.54,
              B + 1.127,
              j % 2 ? cream : c,
            );
          break;
        }
      }
      record(p, first);
    }
    ground = merged();
    gl!.shadowMap.needsUpdate = true;
  }
  const persons: M.InstancedMesh[] = [];
  for (const c of [
    "#df563b",
    "#228a7a",
    "#f8ac28",
    "#455574",
    "#f7ebd2",
    "#ab7199",
  ]) {
    for (const u of [-1, 1]) rod(u * 0.059, 0.12, 0, 0.045, 0.24, "#313947");
    rod(0, 0.34, 0, 0.128, 0.28, c);
    ball(0, 0.596, 0, 0.133, c === "#455574" ? "#a46844" : "#d99b6b");
    ball(0, 0.66, -0.018, 0.138, dark, 0.77);
    for (const u of [-1, 1]) rod(u * 0.14, 0.37, 0, 0.04, 0.18, c);
    if (c === "#f8ac28" || c === "#455574") {
      rod(0, 0.72, 0, 0.21, 0.032, cream);
      rod(0, 0.76, 0, 0.145, 0.08, cream);
    } else box(0, 0.36, -0.128, 0.2, 0.23, 0.08, wood);
    const g = mergeGeometries(parts);
    parts.length = 0;
    const m = new M.InstancedMesh(g, mat, 510);
    m.frustumCulled = false;
    m.castShadow = false;
    scene.add(m);
    persons.push(m);
  }
  const focus = [0, 1].map((j) => {
    const o = new M.Mesh(
      new M.BoxGeometry(1, 0.06, 1),
      new M.MeshBasicMaterial({
        color: 0x139877,
        transparent: true,
        opacity: j ? 0.32 : 0.64,
      }),
    );
    scene.add(o);
    return o;
  });
  function draw() {
    if (!layout || !width) return;
    badges.hidden = plan;
    canvas.hidden = plan;
    flat.hidden = !plan;
    scale =
      zoom *
      Math.min(
        (width - 22) / (plan ? W : 41.9),
        (height - 22) / (plan ? H : 31.2),
      );
    if (plan) {
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.translate(
        width / 2 + panX - 17 * scale,
        height / 2 + panY - 13 * scale,
      );
      ctx.scale(scale, scale);
      ctx.textAlign = "center";
      ctx.font = "bold .35px sans-serif";
      for (let p = 0; p < W * H; p++) {
        const i = layout.items.find((i) => cells(i).includes(p));
        ctx.fillStyle =
          p === selected
            ? "#6adebe"
            : p === hover
              ? "#aff1d6"
              : i
                ? colors[i.k]
                : ["#f8edd5", "#d9e9bd", "#f6e0cd", "#e8e5d5"][zone(p)];
        if (heat[p] && p !== selected && p !== hover)
          ctx.fillStyle = tint(heat[p], waiting);
        ctx.fillRect(x(p), y(p), 0.97, 0.97);
        if (i && i.k !== "Path") {
          ctx.fillStyle = "#222";
          ctx.fillText(
            i.k === "Booth" ? String(i.id) : i.k[0],
            x(p) + 0.48,
            y(p) + 0.6,
            0.88,
          );
        }
      }
      for (const p of trace) {
        ctx.fillStyle = "#10785f";
        ctx.fillRect(x(p) + 0.36, y(p) + 0.36, 0.28, 0.28);
      }
      for (const a of frame.people) {
        ctx.fillStyle = a.wide ? "#b754be" : "#253443";
        ctx.beginPath();
        ctx.arc(a.x + 0.5, a.y + 0.5, 0.135, 0, 7);
        ctx.fill();
      }
      ctx.restore();
      return;
    }
    Object.assign(cam, {
      left: (-width / 2 - panX) / scale,
      right: (width / 2 - panX) / scale,
      top: (height / 2 + panY) / scale,
      bottom: (-height / 2 + panY) / scale,
    });
    cam.position.set(44 * Math.sin(angle), 42, 44 * Math.cos(angle));
    cam.lookAt(0, 0.42, 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    for (const { b, count } of frame.rows) {
      const pt = new vec(
        x(b.p) - 17 + shapes[b.k][0] / 2,
        b.k === "Stage" ? 6.1 : 3.35,
        y(b.p) - 13 + shapes[b.k][1] / 2,
      ).project(cam);
      const badge = document.getElementById("badge" + b.id)!;
      badge.hidden =
        (width < 680 && zoom < 1.6 && b.k !== "Stage") ||
        (zoom < 1.5 && b.k === "Booth" && b.id % 2 === 1);
      badge.style.left = ((1 + pt.x) * width) / 2 + "px";
      badge.style.top = ((1 - pt.y) * height) / 2 + "px";
      badge.querySelector("b")!.textContent = String(count);
    }
    overlay.count = 0;
    heat.forEach((v, p) => {
      if (v) {
        overlay.setMatrixAt(
          overlay.count,
          new M.Matrix4().makeTranslation(x(p) - 16.5, 0.023, y(p) - 12.5),
        );
        overlay.setColorAt(overlay.count++, new M.Color(tint(v, waiting)));
      }
    });
    overlay.instanceMatrix.needsUpdate = true;
    if (overlay.instanceColor) overlay.instanceColor.needsUpdate = true;
    markers.count = trace.length;
    trace.forEach((p, j) =>
      markers.setMatrixAt(
        j,
        new M.Matrix4().makeTranslation(x(p) - 16.5, 0.055, y(p) - 12.5),
      ),
    );
    markers.instanceMatrix.needsUpdate = true;
    persons.forEach((m) => (m.count = 0));
    frame.people.forEach((a) => {
      const m = persons[a.out ? 3 : a.wide ? 5 : [0, 1, 2, 4][a.id % 4]];
      m.setMatrixAt(
        m.count++,
        new M.Matrix4().makeTranslation(
          a.x - 16.5 + 0.32 * Math.sin(a.id * 7),
          0.01,
          a.y - 12.5 + 0.32 * Math.cos(a.id * 7),
        ),
      );
    });
    persons.forEach((m) => (m.instanceMatrix.needsUpdate = true));
    [selected, hover].forEach((p, j) => {
      const o = focus[j];
      o.visible = p >= 0;
      o.position.set(x(p) - 16.5, 0.03, y(p) - 12.5);
    });
    gl!.render(scene, cam);
  }
  return {
    available: !!gl,
    plan: () => plan,
    draw,
    update(
      l: Layout,
      f: Frame,
      s: number,
      h: number,
      path: number[],
      values: number[] | Uint32Array,
      queueLayer: boolean,
    ) {
      waiting = queueLayer;
      heat = values;
      trace = path;
      if (l !== layout && gl) build(l);
      layout = l;
      frame = f;
      selected = s;
      hover = h;
      draw();
    },
    change(z = 1, r = 0, toggle = false) {
      if (toggle && gl) {
        plan = !plan;
        zoom = 1;
        panX = panY = 0;
      }
      if (!z || r) panX = panY = 0;
      const old = zoom;
      zoom = z ? Math.min(4.5, Math.max(0.65, zoom * z)) : 1;
      panX *= zoom / old;
      panY *= zoom / old;
      angle = z ? angle + r : 0.35;
      draw();
    },
    pan(dx: number, dy: number) {
      panX = Math.max(-scale * 23, Math.min(scale * 23, panX + dx));
      panY = Math.max(-scale * 18, Math.min(scale * 18, panY + dy));
      draw();
    },
    focus(p: number) {
      panX = panY = 0;
      zoom = width < 640 ? 3 : 2;
      draw();
      if (plan) {
        panX = (16.5 - x(p)) * scale;
        panY = (12.5 - y(p)) * scale;
      } else {
        const v = new vec(x(p) - 16.5, 0, y(p) - 12.5).project(cam);
        panX = (-v.x * width) / 2;
        panY = (v.y * height) / 2;
      }
      draw();
    },
    resize() {
      width = el.clientWidth;
      height = el.clientHeight;
      flat.width = width;
      flat.height = height;
      gl?.setSize(width, height);
      draw();
    },
    labels(show: boolean) {
      badges.style.visibility = show ? "visible" : "hidden";
    },
    pick(e: MouseEvent) {
      const badge = (e.target as HTMLElement).closest<HTMLElement>(".badge");
      if (badge) return Number(badge.dataset.cell);
      const rect = el.getBoundingClientRect(),
        u = e.clientX - rect.left,
        v = e.clientY - rect.top;
      let a = (u - width / 2 - panX) / scale,
        b = (v - height / 2 - panY) / scale;
      if (!plan) {
        const ray = new M.Raycaster();
        ray.setFromCamera(
          new M.Vector2((2 * u) / width - 1, 1 - (2 * v) / height),
          cam,
        );
        const hit = ray.intersectObject(ground!, false)[0];
        if (hit?.faceIndex != null && hits[hit.faceIndex] >= 0)
          return hits[hit.faceIndex];
        const pt = ray.ray.intersectPlane(
          new M.Plane(new vec(0, 1, 0), 0),
          new vec(),
        )!;
        a = pt.x;
        b = pt.z;
      }
      return Math.abs(a) < 17 && Math.abs(b) < 13
        ? pos(Math.floor(a + 17), Math.floor(b + 13))
        : -1;
    },
  };
}
