// common.mjs — shared utilities for the design-manager CLI.
// Node >= 18, stdlib only, ES modules. Offline: no network, no subprocess.

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Exit-code constants — the single source of truth for every subcommand.
export const EXIT = Object.freeze({
  OK: 0, // success
  USAGE: 1, // bad invocation / unknown subcommand
  VALIDATION: 2, // validation, refusal, integrity failure
  GATE: 3, // gate constraint or conflict
  ABSTAIN: 4, // low-confidence detection / insufficient evidence
});

// out / err — thin stdout/stderr line writers (keeps call sites terse).
export function out(s) {
  process.stdout.write(s + '\n');
}
export function err(s) {
  process.stderr.write(s + '\n');
}

// parseArgs — supports `--key value`, boolean `--flag`, and repeated
// `--option a --option b` collected into arrays. A bare (non `--`) token is
// pushed onto `_` (positionals). Repeated keys always become arrays; a single
// occurrence stays a scalar. `knownFlags` lists keys that never take a value.
export function parseArgs(argv, knownFlags = []) {
  const flags = new Set(knownFlags);
  const out = { _: [] };
  const bump = (key, value) => {
    if (key in out) {
      if (Array.isArray(out[key])) out[key].push(value);
      else out[key] = [out[key], value];
    } else {
      out[key] = value;
    }
  };
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (tok === '--') {
      // Everything after `--` is a positional.
      for (let j = i + 1; j < argv.length; j++) out._.push(argv[j]);
      break;
    }
    if (tok.startsWith('--')) {
      let key = tok.slice(2);
      let inlineValue;
      const eq = key.indexOf('=');
      if (eq !== -1) {
        inlineValue = key.slice(eq + 1);
        key = key.slice(0, eq);
      }
      if (inlineValue !== undefined) {
        bump(key, inlineValue);
      } else if (flags.has(key)) {
        bump(key, true);
      } else {
        const next = argv[i + 1];
        if (next === undefined || next.startsWith('--')) {
          // No value follows — treat as a boolean flag.
          bump(key, true);
        } else {
          bump(key, next);
          i++;
        }
      }
    } else {
      out._.push(tok);
    }
  }
  return out;
}

// resolveTarget — returns an absolute path and refuses a missing directory.
export function resolveTarget(target, { mustExist = true } = {}) {
  const abs = path.resolve(target ?? '.');
  if (mustExist) {
    let stat;
    try {
      stat = fs.statSync(abs);
    } catch {
      throw new Error(`target directory does not exist: ${abs}`);
    }
    if (!stat.isDirectory()) {
      throw new Error(`target is not a directory: ${abs}`);
    }
  }
  return abs;
}

// atomicWrite — write to a sibling tmp file then rename into place. Creates
// the parent directory tree first. Cleans up the tmp file on failure so no
// `.tmp` residue is left behind.
export function atomicWrite(filePath, contents) {
  const abs = path.resolve(filePath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const tmp = `${abs}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmp, contents);
    fs.renameSync(tmp, abs);
  } catch (err) {
    try {
      fs.rmSync(tmp, { force: true });
    } catch {
      /* ignore cleanup failure */
    }
    throw err;
  }
  return abs;
}

// sha256 — hex digest of a string (or Buffer).
export function sha256(input) {
  return createHash('sha256').update(input).digest('hex');
}

// readJsonSafe — parse JSON at path, returning `fallback` when the file is
// absent or unparseable. Never throws for a missing/broken file.
export function readJsonSafe(filePath, fallback = null) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

// readTextSafe — read a file as utf8, returning `fallback` (default '') when
// the file is absent or unreadable. Pass `null` when a caller needs to
// distinguish "missing" from an empty file.
export function readTextSafe(filePath, fallback = '') {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return fallback;
  }
}

// wikiDir — the absolute design-wiki directory for a (resolved) target root.
export function wikiDir(target) {
  return path.join(path.resolve(target), 'design-wiki');
}

// loadDecisions — every parseable decision record under <wikiDir>/decisions/,
// sorted by directory name (which is `NNN-<topic>`, i.e. seq order). Each
// record's `id` is filled in from its directory name when the file omits it.
export function loadDecisions(wikiDirPath) {
  const dir = path.join(wikiDirPath, 'decisions');
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const ids = entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .filter((name) => fs.existsSync(path.join(dir, name, 'decision.json')))
    .sort();
  const recs = [];
  for (const id of ids) {
    const rec = readJsonSafe(path.join(dir, id, 'decision.json'), null);
    if (rec) {
      if (rec.id == null) rec.id = id;
      recs.push(rec);
    }
  }
  return recs;
}

// renderTemplate — replace every {{key}} token with its string value (all
// occurrences). A null/undefined value renders as the empty string.
export function renderTemplate(str, values) {
  let s = str;
  for (const [k, v] of Object.entries(values)) {
    s = s.split(`{{${k}}}`).join(v == null ? '' : String(v));
  }
  return s;
}

// miniYamlList — extract a simple YAML sequence under a top-level key, e.g.
// the `packages:` list of pnpm-workspace.yaml. Handles `- 'x'`, `- "x"`, and
// `- x`. Only single-level block sequences are supported (enough for the
// workspace globs we read). Returns [] when the key is absent.
export function miniYamlList(text, key = 'packages') {
  const lines = String(text).split(/\r?\n/);
  const items = [];
  let inBlock = false;
  let blockIndent = 0;
  const keyRe = new RegExp(`^(\\s*)${key}\\s*:\\s*(.*)$`);
  for (const line of lines) {
    if (!inBlock) {
      const m = line.match(keyRe);
      if (m) {
        const inline = m[2].trim();
        if (inline.startsWith('[')) {
          // Flow sequence on one line: packages: ['a/*', "b"]
          const inner = inline.replace(/^\[/, '').replace(/\]\s*$/, '');
          for (const part of inner.split(',')) {
            const v = unquote(part.trim());
            if (v) items.push(v);
          }
          return items;
        }
        inBlock = true;
        blockIndent = m[1].length;
      }
      continue;
    }
    if (line.trim() === '' || line.trim().startsWith('#')) continue;
    const indent = line.length - line.trimStart().length;
    const trimmed = line.trim();
    if (trimmed.startsWith('- ') || trimmed === '-') {
      if (indent <= blockIndent) {
        // A dash at or left of the key column is not part of this block.
        break;
      }
      const v = unquote(trimmed.replace(/^-\s*/, '').trim());
      if (v) items.push(v);
    } else {
      // A non-dash line at the same or shallower indent ends the block.
      if (indent <= blockIndent) break;
    }
  }
  return items;
}

function unquote(s) {
  if (s.length >= 2) {
    const a = s[0];
    const b = s[s.length - 1];
    if ((a === '"' && b === '"') || (a === "'" && b === "'")) {
      return s.slice(1, -1);
    }
  }
  return s;
}

// assertRelative — guard that keeps recorded paths free of absolute paths, so
// nothing machine-specific leaks into design-wiki/ artifacts. Throws on an
// absolute path (POSIX `/...` or Windows `C:\...`).
export function assertRelative(p, label = 'path') {
  const s = String(p);
  if (path.isAbsolute(s) || /^[A-Za-z]:[\\/]/.test(s)) {
    throw new Error(`${label} must be relative, got absolute: ${s}`);
  }
  return s;
}

// relFrom — express `to` relative to `base`, validating the result is not
// absolute. Use when recording a path inside a wiki record.
export function relFrom(base, to) {
  return assertRelative(path.relative(base, to));
}

// nowIso — current time as an ISO-8601 string.
export function nowIso() {
  return new Date().toISOString();
}

// skillDir — the design-manager skill root, resolved through symlinks so the
// installed `~/.claude/skills/design-manager -> <sot>` adapter finds its
// bundled assets. `fromUrl` is import.meta.url of the calling module.
export function skillDir(fromUrl) {
  const here = fs.realpathSync(fileURLToPath(fromUrl));
  // fromUrl lives in scripts/ or scripts/lib/. Walk up to the dir holding
  // SKILL.md.
  let dir = path.dirname(here);
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(dir, 'SKILL.md'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  // Fallback: two levels up from scripts/lib.
  return path.resolve(path.dirname(here), '..', '..');
}

// assetPath — resolve a path under the skill dir (assets/, references/, ...),
// symlink-safe. `fromUrl` is import.meta.url of the caller.
export function assetPath(fromUrl, ...segments) {
  return path.join(skillDir(fromUrl), ...segments);
}
