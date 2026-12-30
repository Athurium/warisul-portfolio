// Measures the page's own CPU work per frame on the graphics card path (stubbed WebGL).
import { loadEngine } from "./load.js";

const { ENG, WORLD } = loadEngine([
  "engine",
  "many",
  "isles",
  "span",
  "world",
  "gl",
]);

const ext = {
  drawArraysInstancedANGLE() {},
  vertexAttribDivisorANGLE() {},
};

const stubGl = new Proxy(
  {},
  {
    get(_target, key) {
      if (key === "getExtension") return () => ext;
      if (key === "getShaderPrecisionFormat") return () => ({ precision: 23 });
      if (/^get.*Parameter$/.test(key)) return () => true;
      if (key === "getAttribLocation") return () => 1;
      if (key === "checkFramebufferStatus") return () => 7;
      if (key === "FRAMEBUFFER_COMPLETE") return 7;
      if (key === key.toUpperCase()) return 1;
      return () => ({});
    },
  },
);

const renderer = ENG.gl(null, stubGl);
renderer.cityBuf(ENG.lots);
const g = renderer.make(+process.argv[3] || 960, +process.argv[4] || 540);
const world = WORLD(g, 5600);
const state = {
  pos: 0,
  t: 0,
  look: -1,
  win: null,
  lift: [0, 0, 0, 0, 0],
  hotA: 0,
  hotB: 0,
  hv: [0, 0, 0],
  slab: [
    [60, 60, 40, 12],
    [130, 60, 80, 12],
    [60, 80, 30, 12],
    [90, 110, 60, 12],
    [60, 130, 60, 12],
  ],
};

if (process.argv[2] !== "cold") {
  for (let p = 0.5; p < 10.9; p += 0.09) world.dry(state, p, 0);
  for (let m = 0.05; m < 1; m += 0.12) world.dry(state, 1.999999, m);
}

const timings = [];
const step = (pos, many) => {
  state.pos = pos;
  state.many = many;
  state.t += 16.7;
  const start = performance.now();
  world.draw(state);
  timings.push([performance.now() - start, pos, many]);
};

for (let p = 0; p < 2; p += 0.004) step(p, 0);
for (let m = 0.001; m < 1; m += 0.004) step(1.999999, m);
for (let p = 2; p < 10.99; p += 0.004) step(p, 0);

const sorted = timings.map((x) => x[0]).sort((a, b) => a - b);
const top = timings
  .slice()
  .sort((a, b) => b[0] - a[0])
  .slice(0, 5)
  .map((x) => x[1].toFixed(2) + (x[2] ? `m${x[2].toFixed(2)}` : ""))
  .join(" ");

console.log(
  process.argv[2] || "warm",
  "middle",
  sorted[sorted.length >> 1].toFixed(1),
  "95%",
  sorted[(sorted.length * 0.95) | 0].toFixed(1),
  "worst",
  sorted.at(-1).toFixed(1),
  "over 5 ms:",
  sorted.filter((v) => v > 5).length,
  top,
);
