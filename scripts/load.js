import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ENGINE_DIR = path.resolve(import.meta.dirname, "../src/engine");

/** Load engine scripts into the current global context in browser order. */
export function loadEngine(files) {
  globalThis.window = globalThis;
  for (const name of files) {
    const filePath = path.join(ENGINE_DIR, `${name}.js`);
    vm.runInThisContext(fs.readFileSync(filePath, "utf8"), {
      filename: `${name}.js`,
    });
  }
  return { ENG: globalThis.ENG, WORLD: globalThis.WORLD };
}
