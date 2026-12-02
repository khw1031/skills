#!/usr/bin/env node
// Re-applies local overrides to globally installed third-party skills after `npx skills` installs or updates them.
// `npx skills update` replaces a skill folder whole when upstream changes, which drops local edits, so the
// overrides live in skill-overrides.json and this script puts them back.
//
//   node scripts/skill-overrides.mjs            apply overrides to ~/.agents/skills
//   node scripts/skill-overrides.mjs update     run `npx skills update -g -y`, then apply
//   node scripts/skill-overrides.mjs --check    exit 1 if any override is missing
//
// Overrides per skill:
//   manualOnly: true   Claude Code: `disable-model-invocation: true` in SKILL.md frontmatter.
//                      Codex (ignores that key): agents/openai.yaml with `policy.allow_implicit_invocation: false`.
//                      Both still run the skill when the user names it (/name, $name).

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS = join(homedir(), ".agents", "skills");
const overrides = JSON.parse(readFileSync(join(ROOT, "skill-overrides.json"), "utf8"));
const POLICY = "policy:\n  allow_implicit_invocation: false\n";

function manualOnly(dir) {
  const changes = [];
  const skillFile = join(dir, "SKILL.md");
  const text = readFileSync(skillFile, "utf8");
  const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) throw new Error(`${skillFile} has no frontmatter`);
  if (!/^disable-model-invocation:\s*true\s*$/m.test(fm[1])) {
    const body = fm[1].replace(/^disable-model-invocation:.*\n?/m, "").replace(/\n$/, "");
    changes.push({ path: skillFile, bytes: text.replace(fm[0], `---\n${body}\ndisable-model-invocation: true\n---\n`) });
  }
  const yamlFile = join(dir, "agents", "openai.yaml");
  const yaml = existsSync(yamlFile) ? readFileSync(yamlFile, "utf8") : "";
  if (!/allow_implicit_invocation:\s*false/.test(yaml)) {
    if (/^policy:/m.test(yaml)) throw new Error(`${yamlFile} already has a policy block; merge allow_implicit_invocation: false by hand`);
    changes.push({ path: yamlFile, bytes: `${yaml}${yaml && !yaml.endsWith("\n") ? "\n" : ""}${POLICY}` });
  }
  return changes;
}

const [command] = process.argv.slice(2);
if (command === "update") {
  execFileSync("npx", ["-y", "skills@latest", "update", "-g", "-y"], { stdio: "inherit", env: { ...process.env, DISABLE_TELEMETRY: "1", DO_NOT_TRACK: "1" } });
}

let missing = 0;
for (const [skill, options] of Object.entries(overrides)) {
  const dir = join(SKILLS, skill);
  if (!existsSync(join(dir, "SKILL.md"))) {
    console.log(`SKIP ${skill}: not installed in ${SKILLS}`);
    continue;
  }
  const changes = options.manualOnly ? manualOnly(dir) : [];
  if (changes.length === 0) {
    console.log(`OK   ${skill}`);
    continue;
  }
  missing++;
  if (command === "--check") {
    for (const { path } of changes) console.log(`MISSING ${skill}: ${path}`);
    continue;
  }
  for (const { path, bytes } of changes) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes);
    console.log(`SET  ${skill}: ${path}`);
  }
}
if (command === "--check" && missing > 0) process.exit(1);
