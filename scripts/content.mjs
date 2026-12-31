import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { parse, stringify } from "yaml";

function read(path) {
  return readFileSync(path, "utf8").replaceAll("\r\n", "\n");
}

function split(text) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!match) throw Error("Missing Markdown frontmatter");
  return { data: parse(match[1]), body: text.slice(match[0].length) };
}

function markdown(data, body) {
  return "---\n" + stringify(data, { lineWidth: 0 }) + "---\n" + body;
}

const graph = JSON.parse(read("generated/graph.json"));
const nodes = new Map(graph.nodes.map(node => [node.slug, node]));
const digest = text => createHash("sha256").update(text).digest("hex");
const fields = ["title", "summary", "updated"];

if (process.argv[2] === "edit") {
  const slug = process.argv[3];
  if (!nodes.has(slug) || !/^[\w-]+$/.test(slug)) throw Error("Expected an existing public slug");
  const source = read("generated/content/" + slug + ".md");
  const { data, body } = split(source);
  if (data.visibility !== "public" || data.id !== nodes.get(slug).id) throw Error("Invalid public source");
  mkdirSync("edits", { recursive: true });
  const path = "edits/" + slug + ".md";
  writeFileSync(path, markdown({ id: data.id, base: digest(source), updated: new Date().toISOString().slice(0,10) }, body), { flag: "wx" });
  console.log(path);
} else {
  const files = new Map(readdirSync("generated/content").filter(f => f.endsWith(".md"))
    .map(f => [f, read("generated/content/" + f)]));
  if (!files.size || files.size !== nodes.size) throw Error("Incomplete public snapshot");
  for (const name of existsSync("edits")
    ? readdirSync("edits").filter(f => f.endsWith(".md")) : []) {
    const source = files.get(name);
    if (!source) throw Error("Missing public source for " + name);
    const { data } = split(source);
    const { data: edit, body } = split(read("edits/" + name));
    const node = nodes.get(data.slug);
    if (data.visibility !== "public" || node?.visibility !== "public" ||
        node.id !== data.id || data.id !== edit.id || name !== data.slug + ".md")
      throw Error("Public identity mismatch: " + name);
    if (!body.trim() || !edit.base || Object.keys(edit).some(k => !["id","base",...fields].includes(k)))
      throw Error("Invalid edit: " + name);
    if (digest(source) !== edit.base) {
      console.warn("Source changed, keeping repository edit: " + name + " new base: " + digest(source));
      if (process.env.RELEASE === "1") throw Error("Review changed source before deployment");
    }
    for (const key of fields) {
      if (!(key in edit)) continue;
      if (typeof edit[key] !== "string" || !edit[key].trim()) throw Error("Invalid " + key);
      data[key] = node[key] = edit[key];
    }
    files.set(name, markdown(data, body));
  }
  rmSync(".publication/content", { recursive: true, force: true });
  mkdirSync(".publication/content", { recursive: true });
  for (const [name, text] of files) writeFileSync(".publication/content/" + name, text);
  writeFileSync(".publication/graph.json", JSON.stringify(graph, null, 2));
}
