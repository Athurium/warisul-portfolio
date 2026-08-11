// Types for the QuickDraw CNN inference code (pure JS, ported verbatim
// into src/lib/qd — see qd_infer.js / qd_model.js).
export {};

declare global {
  interface Window {
    QDNet?: {
      loadModel: (json: unknown) => QDLoadedModel;
      predict: (model: QDLoadedModel, input28: Float32Array) => number[];
      forward: (model: QDLoadedModel, input28: Float32Array) => QDForward;
    };
    QD_MODEL?: unknown;
  }
}

export type QDDims = { h: number; w: number; c: number };
export type QDAct = { data: Float32Array; dims: QDDims };
export type QDLoadedModel = {
  L: Record<string, { w: Float32Array; b: Float32Array; shape: number[] }>;
  cats: string[];
  d1relu: boolean;
  prompts: number[] | null;
};
export type QDForward = {
  probs: number[];
  c1: QDAct;
  c2: QDAct;
  c3: QDAct;
  d1: Float32Array;
};
