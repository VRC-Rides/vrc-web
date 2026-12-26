#!/usr/bin/env node
/*
 * Fails when a page writes a fixed font size instead of using the size tokens in
 * src/app/globals.css (which come from the screen width). Run by `npm run lint`.
 *
 * Allowed: Tailwind text-xs ... text-6xl (mapped to the tokens), text-[length:var(--...)],
 * and font sizes that use a token (var(--...)) or a screen-based formula (calc(..vw..)).
 * Flagged: text-[14px], text-[1.1rem], fontSize: 14, fontSize: "0.9rem", font-size: 16px, ...
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SRC = join(ROOT, "src");
const TOKENS = join("src", "app", "globals.css");

const screenBased = (v) =>
  /var\(--/.test(v) ||
  (/(max|calc)\(/.test(v) && /vw/.test(v)) ||
  /^\s*(inherit|1em|100%)\s*$/.test(v);

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* files(p);
    else if (/\.(tsx?|css)$/.test(name)) yield p;
  }
}

const problems = [];
for (const file of files(SRC)) {
  const rel = relative(ROOT, file);
  const lines = readFileSync(file, "utf8").split("\n");
  let inRoot = false;
  lines.forEach((line, i) => {
    const at = `${rel}:${i + 1}`;
    if (file.endsWith(".css")) {
      if (rel === TOKENS && /^\s*(:root|@theme)\b/.test(line)) inRoot = true;
      if (inRoot) {
        if (/^\s*}\s*$/.test(line)) inRoot = false;
        return;
      }
      const m = line.match(/font-size\s*:\s*([^;]+)/);
      if (m && !screenBased(m[1])) problems.push(`${at}  font-size: ${m[1].trim()}`);
      const f = line.match(/\bfont\s*:\s*([^;]+)/);
      if (f && /\d(px|rem|pt)\b/.test(f[1].replace(/var\([^)]*\)/g, "")))
        problems.push(`${at}  font: ${f[1].trim()}`);
      return;
    }
    for (const m of line.matchAll(/\btext-\[([^\]]+)\]/g)) {
      const v = m[1].replace(/^length:/, "");
      if (/\d(px|rem|em|pt|vw)\b/.test(v) && !screenBased(v)) problems.push(`${at}  ${m[0]}`);
    }
    for (const m of line.matchAll(
      /\b(fontSize|lineHeight)\s*:\s*("[^"]*"|'[^']*'|`[^`]*`|[^,}\n]+)/g,
    )) {
      const v = m[2].trim();
      if (m[1] === "lineHeight" && /^[\d.]+$/.test(v)) continue; // unitless line height is a ratio
      if (/^[\d.]+$/.test(v) || (/\d(px|rem|pt)\b/.test(v) && !screenBased(v)))
        problems.push(`${at}  ${m[1]}: ${v}`);
    }
    for (const m of line.matchAll(/\bleading-\[([^\]]+)\]/g))
      if (/\d(px|rem|pt)\b/.test(m[1]) && !screenBased(m[1])) problems.push(`${at}  ${m[0]}`);
  });
}

if (problems.length) {
  console.error("Fixed font sizes found. Use the size tokens in src/app/globals.css instead:");
  for (const p of problems) console.error("  " + p);
  process.exit(1);
}
console.log("Sizes: every font size comes from the tokens.");
