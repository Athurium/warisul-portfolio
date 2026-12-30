// Walks the whole page without a browser to flag slow frames, sheet jumps, and label jumps.
import { loadEngine } from "./load.js";

const { ENG, WORLD } = loadEngine(["engine", "many", "isles", "span", "world"]);

const groupRuns = (entries, posIndex) => {
  const out = [];
  for (const entry of entries) {
    const last = out.at(-1);
    if (last && +entry[posIndex] - last.b < 0.01) {
      last.b = +entry[posIndex];
      last.n++;
    } else {
      out.push({
        a: +entry[posIndex],
        b: +entry[posIndex],
        n: 1,
        e: entry.join(" "),
      });
    }
  }
  return out.map((o) => `${o.a}-${o.b} x${o.n} (${o.e})`).join("\n  ");
};

for (const [w, h, label] of [
  [640, 400, "desktop"],
  [195, 422, "phone"],
]) {
  const g = ENG.make(w, h);
  const world = WORLD(g, 800);
  const state = {
    pos: 0,
    t: 0,
    small: w < h,
    look: -1,
    win: null,
    lift: [0, 0, 0, 0, 0],
    slab: [
      [60, 60, 40, 12],
      [130, 60, 80, 12],
      [60, 80, 30, 12],
      [90, 110, 60, 12],
      [60, 130, 60, 12],
    ],
  };

  const timings = [];
  const sheetJumps = [];
  const wordJumps = [];
  let prevPts = null;
  const prevTags = {};

  for (let p = 0; p < 10.99; p += 0.0016) {
    state.pos = p;
    state.t += 16.7;
    const start = performance.now();
    world.draw(state);
    timings.push([performance.now() - start, p]);

    let maxDelta = 0;
    let jumpCount = 0;
    const verts = world.B.V;
    const nowPts = new Float32Array((verts.length / 3) * 2);
    for (let i = 0; i < verts.length / 3; i++) {
      const q = g.at(verts[i * 3], verts[i * 3 + 1], verts[i * 3 + 2]);
      nowPts[i * 2] = q ? q[0] : Number.NaN;
      nowPts[i * 2 + 1] = q ? q[1] : Number.NaN;
      if (prevPts && q) {
        const x = q[0];
        const y = q[1];
        const ox = prevPts[i * 2];
        const oy = prevPts[i * 2 + 1];
        if (x > 0 && x < w && y > 0 && y < h && ox > -50) {
          const dist = Math.hypot(x - ox, y - oy);
          if (dist > h * 0.06) jumpCount++;
          if (dist > maxDelta) maxDelta = dist;
        }
      }
    }
    if (jumpCount > 150) {
      sheetJumps.push([p.toFixed(3), jumpCount, maxDelta | 0, world.scene]);
    }
    prevPts = nowPts;

    for (const k in world.tags) {
      const q = world.tags[k];
      if (q && prevTags[k]) {
        const dist = Math.hypot(q[0] - prevTags[k][0], q[1] - prevTags[k][1]);
        if (dist > h * 0.03) wordJumps.push([k, p.toFixed(3), dist | 0]);
      }
      prevTags[k] = q;
    }
  }

  const sorted = timings.map((x) => x[0]).sort((a, b) => a - b);
  console.log(
    label,
    "ms: middle",
    sorted[sorted.length >> 1].toFixed(1),
    "95%",
    sorted[(sorted.length * 0.95) | 0].toFixed(1),
    "worst",
    sorted.at(-1).toFixed(1),
  );

  const buckets = {};
  for (const [ms, p] of timings) {
    const key = ((p * 4) | 0) / 4;
    buckets[key] ??= [];
    buckets[key].push(ms);
  }
  console.log(
    Object.entries(buckets)
      .sort((a, b) => +a[0] - +b[0])
      .map(
        ([k, v]) => `${k}:${(v.reduce((a, b) => a + b) / v.length).toFixed(1)}`,
      )
      .join(" "),
  );
  console.log(" sheet jumps\n ", groupRuns(sheetJumps, 0));
  console.log(" word jumps\n ", groupRuns(wordJumps, 1));
}
