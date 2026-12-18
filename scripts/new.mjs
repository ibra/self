import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const [kind, title, ...rest] = process.argv.slice(2);

if (!["poem", "note", "review"].includes(kind) || !title) {
  console.error('usage: npm run new <poem|note> "title" [tags...]');
  console.error('       npm run new review "title" "film" [rating] [year]');
  process.exit(1);
}

const date = new Date().toLocaleDateString("en-CA");
const year = date.slice(0, 4);

const slug = title
  .toLowerCase()
  .normalize("NFKD")
  .replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");

const dir = kind === "poem" ? `poetry/${year}` : `notes/${year}`;
const at = (name) => fileURLToPath(new URL(`../src/pages/${dir}/${name}.md`, import.meta.url));

let path = at(kind === "poem" ? slug : date);
if (existsSync(path) && kind !== "poem") path = at(`${date}-${slug}`);

if (existsSync(path)) {
  console.error(`already exists: ${path}`);
  process.exit(1);
}

const [name, rating, released] = rest;

const frontmatter =
  kind === "review"
    ? [
        `title: ${JSON.stringify(title)}`,
        `date: ${date}`,
        `tags: ["reviews"]`,
        "review:",
        "  kind: film",
        ...(name ? [`  name: ${JSON.stringify(name)}`] : []),
        ...(released ? [`  year: ${released}`] : []),
        ...(rating ? [`  rating: ${rating}`] : []),
      ]
    : [
        `title: ${JSON.stringify(title)}`,
        `date: ${date}`,
        ...(rest.length ? [`tags: ${JSON.stringify(rest)}`] : []),
      ];

mkdirSync(new URL(`../src/pages/${dir}/`, import.meta.url), { recursive: true });
writeFileSync(path, `---\n${frontmatter.join("\n")}\n---\n\n`);
console.log(path);

const editor = process.env.VISUAL || process.env.EDITOR;
if (editor) spawnSync(`${editor} "${path}"`, { stdio: "inherit", shell: true });
