// Verifies that every Convex function the front end calls actually exists on
// the deployment the site talks to. Run before a launch or after any backend
// change: `npm run check:backend`.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const srcDir = join(root, "src");
const convexDir = join(srcDir, "convex");

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      if (entry === "_generated" || entry === "node_modules") continue;
      walk(path, out);
    } else if (/\.(ts|tsx)$/.test(entry)) {
      out.push(path);
    }
  }
  return out;
}

// Module names that really live in src/convex; anything else (documentation
// examples, comments) is not a real call.
const modules = new Set(
  readdirSync(convexDir)
    .filter((f) => f.endsWith(".ts") && f !== "schema.ts" && f !== "config.ts")
    .map((f) => f.replace(/\.ts$/, "")),
);

const used = new Map();
for (const file of walk(srcDir)) {
  if (file.startsWith(convexDir)) continue;
  const text = readFileSync(file, "utf8");
  for (const match of text.matchAll(/\bapi\.([A-Za-z0-9_]+)\.([A-Za-z0-9_]+)/g)) {
    const [, mod, fn] = match;
    if (!modules.has(mod)) continue;
    used.set(`${mod}.${fn}`, relative(root, file));
  }
}

const spec = JSON.parse(
  execFileSync("npx", ["convex", "function-spec"], { encoding: "utf8" }),
);
const deployed = new Set(
  spec.functions
    .map((f) => f.identifier)
    .filter((id) => typeof id === "string" && id.includes(":"))
    .map((id) => {
      const [mod, fn] = id.split(":");
      return `${mod.replace(/\.js$/, "")}.${fn}`;
    }),
);

const missing = [...used.entries()].filter(([name]) => !deployed.has(name));

console.log(`deployment: ${spec.url}`);
console.log(`functions used by the app: ${used.size}`);
console.log(`functions deployed: ${deployed.size}`);

if (missing.length) {
  console.error("\nMISSING on the deployment:");
  for (const [name, file] of missing) console.error(`  ${name}  (${file})`);
  console.error("\nRun `npx convex deploy --yes` and check again.");
  process.exit(1);
}

console.log("\nOK: every function the app calls is deployed.");
