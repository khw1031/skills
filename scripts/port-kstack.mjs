#!/usr/bin/env node
// Generates skills/kstack/ from upstream cursor/plugins pstack at the commit pinned in
// ports/kstack/upstream.lock.json. The output is plain Agent Skills for Claude Code and Codex.
// Never edit skills/kstack/ by hand: change ports/kstack/ or this script, then regenerate.
//
//   node scripts/port-kstack.mjs                 regenerate skills/kstack/ at the pinned commit
//   node scripts/port-kstack.mjs --check         fail if skills/kstack/ differs from a fresh render
//   node scripts/port-kstack.mjs --bump [ref]    move the pin to ref (default: main), regenerate,
//                                                and print what needs review

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, posix, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = join(ROOT, "ports", "kstack");
const LOCK = join(PORT, "upstream.lock.json");
const OUT = join(ROOT, "skills", "kstack");
const CACHE = join(ROOT, ".refs", ".cache", "cursor-plugins");
const COMMAND = "node scripts/port-kstack.mjs";
const UP_GENERATOR = "scripts/generate-pstack-harness-trees.mjs";
const UP_ADAPTER = "docs/harness/claude-code.md";
const COMPAT = "Claude Code and Codex. kstack port of pstack (cursor/plugins).";
const NOTE = "> kstack: pstack, made compatible with Claude Code and Codex. An unofficial port of cursor/plugins pstack (MIT, Lauren Tan).";
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LINK = /\]\(([^)\s]+)\)/g;

// Copied from upstream's generator. The lock records that file's hash so a TERMS change shows up on --bump.
const TERMS = [
  { key: "`Task`", re: /`Task`|\bTask (tool|subagent|call)/ },
  { key: "`AskQuestion`", re: /AskQuestion/ },
  { key: "todolist", re: /\btodo ?list\b/i },
  { key: "generalPurpose", re: /generalPurpose/ },
  { key: "poteto-agent", re: /poteto-agent/ },
  { key: "comment-sicko", re: /comment-sicko/ },
  { key: "`readonly: true`", re: /readonly: (true|false)|readonly\/Ask/ },
  { key: "`environment: \"cloud\"`", re: /environment: "(cloud|local)"/ },
  { key: "cloud_base_branch", re: /cloud_base_branch/ },
  { key: "`run_in_background: true`", re: /run_in_background/ },
  { key: "`resume`", re: /`resume`/ },
  { key: "`file_attachments`", re: /file_attachments/ },
  { key: "claude-", re: /\bclaude-[a-z]+-\d/ },
  { key: "grok-", re: /\bgrok-\d/ },
  { key: "gpt-", re: /\bgpt-\d/ },
  { key: "inherit-parent", re: /inherit-parent/ },
  { key: "pstack-models.mdc", re: /pstack-models\.mdc/ },
  { key: ".cursor/skills/", re: /\.cursor\/skills/ },
  { key: "~/.cursor/plugins/", re: /\.cursor\/plugins|\.cursor-plugin/ },
  { key: ".cursor/rules/", re: /\.cursor\/rules|always-applied rule/ },
  { key: "agent-transcripts", re: /agent-transcripts|\.cursor\/projects/ },
  { key: "Cursor-only features", re: /Bugbot|Cursor [Aa]utomation|cursor\.(sh|com)\/automations|[Cc]loud [Aa]gent|built-in PR tool/ },
];
const ROUTE_KEY = "Run another pstack skill";

const git = (...args) => execFileSync("git", ["-C", CACHE, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === ".DS_Store" || name === "node_modules") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function file(path) {
  return { bytes: readFileSync(path), executable: (statSync(path).mode & 0o111) !== 0 };
}

function ensureCache(repository) {
  if (!existsSync(join(CACHE, ".git"))) {
    mkdirSync(dirname(CACHE), { recursive: true });
    execFileSync("git", ["clone", "-q", "--filter=blob:none", "--no-checkout", repository, CACHE], { stdio: "inherit" });
  }
}

function hasCommit(commit) {
  try {
    git("cat-file", "-e", `${commit}^{commit}`);
    return true;
  } catch {
    return false;
  }
}

// Extracts pstack/ and upstream's generator at `commit` into a temp folder and returns that folder.
function checkout(lock) {
  ensureCache(lock.repository);
  if (!hasCommit(lock.commit)) git("fetch", "-q", "origin");
  const dir = join(tmpdir(), `port-kstack-${lock.commit}`);
  if (!existsSync(join(dir, lock.path, "plugin.json"))) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const tar = execFileSync("git", ["-C", CACHE, "archive", lock.commit, lock.path, UP_GENERATOR], { maxBuffer: 1 << 30 });
    execFileSync("tar", ["-x", "-C", dir], { input: tar });
  }
  return dir;
}

function render(lock) {
  const up = checkout(lock);
  const PSTACK = join(up, lock.path);
  const SKILLS = join(PSTACK, "skills");
  const config = readJson(join(PORT, "config.json"));
  const github = (kind, path) => `${lock.repository}/${kind}/${lock.commit}/${lock.path}/${path}`;
  const problems = [];

  const skills = readdirSync(SKILLS)
    .filter((name) => existsSync(join(SKILLS, name, "SKILL.md")))
    .filter((name) => !config.exclude.includes(name));

  // Upstream path (relative to pstack/) -> output path (relative to skills/kstack/).
  const map = new Map();
  for (const skill of skills) for (const path of walk(join(SKILLS, skill))) map.set(relative(PSTACK, path), relative(SKILLS, path));
  map.set("agents/poteto-agent.md", "poteto-mode/briefs/poteto-agent.md");
  map.set("agents/comment-sicko.md", "no-comments/briefs/comment-sicko.md");
  map.set("README.md", "poteto-help/README.md");
  for (const path of walk(join(PSTACK, "docs", "guide")).filter((path) => path.endsWith(".md"))) {
    map.set(relative(PSTACK, path), posix.join("poteto-help/guide", relative(join(PSTACK, "docs", "guide"), path)));
  }
  for (const agent of readdirSync(join(PSTACK, "agents"))) {
    if (!map.has(`agents/${agent}`)) problems.push(`upstream added agents/${agent}; map it to a brief in ${COMMAND}`);
  }
  for (const doc of readdirSync(join(PSTACK, "docs", "harness"))) {
    if (doc !== "claude-code.md") problems.push(`upstream added docs/harness/${doc}; decide whether the port needs it`);
  }

  // Wrapped skills get both adapters and a pointer line after their H1.
  // A sibling is named as **name**, **title** principle, `name`, `/name`, or a ../name/ link.
  const names = skills.join("|");
  const titles = skills.filter((name) => name.startsWith("principle-")).map((name) => name.slice("principle-".length)).join("|");
  const routes = new RegExp(`\\*\\*(${names})\\*\\*|\\*\\*(${titles})\\*\\* principle|\`/?(${names})\`|\\(\\.\\./(${names})/`, "g");
  const sibling = (match) => match[1] ?? (match[2] && `principle-${match[2]}`) ?? match[3] ?? match[4];
  const users = new Map();
  const wrapped = new Set();
  for (const skill of skills) {
    const used = new Set();
    for (const path of walk(join(SKILLS, skill)).filter((path) => path.endsWith(".md"))) {
      const text = readFileSync(path, "utf8");
      for (const term of TERMS) if (term.re.test(text)) used.add(term.key);
      if ([...text.matchAll(routes)].some((match) => sibling(match) !== skill)) used.add(ROUTE_KEY);
    }
    for (const key of used) users.set(key, [...(users.get(key) ?? []), skill]);
    if (used.size > 0) wrapped.add(skill);
  }
  for (const agent of ["no-comments", "poteto-mode", "poteto-help"]) if (skills.includes(agent)) wrapped.add(agent);

  const upAdapter = readFileSync(join(PSTACK, UP_ADAPTER), "utf8");
  const ccAdapter = `${upAdapter.trimEnd()}\n\n${readFileSync(join(PORT, "harness", "claude-code.overrides.md"), "utf8").trim()}\n`;
  const cxAdapter = readFileSync(join(PORT, "harness", "codex.md"), "utf8");
  for (const [key, using] of users) {
    if (!ccAdapter.includes(key)) problems.push(`Claude Code adapter has no row for ${key}, used by ${using.join(", ")}`);
    if (!cxAdapter.includes(key)) problems.push(`Codex adapter has no row for ${key}, used by ${using.join(", ")}`);
  }

  const files = new Map();
  for (const [from, to] of map) files.set(to, { ...file(join(PSTACK, from)), from });
  for (const skill of wrapped) {
    files.set(`${skill}/harness/claude-code.md`, { bytes: Buffer.from(ccAdapter), executable: false, from: UP_ADAPTER });
    files.set(`${skill}/harness/codex.md`, { bytes: Buffer.from(cxAdapter), executable: false, from: null });
  }

  const pointer =
    "Before you follow this skill, read the adapter for your harness once per session: " +
    "[the Claude Code adapter](harness/claude-code.md) in Claude Code, [the Codex adapter](harness/codex.md) in Codex. " +
    "They map the Cursor names in pstack skills.";
  for (const skill of skills) {
    const path = `${skill}/SKILL.md`;
    const entry = files.get(path);
    let text = entry.bytes.toString("utf8");
    const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
    if (!fm) {
      problems.push(`${path} has no frontmatter`);
      continue;
    }
    const name = fm[1].match(/^name:(.*)$/m)?.[1].trim().replace(/^(["'])(.*)\1$/, "$2");
    const description = fm[1].match(/^description:(.*)$/m)?.[1].trim() ?? "";
    if (name !== skill) problems.push(`${path} has name ${JSON.stringify(name ?? "")}, not its folder name`);
    if (!SKILL_NAME.test(skill) || skill.length > 64) problems.push(`${skill} is not a valid Agent Skills name`);
    if (!description || description.length > 1024) problems.push(`${path} description is empty or over 1024 characters`);
    if (/^(license|compatibility|metadata):/m.test(fm[1])) problems.push(`${path} already has license, compatibility, or metadata; merge them in ${COMMAND}`);
    const extra = `license: MIT\ncompatibility: ${COMPAT}\nmetadata:\n  collection: kstack\n  upstream: cursor/plugins/pstack\n  port: khw1031/skills`;
    text = text.replace(fm[0], `---\n${fm[1]}\n${extra}\n---\n`);
    // The kstack line, plus the adapter pointer for wrapped skills, goes after the H1, or after the frontmatter when there is none.
    const lines = wrapped.has(skill) ? `${NOTE}\n\n${pointer}` : NOTE;
    const head = `---\n${fm[1]}\n${extra}\n---\n`;
    text = /^# /m.test(text) ? text.replace(/^(# .*)\n+/m, `$1\n\n${lines}\n\n`) : text.replace(head, `${head}\n${lines}\n`);
    entry.bytes = Buffer.from(text);
    // Codex ignores disable-model-invocation. This sidecar hides the skill from Codex's catalog; `$name` still runs it.
    if (/^disable-model-invocation:\s*true\s*$/m.test(fm[1])) {
      if (files.has(`${skill}/agents/openai.yaml`)) problems.push(`${skill}/agents/openai.yaml exists upstream; merge the policy in ${COMMAND}`);
      files.set(`${skill}/agents/openai.yaml`, { bytes: Buffer.from("policy:\n  allow_implicit_invocation: false\n"), executable: false, from: null });
    }
  }

  for (const patch of config.patches) {
    const entry = files.get(patch.file);
    const text = entry?.bytes.toString("utf8") ?? "";
    const count = text.split(patch.find).length - 1;
    if (count !== 1) {
      problems.push(`patch for ${patch.file} matched ${count} times; upstream text moved, update ports/kstack/config.json`);
      continue;
    }
    entry.bytes = Buffer.from(text.replace(patch.find, patch.replace));
  }

  // Rewrite relative links: to the mapped output path, else to GitHub at the pinned commit.
  const upstreamTarget = (from, href) => {
    const target = href.replace(/[#?].*/, "");
    if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("/")) return undefined;
    const path = posix.normalize(posix.join(posix.dirname(from), target)).replace(/\/$/, "");
    return existsSync(join(PSTACK, path)) ? path : undefined;
  };
  for (const [to, entry] of files) {
    if (!to.endsWith(".md") || !entry.from) continue;
    const text = entry.bytes.toString("utf8").replace(LINK, (link, href) => {
      const target = upstreamTarget(entry.from, href);
      if (!target) return link;
      const suffix = href.slice(href.search(/[#?]|$/));
      const out = map.get(target) ?? (target === UP_ADAPTER ? `${to.split("/")[0]}/harness/claude-code.md` : undefined);
      if (out && files.has(out)) return `](${posix.relative(posix.dirname(to), out) || posix.basename(out)}${suffix})`;
      if (out === undefined && [...map.values()].some((value) => value.startsWith(`${target}/`))) return link;
      const kind = statSync(join(PSTACK, target)).isDirectory() ? "tree" : "blob";
      return `](${github(kind, target)}${suffix})`;
    });
    entry.bytes = Buffer.from(text);
  }

  // Every relative link in the output must land inside the output.
  for (const [to, entry] of files) {
    if (!to.endsWith(".md")) continue;
    for (const [, href] of entry.bytes.toString("utf8").matchAll(LINK)) {
      const target = href.replace(/[#?].*/, "");
      if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("/") || !/[./]/.test(target)) continue;
      const path = posix.normalize(posix.join(posix.dirname(to), target)).replace(/\/$/, "");
      const inside = !path.startsWith("..") && (files.has(path) || [...files.keys()].some((key) => key.startsWith(`${path}/`)));
      if (!inside && entry.from && upstreamTarget(entry.from, href) === undefined && !existsSync(join(PSTACK, posix.dirname(entry.from), target))) continue;
      if (!inside) problems.push(`${to} links to ${href}, which is not in skills/kstack`);
    }
  }

  const license = readFileSync(join(PSTACK, "LICENSE"));
  for (const skill of skills) if (!files.has(`${skill}/LICENSE`)) files.set(`${skill}/LICENSE`, { bytes: license, executable: false });
  files.set("LICENSE", { bytes: license, executable: false });
  files.set("README.md", { bytes: Buffer.from(readme(lock, skills.length, wrapped.size)), executable: false });

  return { files, problems, skills, wrapped, PSTACK, up };
}

function readme(lock, count, wrapped) {
  return `# kstack

kstack is pstack, made compatible with Claude Code and Codex: an unofficial plain Agent Skills port of [pstack](${lock.repository}/tree/main/${lock.path}) by Lauren Tan (MIT).
Generated from \`${lock.repository}\` at \`${lock.commit}\` (pstack ${lock.pluginVersion}, ${lock.date}). Do not edit this folder by hand.

- ${count} skills. ${wrapped} of them carry \`harness/claude-code.md\` and \`harness/codex.md\`, which map pstack's Cursor names.
- Invoke with \`/<name>\` in Claude Code and \`$<name>\` in Codex. There is no \`pstack:\` prefix.
- Start with \`setup-pstack\`, then \`poteto-mode\`. \`poteto-help\` holds the upstream README and guide.

Install all of them (the skills reference each other, so a partial install degrades):

\`\`\`bash
npx skills add https://github.com/khw1031/skills/tree/main/skills/kstack --skill '*' -a claude-code -a codex
\`\`\`

Regenerate with \`${COMMAND}\`. The porting guide is \`ports/kstack/PORTING.md\` in the source repository.
`;
}

function write(files) {
  rmSync(OUT, { recursive: true, force: true });
  for (const [path, { bytes, executable }] of files) {
    mkdirSync(dirname(join(OUT, path)), { recursive: true });
    writeFileSync(join(OUT, path), bytes);
    chmodSync(join(OUT, path), executable ? 0o755 : 0o644);
  }
}

function fail(problems) {
  for (const problem of problems) console.log(`FAIL ${problem}`);
  if (problems.length > 0) process.exit(1);
}

const args = process.argv.slice(2);
let lock = readJson(LOCK);

if (args[0] === "--bump") {
  const ref = args[1] ?? "main";
  ensureCache(lock.repository);
  git("fetch", "-q", "origin");
  const commit = git("rev-parse", `${/^[0-9a-f]{7,40}$/.test(ref) ? ref : `origin/${ref}`}^{commit}`);
  const old = lock;
  const next = { ...lock, commit, date: git("log", "-1", "--format=%cs", commit) };
  const up = checkout(next);
  next.pluginVersion = readJson(join(up, next.path, "plugin.json")).version;
  next.generatorSha256 = sha256(readFileSync(join(up, UP_GENERATOR)));
  next.adapterSha256 = sha256(readFileSync(join(up, next.path, UP_ADAPTER)));
  const { files, problems, skills } = render(next);
  const before = new Set(readdirSync(join(checkout(old), old.path, "skills")));
  const review = [];
  if (next.generatorSha256 !== old.generatorSha256) review.push(`upstream ${UP_GENERATOR} changed: compare its TERMS with this script`);
  if (next.adapterSha256 !== old.adapterSha256) review.push(`upstream ${UP_ADAPTER} changed: check ports/kstack/harness/*.md still agree`);
  for (const skill of skills) if (!before.has(skill)) review.push(`new skill: ${skill}`);
  for (const skill of before) if (!skills.includes(skill) && !readJson(join(PORT, "config.json")).exclude.includes(skill)) review.push(`removed skill: ${skill}`);
  for (const line of review) console.log(`REVIEW ${line}`);
  fail(problems);
  write(files);
  writeFileSync(LOCK, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`pstack ${old.pluginVersion} (${old.commit.slice(0, 12)}) -> ${next.pluginVersion} (${commit.slice(0, 12)})`);
  console.log(git("diff", "--stat", old.commit, commit, "--", next.path).split("\n").slice(-1)[0] || "no upstream changes under pstack/");
  process.exit(0);
}

const { files, problems, skills, wrapped } = render(lock);
fail(problems);

if (args.includes("--check")) {
  const onDisk = new Map(existsSync(OUT) ? walk(OUT).map((path) => [relative(OUT, path), file(path)]) : []);
  const drifted = [...new Set([...files.keys(), ...onDisk.keys()])].sort().filter((path) => {
    const [want, have] = [files.get(path), onDisk.get(path)];
    return !want || !have || !want.bytes.equals(have.bytes) || Boolean(want.executable) !== have.executable;
  });
  for (const path of drifted.slice(0, 20)) console.log(`skills/kstack/${path}`);
  if (drifted.length > 0) {
    console.log(`skills/kstack is out of date. Run \`${COMMAND}\`.`);
    process.exit(1);
  }
  console.log("skills/kstack is up to date.");
} else {
  write(files);
  console.log(`${skills.length} skills, ${wrapped.size} with adapters, pinned at ${lock.commit.slice(0, 12)}`);
}
