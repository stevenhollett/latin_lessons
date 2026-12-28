/**
 * Platform-agnostic CHANGELOG.md parser shared across platforms ($MULTI_PLATFORM_LAYOUT / $VERSION_CHANGELOG).
 * scripts/build.mjs injects the canonical root CHANGELOG.md at build time so there is zero source duplication.
 */

const RAW_CHANGELOG = "__CHANGELOG_MD__";

export function parseChangelog(markdown = RAW_CHANGELOG) {
  if (!markdown || markdown === "__CHANGELOG_MD__") return [];
  const entries = [];
  let current = null;

  for (const rawLine of String(markdown).split(/\r?\n/)) {
    const line = rawLine.trim();
    const headingMatch = line.match(
      /^##\s+\[?([0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?)\]?(?:\s*-\s*([0-9]{4}-[0-9]{2}-[0-9]{2}))?(?:\s*[—–-]\s*(.+))?$/
    );
    if (headingMatch) {
      current = {
        version: headingMatch[1],
        date: headingMatch[2] || "",
        title: headingMatch[3] ? headingMatch[3].trim() : "",
        items: [],
      };
      entries.push(current);
      continue;
    }
    if (current && line.startsWith("- ")) {
      current.items.push(line.slice(2).trim());
    }
  }

  return entries;
}

export function getChangelogEntries() {
  return parseChangelog(RAW_CHANGELOG);
}
