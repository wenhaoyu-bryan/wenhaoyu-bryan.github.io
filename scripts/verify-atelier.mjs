import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";

test("both homepages offer one local return comparison and preserve gallery playback", () => {
  for (const prefix of ["", "zh/"]) {
    const html = readFileSync(`dist/${prefix}index.html`, "utf8");
    assert.doesNotMatch(html, /data-atelier-hero|data-playback|data-lens-button/);
    assert.equal((html.match(/class="return-demo"/g) ?? []).length, 1);
    assert.equal((html.match(/name="return-window"/g) ?? []).length, 2);
    assert.equal((html.match(/class="tick[ "]/g) ?? []).length, 22);
    assert.equal((html.match(/EV-B-DEL/g) ?? []).length, 1);
    const copy = prefix
      ? ["本地演示", "第 20 天", "超期 6 天", "按 21 天草案则符合", "14 天政策仍生效"]
      : ["Local demo", "Day 20", "6 days late", "Eligible under the 21-day draft", "14-day policy stays in effect"];
    for (const text of copy) assert.ok(html.includes(text), text);
    const gallery = readFileSync(`dist/${prefix}projects/index.html`, "utf8");
    assert.ok(gallery.includes("data-playback") && gallery.includes("data-replay"));
    assert.ok(gallery.includes('data-stage="3"'), "gallery keeps its static fallback");
  }
});
