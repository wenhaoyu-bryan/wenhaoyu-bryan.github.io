import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
const read = path => readFileSync(`dist/${path}`, "utf8");
test("ontology essay has a complete Chinese mirror and reciprocal links", () => {
  const path = "zh/posts/building-ontology-os/index.html";
  assert.ok(existsSync(`dist/${path}`), "Chinese article must be generated");
  const zh = read(path), en = read("posts/building-ontology-os/index.html");
  const source = readFileSync("src/content/pages/building-ontology-os-zh.md", "utf8");
  const headings = [...source.matchAll(/^## (.+)$/gm)].map(match => match[1]);
  assert.ok(headings.length >= 4, "article has a full Chinese body");
  for (const heading of headings) assert.ok(zh.includes(heading), heading);
  assert.ok(zh.includes('"inLanguage":"zh-CN"'));
  assert.ok(en.includes('href="/zh/posts/building-ontology-os/"'));
  assert.ok(zh.includes('href="/posts/building-ontology-os/"'));
  assert.ok(read("zh/index.html").includes('href="/zh/posts/"'));
  assert.ok(read("zh/posts/index.html").includes('href="/zh/posts/building-ontology-os/"'));
  assert.ok(zh.includes("post-reading"));
});
