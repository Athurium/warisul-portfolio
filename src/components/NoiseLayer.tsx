"use client";

import { useEffect, useRef } from "react";

/**
 * Film grain over the whole page: a 128×128 monochrome noise tile is
 * regenerated ~12.5 times per second and pattern-filled across a fixed
 * canvas (offset randomly each frame so the grain crawls). Multiplied
 * at 2.5% opacity — texture, not a filter.
 */
const TILE = 128;
const FRAME_MS = 80; // ~12.5 fps — softer grain crawl

export default function NoiseLayer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const tile = document.createElement("canvas");
    tile.width = tile.height = TILE;
    const tctx = tile.getContext("2d");
    if (!tctx) return;

    const makeTile = () => {
      const img = tctx!.createImageData(TILE, TILE);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = (Math.random() * 255) | 0;
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = 255;
      }
      tctx!.putImageData(img, 0, 0);
    };

    const size = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const draw = () => {
      makeTile();
      const pattern = ctx.createPattern(tile, "repeat");
      if (!pattern) return;
      // random sub-tile offset each frame — the grain crawls
      const ox = (Math.random() * TILE) | 0;
      const oy = (Math.random() * TILE) | 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.translate(-ox, -oy);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, canvas.width + TILE, canvas.height + TILE);
      ctx.restore();
    };

    size();
    draw();
    window.addEventListener("resize", size);

    let last = performance.now();
    let raf = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < FRAME_MS) return;
      last = t;
      draw();
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="grain"
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        opacity: 0.025,
        mixBlendMode: "multiply",
        zIndex: 9999,
      }}
    />
  );
}
