import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const [source, ...films] = process.argv.slice(2);
const wanted = new Set(films.map((f) => f.toLowerCase()));

if (!source) {
  console.error('usage: npm run reviews <letterboxd export .zip or folder> ["film name" ...]');
  process.exit(1);
}

const notes = fileURLToPath(new URL("../src/pages/notes/", import.meta.url));

const csv = statSync(source).isDirectory()
  ? readFileSync(join(source, "reviews.csv"), "utf8")
  : execFileSync("unzip", ["-p", source, "reviews.csv"], { encoding: "utf8", maxBuffer: 1 << 26 });

function parse(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') field += text[++i];
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") row.push(field), (field = "");
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field), rows.push(row), (row = []), (field = "");
    } else field += c;
  }
  if (field || row.length) row.push(field), rows.push(row);
  const [head, ...body] = rows.filter((r) => r.length > 1);
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

function escape(text) {
  return text
    .replace(/([\\`*_[\]])/g, "\\$1")
    .replace(/^(\s*)([#>+-]|\d+\.)(\s)/gm, "$1\\$2$3");
}

function markdown(review) {
  const text = review
    .replace(/\r/g, "")
    .replace(/<(i|b)>(\s*)<\/\1>/g, "$2");

  const blocks = [];
  let rest = text;
  for (;;) {
    const m = rest.match(/<blockquote>([\s\S]*?)<\/blockquote>/);
    if (!m) break;
    blocks.push({ prose: rest.slice(0, m.index) }, { quote: m[1] });
    rest = rest.slice(m.index + m[0].length);
  }
  blocks.push({ prose: rest });

  const inline = (s) =>
    escape(s)
      .replace(/<(i|b)>([\s\S]*?)<\/\1>/g, (_, tag, inner) =>
        inner
          .split(/\n{2,}/)
          .map((part) => (part.trim() ? `<${tag}>${part.trim()}</${tag}>` : part))
          .join("\n\n")
      );

  return blocks
    .map(({ prose, quote }) => {
      if (quote !== undefined) {
        return quote
          .trim()
          .split(/\n{2,}/)
          .map((p) => `> ${inline(p.trim()).replace(/\n/g, "\n> ")}`)
          .join("\n>\n");
      }
      return inline(prose.trim());
    })
    .filter(Boolean)
    .join("\n\n")
    .replace(/([^\n])\n(?=[^\n>])/g, "$1  \n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function existing() {
  const urls = new Set();
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith(".md")) {
        const url = readFileSync(path, "utf8").match(/^\s+url: (\S+)$/m)?.[1];
        if (url) urls.add(url);
      }
    }
  };
  walk(notes);
  return urls;
}

const slugify = (s) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const length = (review) => review.Review.split(/\s+/).filter(Boolean).length;
const seen = existing();
const reviews = parse(csv);
let written = 0;

if (!wanted.size) {
  for (const review of reviews) {
    const words = length(review);
    const mark = seen.has(review["Letterboxd URI"]) ? "  (on site)" : "";
    console.log(`${review.Name.toLowerCase()}, ${words} words${mark}`);
  }
  process.exit(0);
}

const longest = new Map();
for (const review of reviews) {
  const name = review.Name.toLowerCase();
  if (wanted.has(name) && length(review) > length(longest.get(name) ?? { Review: "" })) {
    longest.set(name, review);
  }
}

for (const review of longest.values()) {
  const url = review["Letterboxd URI"];
  if (seen.has(url)) continue;

  const date = review["Watched Date"] || review.Date;
  const dir = join(notes, date.slice(0, 4));
  let file = join(dir, `${date}.md`);
  if (existsSync(file)) file = join(dir, `${date}-${slugify(review.Name)}.md`);

  const frontmatter = [
    `title: ${JSON.stringify(`film review: ${review.Name.toLowerCase()}`)}`,
    `date: ${date}`,
    `tags: ["reviews"]`,
    "review:",
    "  kind: film",
    ...(review.Year ? [`  year: ${review.Year}`] : []),
    ...(review.Rating ? [`  rating: ${review.Rating}`] : []),
    ...(review.Rewatch === "Yes" ? ["  rewatch: true"] : []),
    `  url: ${url}`,
  ];

  written++;
  console.log(`wrote notes/${file.slice(notes.length)}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, `---\n${frontmatter.join("\n")}\n---\n\n${markdown(review.Review)}\n`);
}

console.log(`${written} imported`);
