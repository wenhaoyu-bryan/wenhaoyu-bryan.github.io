#!/usr/bin/env node
/* eslint-disable no-console -- CLI test reporter; console output is the point */
/**
 * Build-verification test for the site iteration (AI Stack, Now, llms.txt,
 * Ask-AI buttons, analytics wiring). Run after `pnpm build`:
 *
 *   node scripts/verify-build.mjs
 *
 * Asserts (1) every expected page/endpoint was emitted, (2) new pages contain
 * their key markers, (3) the llms files are well-formed, and (4) no private /
 * employer-confidential term leaked into any HTML or text output.
 *
 * Exits non-zero on the first failed assertion so it can gate a merge.
 */
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const DIST = new URL("../dist/", import.meta.url).pathname;
const failures = [];
const pass = [];

function assert(cond, msg) {
  if (cond) pass.push(msg);
  else failures.push(msg);
}

function read(rel) {
  const p = join(DIST, rel);
  return existsSync(p) ? readFileSync(p, "utf8") : null;
}

// 1. Expected outputs exist
const expectedFiles = [
  "ai-stack/index.html",
  "zh/ai-stack/index.html",
  "now/index.html",
  "zh/now/index.html",
  "llms.txt",
  "llms-full.txt",
];
for (const f of expectedFiles) {
  assert(existsSync(join(DIST, f)), `emitted: ${f}`);
}

// The conventional sitemap filename must always mirror the generated index.
const sitemapIndex = read("sitemap-index.xml");
const sitemapAlias = read("sitemap.xml");
assert(sitemapIndex !== null, "emitted: sitemap-index.xml");
assert(sitemapAlias !== null, "emitted: sitemap.xml");
assert(
  sitemapIndex !== null && sitemapAlias === sitemapIndex,
  "sitemap.xml matches the generated index"
);

// 2. Page content markers
const aiStack = read("ai-stack/index.html") ?? "";
assert(
  /Agent Platform Product Design/.test(aiStack),
  "ai-stack has 0-to-1 agent platform section"
);
assert(
  /Honest Capability Boundaries/.test(aiStack),
  "ai-stack has capability boundaries section"
);

const now = read("now/index.html") ?? "";
assert(/Recently Shipped/.test(now), "now has Recently Shipped section");
assert(/Last updated/.test(now), "now shows last-updated date");

// 3. llms files well-formed
const llms = read("llms.txt") ?? "";
assert(llms.startsWith("# Wenhao Yu"), "llms.txt has title heading");
assert(/llms-full\.txt/.test(llms), "llms.txt points at llms-full.txt");
assert(/## Posts/.test(llms), "llms.txt lists Posts");
assert(
  /https:\/\/wenhaoyu-bryan\.github\.io\/posts\//.test(llms),
  "llms.txt has absolute post URLs"
);

const llmsFull = read("llms-full.txt") ?? "";
assert(llmsFull.length > 3000, "llms-full.txt has substantial content");
assert(/## About/.test(llmsFull), "llms-full.txt includes About");
assert(/## Projects/.test(llmsFull), "llms-full.txt includes Projects");
assert(/## Posts/.test(llmsFull), "llms-full.txt includes Posts bodies");
const llmsAbout = llmsFull.split("## About\n")[1]?.split("=".repeat(72))[0] ?? "";
assert(/## Short Intro/.test(llmsAbout), "llms-full.txt keeps About prose");
assert(/LinkedIn →/.test(llmsAbout), "llms-full.txt keeps visible link text");
assert(!/^(?:import|export)\s/m.test(llmsAbout), "llms-full.txt omits MDX module code");
assert(!/<(?:ToolStack|a)\b/.test(llmsAbout), "llms-full.txt omits MDX component markup");
assert(!/\{linkedin\}/.test(llmsAbout), "llms-full.txt omits MDX expressions");

// 4. Both homepages keep the sample usable without running a service.
for (const prefix of ["", "zh/"]) {
  const home = read(`${prefix}index.html`) ?? "";
  const about = read(`${prefix}about/index.html`) ?? "";
  const writing = read(`${prefix}posts/index.html`) ?? "";
  const work = read(`${prefix}work/index.html`) ?? "";
  const nav = home.match(/<nav id="nav-menu"[\s\S]*?<\/nav>/)?.[0] ?? "";
  const hasRoute = (html, path) =>
    [`/${prefix}${path}`, `/${prefix}${path}/`].some(route =>
      html.includes(`href="${route}"`)
    );
  const label = prefix || "en/";
  for (const target of ["work", "posts", "about"]) {
    assert(hasRoute(nav, target), `${label}navigation includes ${target}`);
  }
  assert((nav.match(/<a /g) ?? []).length === 4, `${label}three links and language switch`);
  assert(hasRoute(writing, "search") && hasRoute(writing, "growth-lab"), `${label}writing includes search and Growth Lab`);
  assert(hasRoute(work, "projects") && hasRoute(work, "projects/prompt-to-ontology") && hasRoute(work, "work/enterprise-agent-platform"), `${label}work includes both project types`);
  for (const provider of ["claude.ai/new?q=", "chatgpt.com/?q="]) {
    assert(about.includes(provider) && !home.includes(provider), `${label}${provider} moved to About`);
  }
  for (const marker of ['name="return-window" value="14" checked', 'name="return-window" value="21"', "EV-B-DEL", 'id="selected-work"', 'id="contact"']) {
    assert(home.includes(marker), `${label}homepage has ${marker}`);
  }
}

// The personal portfolio links to the corresponding language of the public demo.
for (const [prefix, demoSuffix, caseCta] of [
  ["", "#demo", "Read the product case study"],
  ["zh/", "zh/#demo", "查看产品设计案例"],
]) {
  const demo = `https://wenhaoyu-bryan.github.io/Prompt-to-Ontology/${demoSuffix}`;
  for (const page of ["", "projects/", "projects/prompt-to-ontology/"]) {
    const route = `${prefix}${page}index.html`;
    const html = read(route) ?? "";
    assert(html.includes(`href="${demo}"`), `localized ontology demo: ${route}`);
    if (page !== "projects/prompt-to-ontology/") {
      assert(html.includes(caseCta), `ontology case study action: ${route}`);
    }
  }
}
for (const file of [llms, llmsFull]) {
  assert(
    file.includes("Prompt-to-Ontology (independent open source)") &&
      file.includes("Prompt-to-Ontology/#demo"),
    "AI index points to the current ontology project"
  );
}

// 5. Leak scan across all HTML + TXT output
const risky = [
  // literal private strings
  "章鱼",
  "格创",
  "gtrontec",
  "东智",
  "hermes",
  "gbrain",
  "openclaw",
  "workbuddy",
  "kubo",
  "reyoung",
  "shopify",
  "electron", // guard n/a but harmless
  "电商",
  "选品",
  "光伏",
  "锂电",
  "晶片",
  "面板",
  "qihang",
  "minimax",
];
// short tokens that need word boundaries to avoid false positives
const riskyWord = [/\bEMS\b/, /\bVben\b/i, /\bMiMo\b/];

function walk(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) files.push(...walk(full));
    else if (/\.(html|txt)$/.test(name)) files.push(full);
  }
  return files;
}

const scanFiles = walk(DIST);
const htmlDocuments = scanFiles.filter(file => file.endsWith(".html"));
for (const file of htmlDocuments) {
  const html = readFileSync(file, "utf8");
  if (!/<html\b/i.test(html)) continue;

  const googleTagScript =
    /<script\b[^>]*\bsrc="https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-9079JL1TB6"[^>]*><\/script>/g;
  const googleTagConfig =
    /gtag\((?:'|")config(?:'|"),\s*(?:'|")G-9079JL1TB6(?:'|")/g;
  const manualPageViewConfig =
    /gtag\((?:'|")config(?:'|"),\s*(?:'|")G-9079JL1TB6(?:'|"),\s*\{\s*send_page_view:\s*false,?\s*\}\);/g;
  const astroPageLoadListener =
    /let previousPageLocation = document\.referrer;\s*document\.addEventListener\((?:'|")astro:page-load(?:'|"),/g;
  const virtualPageView =
    /gtag\((?:'|")event(?:'|"),\s*(?:'|")page_view(?:'|"),\s*pageView\)/g;
  assert(
    (html.match(googleTagScript) ?? []).length === 1,
    `${file.replace(DIST, "")} loads the Google tag exactly once`
  );
  assert(
    (html.match(googleTagConfig) ?? []).length === 1,
    `${file.replace(DIST, "")} configures the GA4 measurement ID exactly once`
  );
  assert(
    (html.match(manualPageViewConfig) ?? []).length === 1,
    `${file.replace(DIST, "")} disables the automatic initial page view`
  );
  assert(
    (html.match(astroPageLoadListener) ?? []).length === 1,
    `${file.replace(DIST, "")} listens for Astro page navigation exactly once`
  );
  assert(
    (html.match(virtualPageView) ?? []).length === 1,
    `${file.replace(DIST, "")} sends one virtual page view per Astro navigation`
  );
}

const leaks = [];
for (const file of scanFiles) {
  const content = readFileSync(file, "utf8");
  const lower = content.toLowerCase();
  for (const term of risky) {
    if (lower.includes(term.toLowerCase())) {
      leaks.push(`${file.replace(DIST, "")} :: "${term}"`);
    }
  }
  for (const re of riskyWord) {
    if (re.test(content)) {
      leaks.push(`${file.replace(DIST, "")} :: ${re}`);
    }
  }
}
assert(
  leaks.length === 0,
  `no sensitive-term leaks (scanned ${scanFiles.length} files)`
);

// Report
console.log(`\n✓ ${pass.length} checks passed`);
if (leaks.length) {
  console.log("\nLEAKS FOUND:");
  for (const l of leaks) console.log("  " + l);
}
if (failures.length) {
  console.log(`\n✗ ${failures.length} checks FAILED:`);
  for (const f of failures) console.log("  - " + f);
  process.exit(1);
}
console.log("\nAll build-verification checks passed.\n");
