import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";

const roots = process.argv.slice(2);
const secretKeys = [process.env.SUPABASE_SECRET_KEY, process.env.SUPABASE_SERVICE_ROLE_KEY].filter(Boolean);
const forbidden = [
  "SUPABASE_SECRET_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "REVALIDATE_SECRET",
  "WEB_URL",
  ...secretKeys,
];

let files = 0;
let failed = false;

async function walk(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(path);
      continue;
    }
    const info = await stat(path);
    if (info.size > 4 * 1024 * 1024) continue;
    if (!/\.(js|mjs|cjs|html|json|txt|map)$/.test(entry.name)) continue;
    const content = await readFile(path, "utf8");
    files += 1;
    for (const needle of forbidden) {
      if (content.includes(needle)) {
        console.error(`Secret key material found in client output: ${path}`);
        failed = true;
      }
    }
  }
}

for (const root of roots) await walk(root);

if (failed) process.exit(1);
console.log(`Checked ${files} client files; no secret key or secret variable name found.`);
