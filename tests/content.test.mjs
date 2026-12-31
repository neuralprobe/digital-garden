import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

test("edits survive export and cannot republish withdrawn content", t => {
  const cwd = mkdtempSync(join(tmpdir(), "garden-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const run = (args = [], release = "") => spawnSync(process.execPath,
    [fileURLToPath(new URL("../scripts/content.mjs", import.meta.url)), ...args],
    { cwd, encoding: "utf8", env: { ...process.env, RELEASE: release } });
  const read = path => readFileSync(join(cwd, path), "utf8");
  const write = (path, data) => writeFileSync(join(cwd, path), data);
  mkdirSync(join(cwd, "generated/content"), { recursive: true });
  const source = "generated/content/test.md";
  const original = "---\nid: a\nslug: test\nvisibility: public\n---\nOriginal";
  write(source, original);
  write("generated/graph.json", JSON.stringify({nodes: [{id:"a", slug:"test", visibility:"public"}]}));
  assert.equal(run(["edit", "test"]).status, 0);
  const edit = "edits/test.md";
  write(edit, read(edit).replace("Original", "Revised").replace("id: a", "id: a\ntitle: New"));
  assert.notEqual(run(["edit", "test"]).status, 0);
  assert.equal(run([], "1").status, 0);
  assert.equal(JSON.parse(read(".publication/graph.json")).nodes[0].title, "New");
  write(source, original + " changed");
  assert.match(run().stderr, /Source changed/);
  assert.match(read(".publication/content/test.md"), /Revised/);
  assert.equal(read(source), original + " changed");
  assert.match(run([], "1").stderr, /Review changed source/);
  write(source, original.replace("public", "private"));
  assert.match(run().stderr, /identity mismatch/);
  rmSync(join(cwd, source));
  assert.notEqual(run().status, 0);
});
