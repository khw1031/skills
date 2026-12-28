// wiki.mjs — design-wiki decision ledger subcommands for the design-manager CLI.
// Node >= 18, stdlib only, ES modules. Offline: no network, no subprocess.
//
// Owns the decision ledger under <target>/design-wiki/: wiki-init, wiki-status,
// wiki-gate, ref-add, wiki-propose, wiki-decide, wiki-audit. Records are
// append-only; a decided decision.json is immutable except the single
// supersession transition. No absolute path, secret or PII is ever written into
// a design-wiki artifact.

import fs from 'node:fs';
import path from 'node:path';

import {
  EXIT,
  atomicWrite,
  sha256,
  readJsonSafe,
  readTextSafe,
  assertRelative,
  nowIso,
  resolveTarget,
  assetPath,
  wikiDir as wikiDirOf,
  loadDecisions,
  renderTemplate,
  out,
  err,
} from './common.mjs';

// ---------------------------------------------------------------------------
// small helpers
// ---------------------------------------------------------------------------

// toArray — normalize parseArgs output (scalar | array | undefined) to array.
function toArray(x) {
  if (x === undefined || x === null || x === true) return [];
  return Array.isArray(x) ? x : [x];
}

// OPTION_ID — option ids are lowercase kebab tokens (a..f, or an enum token
// such as in-app-module). They become options/<id>.html and compare-page links.
const OPTION_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// pad3 — zero-pad a sequence number to 3 digits for a decision id / ref id.
function pad3(n) {
  return String(n).padStart(3, '0');
}

// canonicalize — recursively sort object keys so a record hashes stably
// regardless of file formatting or key insertion order.
function canonicalize(v) {
  if (Array.isArray(v)) return v.map(canonicalize);
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).sort()) o[k] = canonicalize(v[k]);
    return o;
  }
  return v;
}

// recordHash — sha256 over the immutable fields of a decision record. Excludes
// recordSha256 (the slot being filled) and the two fields the one allowed
// supersession transition may mutate (status, supersededBy).
function recordHash(rec) {
  const { recordSha256, status, supersededBy, ...immutable } = rec;
  return sha256(JSON.stringify(canonicalize(immutable)));
}

// resolveWiki — the target root and its absolute design-wiki dir.
function resolveWiki(args) {
  const target = resolveTarget(args.target);
  return { target, wikiDir: wikiDirOf(target) };
}

// rulesFile — { path, lines } for design-wiki/rules.md, or null when absent.
// The path is relative to the target root.
function rulesFile(wikiDir) {
  const text = readTextSafe(path.join(wikiDir, 'rules.md'), null);
  if (text === null) return null;
  const lines = text === '' ? 0 : text.replace(/\n$/, '').split('\n').length;
  return { path: 'design-wiki/rules.md', lines };
}

function rulesLine(rules) {
  return `read ${rules.path} (${rules.lines} line(s)) and follow it before building.`;
}

function decisionsDir(wikiDir) {
  return path.join(wikiDir, 'decisions');
}

// loadDecision — parse one decision.json, or null when absent/broken.
function loadDecision(wikiDir, id) {
  return readJsonSafe(path.join(decisionsDir(wikiDir), id, 'decision.json'), null);
}

// nextSeq — one past the highest recorded seq (1 when no decisions exist).
function nextSeq(wikiDir) {
  let max = 0;
  for (const rec of loadDecisions(wikiDir)) {
    if (typeof rec.seq === 'number' && rec.seq > max) max = rec.seq;
  }
  return max + 1;
}

// writeWikiJson — (re)generate the derived wiki.json index. Preserves the
// original project name and createdAt when a prior index exists.
function writeWikiJson(wikiDir, target) {
  const prior = readJsonSafe(path.join(wikiDir, 'wiki.json'), null);
  const decisions = loadDecisions(wikiDir)
    .sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0))
    .map((r) => ({
      id: r.id,
      topic: r.topic,
      status: r.status,
      chosen: r.chosen ?? null,
      decidedAt: r.decidedAt ?? null,
    }));
  const index = {
    schemaVersion: 1,
    project: prior?.project ?? path.basename(target),
    createdAt: prior?.createdAt ?? nowIso(),
    decisions,
  };
  atomicWrite(path.join(wikiDir, 'wiki.json'), JSON.stringify(index, null, 2) + '\n');
  return index;
}

// htmlTitle — best-effort <title> extraction for a copied wireframe.
function htmlTitle(html) {
  const m = /<title>([\s\S]*?)<\/title>/i.exec(html);
  return m ? m[1].trim() : null;
}

// segShare — true when two dotted paths share a segment-aligned prefix (either
// is a prefix of the other), e.g. "tokens.color" vs "tokens" → true.
function segShare(a, b) {
  const as = String(a).split('.');
  const bs = String(b).split('.');
  const n = Math.min(as.length, bs.length);
  if (n === 0) return false;
  for (let i = 0; i < n; i++) {
    if (as[i] !== bs[i]) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// wiki-init
// ---------------------------------------------------------------------------

export async function wikiInit(args) {
  const { target, wikiDir } = resolveWiki(args);
  const wikiJson = path.join(wikiDir, 'wiki.json');
  const refs = path.join(wikiDir, 'references.jsonl');
  const decDir = decisionsDir(wikiDir);

  if (!args.write) {
    out('[dry-run] would initialize design-wiki (pass --write to create):');
    out('  ' + path.relative(target, wikiJson));
    out('  ' + path.relative(target, refs) + ' (empty)');
    out('  ' + path.relative(target, decDir) + '/');
    return EXIT.OK;
  }

  fs.mkdirSync(decDir, { recursive: true });
  if (!fs.existsSync(refs)) atomicWrite(refs, '');
  writeWikiJson(wikiDir, target);
  out('design-wiki initialized at ' + path.relative(target, wikiDir) + '/');
  return EXIT.OK;
}

// ---------------------------------------------------------------------------
// wiki-status
// ---------------------------------------------------------------------------

export async function wikiStatus(args) {
  const { wikiDir } = resolveWiki(args);
  const recs = loadDecisions(wikiDir).sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
  const rows = recs.map((r) => ({
    id: r.id,
    topic: r.topic,
    status: r.status,
    chosen: r.chosen ?? null,
  }));

  if (args.json) {
    out(JSON.stringify({ decisions: rows }, null, 2));
    return EXIT.OK;
  }

  if (rows.length === 0) {
    out('no decisions recorded.');
    return EXIT.OK;
  }
  out(`${rows.length} decision(s):`);
  for (const r of rows) {
    out(`  ${r.id}  [${r.status}]  topic=${r.topic}  chosen=${r.chosen ?? '-'}`);
  }
  return EXIT.OK;
}

// ---------------------------------------------------------------------------
// wiki-gate
// ---------------------------------------------------------------------------

export async function wikiGate(args) {
  const topic = args.topic;
  if (!topic || topic === true) {
    err('wiki-gate requires --topic TOPIC');
    return EXIT.USAGE;
  }
  const scopes = toArray(args.scope).map(String);
  const { wikiDir } = resolveWiki(args);

  const constraints = loadDecisions(wikiDir).filter((r) => {
    if (r.status !== 'decided') return false;
    if (r.topic === topic) return true;
    const recScopes = toArray(r.scope).map(String);
    return recScopes.some((sc) => scopes.some((s) => segShare(sc, s)));
  });

  // rules.md holds what the user corrected before. Point at it; never gate on it.
  const rules = rulesFile(wikiDir);
  const extra = rules ? { rules } : {};

  if (constraints.length === 0) {
    if (args.json) out(JSON.stringify({ topic, scopes, constraints: [], ...extra }, null, 2));
    else {
      out(`no constraints for topic=${topic}.`);
      if (rules) out(rulesLine(rules));
    }
    return EXIT.OK;
  }

  const payload = constraints.map((r) => ({
    id: r.id,
    topic: r.topic,
    scope: toArray(r.scope),
    chosen: r.chosen ?? null,
    reason: r.reason ?? null,
    decidedAt: r.decidedAt ?? null,
  }));
  if (args.json) {
    out(JSON.stringify({ topic, scopes, constraints: payload, ...extra }, null, 2));
  } else {
    out(JSON.stringify({ topic, scopes, constraints: payload }));
    out(`${constraints.length} active constraint(s) — comply and cite, or --supersedes:`);
    for (const r of payload) {
      out(`  ${r.id}: topic=${r.topic} chose "${r.chosen}" — ${r.reason ?? '(no reason)'}`);
    }
    if (rules) out(rulesLine(rules));
  }
  return EXIT.GATE;
}

// ---------------------------------------------------------------------------
// ref-add
// ---------------------------------------------------------------------------

export async function refAdd(args) {
  const url = args.url;
  const interpretation = args.interpretation;
  if (!url || url === true) {
    err('ref-add requires --url URL');
    return EXIT.USAGE;
  }
  if (!interpretation || interpretation === true) {
    err('ref-add requires --interpretation TEXT');
    return EXIT.USAGE;
  }
  const { wikiDir } = resolveWiki(args);
  const license = args.license && args.license !== true ? String(args.license) : 'unknown';

  // asset is permitted only with an explicit, non-restricted license.
  let asset = null;
  if (args.asset && args.asset !== true) {
    if (license === 'metadata-only' || license === 'unknown') {
      err(`ref-add refused: --asset requires an explicit license (got "${license}").`);
      return EXIT.VALIDATION;
    }
    asset = assertRelative(
      path.posix.join('references/assets', path.basename(String(args.asset))),
      'asset',
    );
  }

  const refsPath = path.join(wikiDir, 'references.jsonl');
  const existing = readTextSafe(refsPath, '');
  const count = existing.split('\n').filter((l) => l.trim() !== '').length;

  const record = {
    id: `ref-${pad3(count + 1)}`,
    url: String(url),
    title: args.title && args.title !== true ? String(args.title) : null,
    interpretation: String(interpretation),
    tags: toArray(args.tag).map(String),
    license,
    asset,
    capturedAt: nowIso(),
  };
  const line = JSON.stringify(record);

  if (!args.write) {
    out('[dry-run] would append to references.jsonl:');
    out('  ' + line);
    return EXIT.OK;
  }

  const next = existing.length === 0 || existing.endsWith('\n') ? existing : existing + '\n';
  atomicWrite(refsPath, next + line + '\n');
  out('appended ' + record.id + ' to references.jsonl');
  return EXIT.OK;
}

// ---------------------------------------------------------------------------
// wiki-propose
// ---------------------------------------------------------------------------

export async function wikiPropose(args) {
  const topic = args.topic;
  const question = args.question;
  if (!topic || topic === true) {
    err('wiki-propose requires --topic TOPIC');
    return EXIT.USAGE;
  }
  if (!question || question === true) {
    err('wiki-propose requires --question Q');
    return EXIT.USAGE;
  }
  const { target, wikiDir } = resolveWiki(args);

  // Parse repeated --option a=FILE into [{ id, file }].
  const rawOpts = toArray(args.option).map(String);
  const parsed = [];
  for (const raw of rawOpts) {
    const eq = raw.indexOf('=');
    if (eq === -1) {
      err(`wiki-propose: --option must be "id=FILE", got "${raw}"`);
      return EXIT.VALIDATION;
    }
    parsed.push({ id: raw.slice(0, eq).trim(), file: raw.slice(eq + 1).trim() });
  }
  // The script floor is 2: an enumerated topic may have only 2-3 real values.
  // When and how many options to show is a procedure rule (proposal-procedure.md).
  if (parsed.length < 2) {
    err('wiki-propose requires at least 2 options (--option a=FILE --option b=FILE).');
    return EXIT.VALIDATION;
  }
  // Option ids become file names (options/<id>.html) and compare-page links.
  const seenIds = new Set();
  for (const p of parsed) {
    if (!OPTION_ID.test(p.id)) {
      err(`wiki-propose: option id must be lowercase kebab (a, b, in-app-module), got "${p.id}"`);
      return EXIT.VALIDATION;
    }
    if (seenIds.has(p.id)) {
      err(`wiki-propose: duplicate option id "${p.id}"`);
      return EXIT.VALIDATION;
    }
    seenIds.add(p.id);
  }

  const supersedes = args.supersedes && args.supersedes !== true ? String(args.supersedes) : null;

  // Narrowing round: --narrows names the still-proposed wide round on the same
  // topic, --picked the option(s) the human picked or mixed there. The wide
  // round is never decided, so nothing is applicable between the two rounds.
  const narrowsId = args.narrows && args.narrows !== true ? String(args.narrows) : null;
  const picked = toArray(args.picked).map(String);
  const narrowNote = args['narrow-note'] && args['narrow-note'] !== true ? String(args['narrow-note']) : null;
  let narrows = null;
  if (!narrowsId && (picked.length || narrowNote)) {
    err('wiki-propose: --picked / --narrow-note require --narrows ID');
    return EXIT.USAGE;
  }
  if (narrowsId) {
    const wide = loadDecision(wikiDir, narrowsId);
    if (!wide) {
      err(`wiki-propose: --narrows target not found: ${narrowsId}`);
      return EXIT.VALIDATION;
    }
    if (wide.status !== 'proposed') {
      err(`wiki-propose: --narrows target ${narrowsId} is ${wide.status}; only a proposed wide round can be narrowed.`);
      return EXIT.VALIDATION;
    }
    if (wide.topic !== topic) {
      err(`wiki-propose: --narrows target ${narrowsId} is topic "${wide.topic}", not "${topic}".`);
      return EXIT.VALIDATION;
    }
    if (picked.length === 0) {
      err('wiki-propose: --narrows requires at least one --picked ID (the human\'s pick in the wide round).');
      return EXIT.USAGE;
    }
    const wideIds = new Set((wide.options ?? []).map((o) => o.id));
    const unknown = picked.filter((p) => !wideIds.has(p));
    if (unknown.length) {
      err(`wiki-propose: --picked ${unknown.join(', ')} not an option of ${narrowsId}.`);
      return EXIT.VALIDATION;
    }
    narrows = { decision: narrowsId, picked: [...new Set(picked)], note: narrowNote };
  }

  // Gate: an active decided record on this topic blocks proposing without --supersedes.
  const activeDecided = loadDecisions(wikiDir).find(
    (r) => r.topic === topic && r.status === 'decided',
  );
  if (activeDecided && !supersedes) {
    err(
      `wiki-propose blocked: topic "${topic}" already decided by ${activeDecided.id}. ` +
        'Comply with it or pass --supersedes ' + activeDecided.id + '.',
    );
    return EXIT.GATE;
  }

  const seq = nextSeq(wikiDir);
  const id = `${pad3(seq)}-${topic}`;
  const decDir = path.join(decisionsDir(wikiDir), id);
  const scopes = toArray(args.scope).map(String);

  // Read + hash each source wireframe (offline files).
  const options = [];
  for (const p of parsed) {
    let content;
    try {
      content = fs.readFileSync(path.resolve(p.file), 'utf8');
    } catch {
      err(`wiki-propose: cannot read option "${p.id}" wireframe: ${p.file}`);
      return EXIT.VALIDATION;
    }
    options.push({
      id: p.id,
      title: htmlTitle(content) ?? `option ${p.id}`,
      wireframe: assertRelative(path.posix.join('options', `${p.id}.html`), 'wireframe'),
      wireframeSha256: sha256(content),
      summary: '',
      agentAssessment: '',
      references: [],
      _content: content,
    });
  }

  if (!args.write) {
    out('[dry-run] would propose ' + id + ' (status proposed)' +
      (narrows ? `, narrowing ${narrows.decision} (picked ${narrows.picked.join(', ')})` : '') + ':');
    for (const o of options) {
      out(`  ${path.relative(target, path.join(decDir, o.wireframe))}  sha256=${o.wireframeSha256.slice(0, 12)}…`);
    }
    return EXIT.OK;
  }

  for (const o of options) {
    atomicWrite(path.join(decDir, o.wireframe), o._content);
    delete o._content;
  }

  const record = {
    schemaVersion: 1,
    id,
    seq,
    topic: String(topic),
    scope: scopes,
    question: String(question),
    status: 'proposed',
    options,
    recommendation: { option: null, reasons: [] },
    chosen: null,
    reason: null,
    reasonStatus: null,
    actor: null,
    proposedAt: nowIso(),
    decidedAt: null,
    supersedes,
    supersededBy: null,
    narrows,
    provenance: {
      designInputs: [],
      references: [supersedes, narrows?.decision].filter(Boolean),
    },
    recordSha256: '',
  };
  atomicWrite(path.join(decDir, 'decision.json'), JSON.stringify(record, null, 2) + '\n');
  writeWikiJson(wikiDir, target);
  out(`proposed ${id} with ${options.length} options.` + (narrows ? ` narrows ${narrows.decision} (picked ${narrows.picked.join(', ')}).` : ''));
  out(`next: wiki-view --write, then open design-wiki/decisions/${id}/compare.html to compare side by side.`);
  return EXIT.OK;
}

// ---------------------------------------------------------------------------
// wiki-decide
// ---------------------------------------------------------------------------

// optionsMarkdown — bullet list of every option title for the README.
function optionsMarkdown(rec) {
  return rec.options
    .map((o) => `- ${o.id}: ${o.title}${o.id === rec.chosen ? ' (선택됨)' : ''}`)
    .join('\n');
}

export async function wikiDecide(args) {
  const id = args.decision;
  const chosen = args.chosen;
  if (!id || id === true) {
    err('wiki-decide requires --decision ID');
    return EXIT.USAGE;
  }
  if (!chosen || chosen === true) {
    err('wiki-decide requires --chosen a');
    return EXIT.USAGE;
  }
  const { target, wikiDir } = resolveWiki(args);

  const rec = loadDecision(wikiDir, String(id));
  if (!rec) {
    err(`wiki-decide: no such decision: ${id}`);
    return EXIT.VALIDATION;
  }

  // Refusals (all EXIT.VALIDATION per the ledger contract).
  const reason = args.reason;
  if (!reason || reason === true) {
    err('wiki-decide refused: --reason is required (no decision without a stated reason).');
    return EXIT.VALIDATION;
  }
  const actor = args.actor;
  if (!actor || actor === true || !/^human:/.test(String(actor))) {
    err('wiki-decide refused: --actor must match human:<label>.');
    return EXIT.VALIDATION;
  }
  if (!Array.isArray(rec.options) || rec.options.length < 2) {
    err('wiki-decide refused: decision has fewer than 2 options.');
    return EXIT.VALIDATION;
  }
  if (!rec.options.some((o) => o.id === String(chosen))) {
    err(`wiki-decide refused: chosen "${chosen}" is not an option of ${id}.`);
    return EXIT.VALIDATION;
  }
  // A wide round that a narrowing round already refines is not decided itself;
  // the decision belongs to the narrowing round.
  const narrower = loadDecisions(wikiDir).find((r) => r.narrows && r.narrows.decision === String(id));
  if (narrower) {
    err(`wiki-decide refused: ${id} is a wide round narrowed by ${narrower.id}; decide ${narrower.id} instead.`);
    return EXIT.VALIDATION;
  }

  // Integrity: every option wireframe file must still match its recorded sha.
  const decDir = path.join(decisionsDir(wikiDir), String(id));
  for (const o of rec.options) {
    let content;
    try {
      content = fs.readFileSync(path.join(decDir, o.wireframe), 'utf8');
    } catch {
      err(`wiki-decide refused: missing wireframe for option ${o.id}: ${o.wireframe}`);
      return EXIT.VALIDATION;
    }
    if (sha256(content) !== o.wireframeSha256) {
      err(`wiki-decide refused: wireframe sha mismatch for option ${o.id}.`);
      return EXIT.VALIDATION;
    }
  }

  const reasonStatus = args['reason-status'] === 'human-stated' ? 'human-stated' : 'human-confirmed';
  const decidedAt = nowIso();

  // Build the finalized decided record, then fill recordSha256 over immutables.
  const decided = {
    ...rec,
    status: 'decided',
    chosen: String(chosen),
    reason: String(reason),
    reasonStatus,
    actor: String(actor),
    decidedAt,
    recordSha256: '',
  };
  decided.recordSha256 = recordHash(decided);

  // Supersession target (if any) — the one permitted mutation of a prior record.
  let target2 = null;
  if (rec.supersedes) {
    const prev = loadDecision(wikiDir, String(rec.supersedes));
    if (!prev) {
      err(`wiki-decide refused: --supersedes target ${rec.supersedes} not found.`);
      return EXIT.VALIDATION;
    }
    target2 = { ...prev, status: 'superseded', supersededBy: String(id) };
  }

  if (!args.write) {
    out(`[dry-run] would decide ${id}: chosen=${chosen}, actor=${actor}`);
    out('  recordSha256=' + decided.recordSha256);
    if (target2) out(`  would mark ${target2.id} superseded (supersededBy=${id})`);
    return EXIT.OK;
  }

  atomicWrite(path.join(decDir, 'decision.json'), JSON.stringify(decided, null, 2) + '\n');

  // Render human-readable README.
  const tpl = fs.readFileSync(
    assetPath(import.meta.url, 'assets', 'templates', 'decision.README.template.md'),
    'utf8',
  );
  const readme = renderTemplate(tpl, {
    question: decided.question,
    options: optionsMarkdown(decided),
    chosen: decided.chosen,
    reason: decided.reason,
    actor: decided.actor,
    decidedAt: decided.decidedAt,
    supersedes: decided.supersedes ?? '(none)',
    narrows: decided.narrows
      ? `${decided.narrows.decision}에서 ${decided.narrows.picked.join(', ')} 선택` +
        (decided.narrows.note ? ` — ${decided.narrows.note}` : '')
      : '(none)',
  });
  atomicWrite(path.join(decDir, 'README.md'), readme);

  if (target2) {
    atomicWrite(
      path.join(decisionsDir(wikiDir), target2.id, 'decision.json'),
      JSON.stringify(target2, null, 2) + '\n',
    );
  }

  writeWikiJson(wikiDir, target);
  out(`decided ${id}: chosen=${chosen}.` + (target2 ? ` superseded ${target2.id}.` : ''));
  return EXIT.OK;
}

// ---------------------------------------------------------------------------
// wiki-audit
// ---------------------------------------------------------------------------

export async function wikiAudit(args) {
  const { wikiDir } = resolveWiki(args);
  const recs = loadDecisions(wikiDir);
  const problems = [];

  for (const rec of recs) {
    // Only records that carry a recordSha256 (decided / superseded) are hashed.
    if (!rec.recordSha256) continue;

    const expected = recordHash(rec);
    if (expected !== rec.recordSha256) {
      problems.push({ id: rec.id, kind: 'recordSha256', expected, found: rec.recordSha256 });
    }

    const decDir = path.join(decisionsDir(wikiDir), rec.id);
    for (const o of rec.options ?? []) {
      let content;
      try {
        content = fs.readFileSync(path.join(decDir, o.wireframe), 'utf8');
      } catch {
        problems.push({ id: rec.id, kind: 'wireframe-missing', option: o.id });
        continue;
      }
      if (sha256(content) !== o.wireframeSha256) {
        problems.push({ id: rec.id, kind: 'wireframe-sha', option: o.id });
      }
    }
  }

  if (problems.length > 0) {
    if (args.json) {
      out(JSON.stringify({ ok: false, problems }, null, 2));
    } else {
      err(`wiki-audit: ${problems.length} integrity problem(s):`);
      for (const p of problems) {
        if (p.kind === 'recordSha256') err(`  ${p.id}: recordSha256 mismatch (tampered decision.json)`);
        else if (p.kind === 'wireframe-missing') err(`  ${p.id}: option ${p.option} wireframe missing`);
        else err(`  ${p.id}: option ${p.option} wireframe sha mismatch`);
      }
    }
    return EXIT.VALIDATION;
  }

  if (args.json) out(JSON.stringify({ ok: true, audited: recs.filter((r) => r.recordSha256).length }, null, 2));
  else out(`wiki-audit: ok (${recs.filter((r) => r.recordSha256).length} decided record(s) verified).`);
  return EXIT.OK;
}
