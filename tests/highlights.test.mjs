import test from "node:test";
import assert from "node:assert/strict";
import highlights from "../scripts/highlights.mjs";

const text = value => ({ type: "text", value });
const p = (...children) => ({ type: "paragraph", children });
function marks(...children) {
  const tree = { type: "root", children };
  highlights()(tree);
  const found = [];
  function walk(node) {
    if (node.data?.hName === "mark") found.push(node.children[0].value);
    node.children?.forEach(walk);
  }
  walk(tree);
  return found;
}

test("explicit highlights take precedence and preserve Korean text", () => {
  assert.deepEqual(marks(p(text("Cache miss와 ==내부==, ==주소 변환=="))), ["내부", "주소 변환"]);
});
test("plain words are never highlighted without an editorial mark", () => {
  assert.deepEqual(marks(p(text("Bandwidth, latency, cache miss, throughput and branch prediction."))), []);
});
test("leave headings, links, code, math and comparisons intact", () => {
  const nodes = ["link", "inlineCode", "inlineMath"].map(type => ({type, children:[text("==x==")]}));
  assert.deepEqual(marks({ type:"heading", children:[text("Zettelkasten")] },
    p(...nodes, text("a == b == c"))), []);
});

import { readFileSync } from "node:fs";
import { enhance } from "../release/notes.mjs";
test("the production renderer leaves unmarked prose untouched", () => {
  const plain = "<p>Cache coherence, branch prediction, latency and bandwidth.</p>";
  assert.equal(enhance("new-note", plain), plain);
});
test("branch prediction highlights distinguish the sources of history", () => {
  const html = readFileSync("baseline/posts/branch-prediction-as-history-compression/index.html", "utf8");
  const highlighted = [...html.matchAll(/<mark>(.*?)<\/mark>/g)].map(m => m[1]);
  assert.ok(highlighted.includes("Local history"));
  assert.ok(highlighted.includes("Global history"));
  assert.ok(highlighted.every(term => !/bandwidth|latency/i.test(term)));
});
