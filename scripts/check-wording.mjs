// Visible text uses American spelling and one word per thing: license, Transmission, canceled.
// "Mileage" is the car's figure and "odometer" the dial, so a reading taken off the dial is an
// odometer reading, never a mileage reading. API fields, URLs and stored values keep their names (licence_required, "cancelled"),
// so only whole words that read as text are checked.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
// A word right after "." or a quote, or right before ":", ")", "_" or a quote, is a property,
// key, field or stored value, not visible text.
const word = (w) => new RegExp(`(?<![.\\w"'\`])${w}(?![\\w"'\`:)])`, "g");
const RULES = [
  [word("[Ll]icences?"), "license"],
  [word("[Gg]earbox(?:es)?"), "Transmission"],
  [/[Mm]ileage reading/g, "Odometer reading (the dial); Mileage is the car's figure"],
  [word("[Cc]ancell(?:ed|ing)"), "canceled / canceling"],
  [word("[Cc]olours?"), "color"],
  [word("[Ff]avourites?"), "favorite"],
  [/[\u00b7\u2022\u2219]/g, "a comma or a separate line (no middle dots between words)"],
];

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else if (/\.(tsx?|css)$/.test(name)) yield path;
  }
}

const problems = [];
for (const path of files(join(root, "src"))) {
  const lines = readFileSync(path, "utf8").split("\n");
  lines.forEach((line, i) => {
    // Code identifiers such as `let cancelled = false` are not visible text.
    const visible = line
      .replace(/\b(let|const|var)\s+\w+/g, "")
      .replace(/\b\w+\s*=\s*(true|false)\b/g, "");
    for (const [re, want] of RULES) {
      for (const m of visible.matchAll(re)) {
        problems.push(`${relative(root, path)}:${i + 1}  "${m[0]}"  use ${want}`);
      }
    }
  });
}

if (problems.length) {
  console.error(`check-wording: ${problems.length} word(s) to change\n${problems.join("\n")}`);
  process.exit(1);
}
console.log("check-wording: American spelling, one word per thing");
