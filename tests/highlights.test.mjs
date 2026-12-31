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
test("automatic highlights are limited per paragraph and per note", () => {
  assert.deepEqual(marks(p(text("Cache miss or throughput")), p(text("cache miss and throughput"))),
    ["Cache miss", "throughput"]);
});
test("leave headings, links, code, math and comparisons intact", () => {
  const nodes = ["link", "inlineCode", "inlineMath"].map(type => ({type, children:[text("==x==")]}));
  assert.deepEqual(marks({ type:"heading", children:[text("Zettelkasten")] },
    p(...nodes, text("a == b == c"))), []);
});
