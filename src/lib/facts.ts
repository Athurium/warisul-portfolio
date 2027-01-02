import { runInNewContext } from "node:vm";
import factsSource from "../data/facts.js?raw";

export type Role = [
  title: string,
  from: string,
  to: string,
  start: number,
  end: number,
];

export interface Job {
  org: string;
  short?: string;
  url?: string;
  kind: string;
  roles: Role[];
  text: string;
}

export interface Facts {
  name: string;
  short: string;
  role: string;
  org: string;
  orgNote: string;
  orgUrl: string;
  pitch: string;
  typed: string;
  sub: string;
  soft: {
    h: string;
    layers: string[];
    rules: [string, string][];
    io: string[];
    end: string;
  };
  ai: { h: string; q: string; cards: [string, string][] };
  web: { h: string; p: string };
  apps: { h: string; f: string[] };
  game: { h: string; p: string };
  how: [string, string][];
  about: { h: string; path: string[]; bio: string };
  end: number;
  jobs: Job[];
  nda: { a: string };
  shop: { n: string; url: string; t: string };
  gh: string;
  lab: { p: string; url: string; liveUrl: string; live: string };
  links: [string, string][];
  mail: string;
  workbench: string;
  status: string;
  foot: string;
}

const sandbox: { W?: Facts } = {};
runInNewContext(factsSource, sandbox);
if (!sandbox.W) throw new Error("src/data/facts.js did not set globalThis.W");

export const facts: Facts = sandbox.W;
