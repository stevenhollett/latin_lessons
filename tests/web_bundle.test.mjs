import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAppServer } from "../scripts/serve.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST_WEB = path.join(ROOT, "dist", "web");

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

test("version metadata stays synchronized across VERSION, package.json, and dist/web/version.json", () => {
  const rootVer = fs.readFileSync(path.join(ROOT, "VERSION"), "utf8").trim();
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const distVer = JSON.parse(fs.readFileSync(path.join(DIST_WEB, "version.json"), "utf8"));

  assert.equal(rootVer, "0.4.0");
  assert.equal(pkg.version, rootVer);
  assert.equal(distVer.version, rootVer);
  assert.equal(fs.existsSync(path.join(DIST_WEB, ".nojekyll")), true, "Missing dist/web/.nojekyll for GitHub Pages");
});

test("all JavaScript modules in common/, platforms/web/, scripts/, and dist/web/ pass node --check syntax validation", () => {
  const dirs = [
    path.join(ROOT, "common"),
    path.join(ROOT, "platforms", "web"),
    path.join(ROOT, "scripts"),
    DIST_WEB,
  ];
  const jsFiles = dirs
    .flatMap((d) => walkFiles(d))
    .filter((f) => f.endsWith(".js") || f.endsWith(".mjs"));

  assert.ok(jsFiles.length > 0, "Expected JS/MJS files to syntax-check");
  for (const file of jsFiles) {
    assert.doesNotThrow(
      () => execFileSync(process.execPath, ["--check", file], { stdio: "pipe" }),
      `Syntax error detected in ${file}`
    );
  }
});

test("project obeys $NO_BROWSER_ALERTS, $BUG_REPORTING, Modern Web Guidance, and Gemini current-model rules", () => {
  const sourceFiles = [
    ...walkFiles(path.join(ROOT, "common")),
    ...walkFiles(path.join(ROOT, "platforms", "web")),
  ].filter((f) => f.endsWith(".js") || f.endsWith(".html"));

  for (const file of sourceFiles) {
    const content = fs.readFileSync(file, "utf8");
    assert.doesNotMatch(content, /\bwindow\.alert\s*\(/, `Found window.alert in ${file}`);
    assert.doesNotMatch(content, /(?<!\.)\balert\s*\(/, `Found alert() in ${file}`);
    assert.doesNotMatch(content, /\binnerHTML\b/, `Found innerHTML in ${file}`);
    assert.doesNotMatch(content, /gemini-(?:1\.5|2\.0|2\.5)/i, `Found deprecated Gemini model in ${file}`);
  }

  const indexHtml = fs.readFileSync(path.join(DIST_WEB, "index.html"), "utf8");
  assert.match(indexHtml, /https:\/\/github\.com\/stevenhollett\/latin_lessons\/issues/);
  assert.match(indexHtml, /target="_blank"/);
  assert.match(indexHtml, /rel="noopener noreferrer"/);
  assert.match(indexHtml, /<meta name="color-scheme" content="light dark">/);
  assert.match(indexHtml, /<dialog[^>]+closedby="any"/);
  assert.match(indexHtml, /v0\.4\.0/);
  assert.doesNotMatch(indexHtml, /Click\s*(?:<strong>)?any Latin word/i);

  const builtApp = fs.readFileSync(path.join(DIST_WEB, "js", "app.js"), "utf8");
  const builtCurriculum = fs.readFileSync(path.join(DIST_WEB, "common", "curriculum.js"), "utf8");
  assert.doesNotMatch(builtApp, /Spiral Review|Includes Review/i);
  assert.doesNotMatch(builtCurriculum, /Spiral Review:/i);
  assert.doesNotMatch(builtCurriculum, /prompt:\s*`Spiral Review/i);

  const geminiJs = fs.readFileSync(path.join(DIST_WEB, "js", "gemini.js"), "utf8");
  assert.match(geminiJs, /\/v1\/interactions/);
  assert.match(geminiJs, /gemini-helium/);
});

test("built app serves all key assets cleanly over HTTP on an ephemeral port", async () => {
  const server = createAppServer(DIST_WEB);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    for (const urlPath of ["/", "/version.json", "/js/app.js", "/common/phonetics.js", "/styles/main.css"]) {
      const res = await fetch(`${baseUrl}${urlPath}`);
      assert.equal(res.status, 200, `Expected 200 for ${urlPath}, got ${res.status}`);
      const body = await res.text();
      assert.ok(body.length > 0, `Empty response for ${urlPath}`);
      if (urlPath === "/version.json") {
        assert.equal(JSON.parse(body).version, "0.4.0");
      }
      if (urlPath === "/js/app.js") {
        assert.doesNotMatch(body, /__APP_VERSION__/, "Unreplaced __APP_VERSION__ token in dist/web/js/app.js");
        assert.doesNotMatch(body, /\.\.\/\.\.\/\.\.\/common\//, "Unrewritten common import in dist/web/js/app.js");
      }
    }
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
});
