import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function copyDirTransformed(srcDir, destDir, transform) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirTransformed(srcPath, destPath, transform);
    } else if (entry.isFile()) {
      if (transform) {
        const result = transform(srcPath, destPath);
        if (result !== null) {
          fs.writeFileSync(destPath, result, "utf8");
          continue;
        }
      }
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function appendAssetVersionInHtml(html, version) {
  const encoded = encodeURIComponent(version);
  return html.replace(
    /\b(href|src)="(\.\/[^"?#]+\.(?:css|js))"/g,
    (_, attr, relUrl) => `${attr}="${relUrl}?v=${encoded}"`
  );
}

function appendModuleVersionInJs(code, version) {
  const encoded = encodeURIComponent(version);
  return code.replace(
    /(\bfrom\s+["'])(\.\.?\/[^"'?#]+\.js)(["'])/g,
    (_, prefix, spec, suffix) => `${prefix}${spec}?v=${encoded}${suffix}`
  );
}

export function build() {
  const version = fs.readFileSync(path.join(ROOT, "VERSION"), "utf8").trim();
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const changelogMd = fs.readFileSync(path.join(ROOT, "CHANGELOG.md"), "utf8");

  if (pkg.version !== version) {
    throw new Error(`Version mismatch: VERSION (${version}) !== package.json (${pkg.version})`);
  }

  const escapedVer = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!new RegExp(`^##\\s+\\[?${escapedVer}\\]?\\b`, "m").test(changelogMd)) {
    throw new Error(`CHANGELOG.md is missing an entry for version ${version}`);
  }

  const distWeb = path.join(ROOT, "dist", "web");
  fs.rmSync(distWeb, { recursive: true, force: true });
  fs.mkdirSync(distWeb, { recursive: true });

  // Copy platform-specific web files into dist/web/
  copyDirTransformed(path.join(ROOT, "platforms", "web"), distWeb, (srcPath) => {
    if (srcPath.endsWith(".html")) {
      let text = fs.readFileSync(srcPath, "utf8");
      text = text.replaceAll("../../../common/", "../common/");
      text = text.replaceAll("__APP_VERSION__", version);
      return appendAssetVersionInHtml(text, version);
    }
    if (srcPath.endsWith(".js")) {
      let text = fs.readFileSync(srcPath, "utf8");
      text = text.replaceAll("../../../common/", "../common/");
      text = text.replaceAll("__APP_VERSION__", version);
      return appendModuleVersionInJs(text, version);
    }
    return null;
  });

  // Copy shared core modules once into dist/web/common/ (no source duplication)
  copyDirTransformed(path.join(ROOT, "common"), path.join(distWeb, "common"), (srcPath) => {
    if (srcPath.endsWith(".js")) {
      let text = fs.readFileSync(srcPath, "utf8");
      text = text.replace('"__CHANGELOG_MD__"', () => JSON.stringify(changelogMd));
      return appendModuleVersionInJs(text, version);
    }
    return null;
  });

  // Publish canonical CHANGELOG.md alongside dist/web/
  fs.writeFileSync(path.join(distWeb, "CHANGELOG.md"), changelogMd, "utf8");

  // Emit HTTP-accessible version.json at deployed app root ($RELEASE_VERSION)
  fs.writeFileSync(
    path.join(distWeb, "version.json"),
    `${JSON.stringify({ version }, null, 2)}\n`,
    "utf8"
  );

  // Prevent GitHub Pages Jekyll processing so all ES modules serve cleanly
  fs.writeFileSync(path.join(distWeb, ".nojekyll"), "", "utf8");

  return { version, distWeb };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { version, distWeb } = build();
  console.log(`Built dist/web (v${version}) at ${distWeb}`);
}
