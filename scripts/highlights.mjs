// Prefer author-selected terms. Otherwise mark a concept once per note.
const concepts = [
  "instruction set architecture", "computer architecture", "microarchitecture",
  "instruction-level parallelism", "data-level parallelism", "thread-level parallelism",
  "heterogeneous computing", "embedded computers", "warehouse-scale computers",
  "cycles per instruction", "instructions per cycle", "execution time", "throughput",
  "Amdahl's law", "Amdahl’s law", "power density", "transistor scaling",
  "memory hierarchy", "temporal locality", "spatial locality", "cache miss",
  "register renaming", "software pipelining", "branch prediction", "cache coherence",
  "digital garden", "knowledge systems", "Zettelkasten", "Niklas Luhmann",
  "fleeting note", "literature note", "permanent note", "durable mailboxes",
  "agent continuity", "knowledge continuity"
];
const keyword = new RegExp("\\b(?:" + concepts.join("|") + ")\\b", "gi");
const explicit = /(?<!=)==([^=\s](?:[^=\n]*?[^=\s])?)==(?![=])/g;
const text = value => ({ type: "text", value });

export default function highlights() {
  return tree => {
    const seen = new Set();
    function paragraph(node) {
      const leaves = [];
      function collect(parent) {
        for (const child of parent.children) {
          if (child.type === "text") leaves.push([parent, child]);
          if (["strong", "emphasis"].includes(child.type)) collect(child);
        }
      }
      collect(node);
      const manual = leaves.some(([, child]) => child.value.search(explicit) !== -1);
      if (!manual && node.children.some(c => c.type === "html")) return;
      for (const [parent, child] of leaves) {
        const parts = [];
        let start = 0;
        for (const match of child.value.matchAll(manual ? explicit : keyword)) {
          const term = manual ? match[1] : match[0];
          const key = term.toLowerCase();
          if (!manual && seen.has(key)) continue;
          seen.add(key);
          if (match.index > start) parts.push(text(child.value.slice(start, match.index)));
          parts.push({ type: "highlight", data: { hName: "mark" }, children: [text(term)] });
          start = match.index + match[0].length;
          if (!manual) break;
        }
        if (!parts.length) continue;
        if (start < child.value.length) parts.push(text(child.value.slice(start)));
        parent.children.splice(parent.children.indexOf(child), 1, ...parts);
        if (!manual) return;
      }
    }
    function visit(node) {
      if (node.type === "paragraph") paragraph(node);
      else node.children?.forEach(visit);
    }
    visit(tree);
  };
}
