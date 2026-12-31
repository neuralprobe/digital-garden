const explicit = /(?<!=)==([^=\s](?:[^=\n]*?[^=\s])?)==(?![=])/g;
const text = value => ({ type: "text", value });

export default function highlights() {
  return tree => {
    function paragraph(node) {
      const leaves = [];
      function collect(parent) {
        for (const child of parent.children) {
          if (child.type === "text") leaves.push([parent, child]);
          if (["strong", "emphasis"].includes(child.type)) collect(child);
        }
      }
      collect(node);
      for (const [parent, child] of leaves) {
        const parts = [];
        let start = 0;
        for (const match of child.value.matchAll(explicit)) {
          const term = match[1];
          if (match.index > start) parts.push(text(child.value.slice(start, match.index)));
          parts.push({ type: "highlight", data: { hName: "mark" }, children: [text(term)] });
          start = match.index + match[0].length;
        }
        if (!parts.length) continue;
        if (start < child.value.length) parts.push(text(child.value.slice(start)));
        parent.children.splice(parent.children.indexOf(child), 1, ...parts);
      }
    }
    function visit(node) {
      if (node.type === "paragraph") paragraph(node);
      else node.children?.forEach(visit);
    }
    visit(tree);
  };
}
