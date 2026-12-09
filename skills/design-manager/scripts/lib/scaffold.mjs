// scaffold.mjs — `scaffold` and `tokens-sync` subcommands for design-manager.
// Node >= 18, stdlib only, ES modules. Offline: no network, no subprocess.
//
// scaffold: materialize a design-system library (form + style adapter + path)
// resolved from design-wiki/detection.json (or an in-memory detect fallback),
// overridable by --form/--adapter/--path, and gated by any DECIDED library-form
// / style-adapter decision. Copies the adapter's manifest files into the target.
//
// tokens-sync: flatten design-wiki/tokens.json (DTCG) into --ds-* CSS variables
// (tokens.css) plus the resolved adapter's token hook (@theme / tailwind.tokens
// .cjs / tokens.css.ts). tokens.css is the single source of token *values*.

import fs from 'node:fs';
import path from 'node:path';
import {
  EXIT,
  resolveTarget,
  readJsonSafe,
  atomicWrite,
  assetPath,
  wikiDir as wikiDirOf,
  loadDecisions,
  out,
  err,
} from './common.mjs';
import { buildDetection } from './detect.mjs';

const FORMS = ['workspace-package', 'in-app-module', 'extend-existing'];
const ADAPTERS = [
  'tailwind-v4',
  'tailwind-v3',
  'css-modules',
  'vanilla-extract',
  'styled',
  'css-variables-only',
];

// -------------------------------------------------------------------------
// recommendation resolution
// -------------------------------------------------------------------------

// resolveRecommendation — always compute the recommendation from a live
// detection of the target (buildDetection, no --write), so a stale on-disk
// design-wiki/detection.json snapshot never beats current reality. Returns
// { rec, det, source } or null when detection yields no recommendation.
function resolveRecommendation(targetAbs) {
  const det = buildDetection(targetAbs);
  if (det && det.recommendation) return { rec: det.recommendation, det, source: 'detect' };
  return null;
}

// defaultPathForForm — the library path when the recommendation omits it.
function defaultPathForForm(form, det) {
  if (form === 'extend-existing') {
    const p = det?.uiLibrary?.existingDesignSystemPackage?.path;
    if (p) return p;
    return 'packages/ui';
  }
  if (form === 'workspace-package') return 'packages/ui';
  return 'src/design-system'; // in-app-module
}

// -------------------------------------------------------------------------
// decided-decision gate
// -------------------------------------------------------------------------

// readDecidedValue — inspect design-wiki/decisions/ for a DECIDED record on
// `topic` and extract the enum token it fixes. The chosen option's id fixes the
// value when the id is itself an enum token; otherwise the value is the single
// enum token named in the chosen option's title/summary — an ambiguous (more
// than one) or absent match yields no constraint. Returns { value, decisionId }
// or null when nothing constrains the topic.
function readDecidedValue(targetAbs, topic, tokens) {
  for (const d of loadDecisions(wikiDirOf(targetAbs))) {
    if (d.topic !== topic || d.status !== 'decided' || !d.chosen) continue;
    // An option id that is itself an enum token fixes the value directly.
    if (tokens.includes(d.chosen)) return { value: d.chosen, decisionId: d.id };
    const chosen = Array.isArray(d.options) ? d.options.find((o) => o && o.id === d.chosen) : null;
    if (!chosen) continue;
    const text = [chosen.title, chosen.summary].filter(Boolean).join(' ');
    const matched = tokens.filter((t) => text.includes(t));
    if (matched.length === 1) return { value: matched[0], decisionId: d.id };
  }
  return null;
}

// -------------------------------------------------------------------------
// scaffold
// -------------------------------------------------------------------------

export async function scaffold(args) {
  const targetAbs = resolveTarget(args.target);

  const resolved = resolveRecommendation(targetAbs);
  if (!resolved && !(args.form && args.adapter)) {
    err('no design-wiki/detection.json and detect.mjs unavailable — run `detect --write` first,');
    err('or pass both --form and --adapter (and --path) explicitly.');
    return EXIT.ABSTAIN;
  }
  const rec = resolved?.rec ?? {};
  const det = resolved?.det ?? null;

  const form = args.form ?? rec.libraryForm;
  const adapter = args.adapter ?? rec.styleAdapter;
  const libPath = args.path ?? rec.libraryPath ?? (form ? defaultPathForForm(form, det) : null);

  // Validate the resolved values against the known enums.
  if (!FORMS.includes(form)) {
    err(`unknown library form: ${form ?? '(none)'} (expected one of ${FORMS.join(', ')})`);
    return EXIT.VALIDATION;
  }
  if (!ADAPTERS.includes(adapter)) {
    err(`unknown style adapter: ${adapter ?? '(none)'} (expected one of ${ADAPTERS.join(', ')})`);
    return EXIT.VALIDATION;
  }
  if (!libPath) {
    err('could not resolve a library path; pass --path.');
    return EXIT.VALIDATION;
  }

  // Gate: a DECIDED library-form / style-adapter decision fixes the value.
  const decidedForm = readDecidedValue(targetAbs, 'library-form', FORMS);
  if (decidedForm && decidedForm.value !== form) {
    err(
      `gate: decision ${decidedForm.decisionId} fixed library-form=${decidedForm.value}, ` +
        `but resolved form is ${form}. Supersede the decision or drop the override.`
    );
    return EXIT.GATE;
  }
  const decidedAdapter = readDecidedValue(targetAbs, 'style-adapter', ADAPTERS);
  if (decidedAdapter && decidedAdapter.value !== adapter) {
    err(
      `gate: decision ${decidedAdapter.decisionId} fixed style-adapter=${decidedAdapter.value}, ` +
        `but resolved adapter is ${adapter}. Supersede the decision or drop the override.`
    );
    return EXIT.GATE;
  }

  // Build the file plan from the adapter manifest.
  const adapterDir = assetPath(import.meta.url, 'assets', 'scaffold', adapter);
  const manifest = readJsonSafe(path.join(adapterDir, 'manifest.json'), null);
  if (!manifest || !Array.isArray(manifest.files)) {
    err(`missing or invalid manifest for adapter ${adapter}`);
    return EXIT.VALIDATION;
  }

  const plan = [];
  for (const f of manifest.files) {
    if (!f || !f.src || !f.dest) continue;
    const srcAbs = path.resolve(adapterDir, f.src);
    if (!fs.existsSync(srcAbs)) {
      err(`manifest source missing: ${f.src} (adapter ${adapter})`);
      return EXIT.VALIDATION;
    }
    const destRel = path.join(libPath, f.dest);
    const destAbs = path.join(targetAbs, destRel);
    plan.push({ src: f.src, srcAbs, destRel, destAbs });
  }

  const collisions = plan.filter((p) => fs.existsSync(p.destAbs));
  const header = `form=${form} adapter=${adapter} path=${libPath}` +
    (resolved ? ` (from ${resolved.source})` : ' (from flags)');

  if (!args.write) {
    out(`scaffold plan — ${header}`);
    out('dry-run: nothing written. Re-run with --write to apply.');
    for (const p of plan) {
      const mark = fs.existsSync(p.destAbs) ? ' (overwrite)' : '';
      out(`  ${p.src}  ->  ${p.destRel}${mark}`);
    }
    if (collisions.length && !args.force) {
      out(`note: ${collisions.length} destination(s) already exist — --write needs --force.`);
    }
    return EXIT.OK;
  }

  // Refuse to overwrite existing destinations without --force.
  if (collisions.length && !args.force) {
    err(`refusing to overwrite ${collisions.length} existing file(s) without --force:`);
    for (const c of collisions) err(`  ${c.destRel}`);
    return EXIT.VALIDATION;
  }

  out(`scaffold — ${header}`);
  for (const p of plan) {
    const buf = fs.readFileSync(p.srcAbs);
    atomicWrite(p.destAbs, buf);
    out(`  wrote ${p.destRel}`);
  }
  return EXIT.OK;
}

// -------------------------------------------------------------------------
// tokens-sync
// -------------------------------------------------------------------------

export async function tokensSync(args) {
  const targetAbs = resolveTarget(args.target);

  const tokensPath = path.join(wikiDirOf(targetAbs), 'tokens.json');
  const tokens = readJsonSafe(tokensPath, null);
  if (!tokens || typeof tokens !== 'object') {
    err('no readable design-wiki/tokens.json — add DTCG tokens (or run wiki-init) first.');
    return EXIT.ABSTAIN;
  }

  const leaves = flattenTokens(tokens);
  if (leaves.length === 0) {
    err('design-wiki/tokens.json has no token leaves ($value) to materialize.');
    return EXIT.ABSTAIN;
  }

  // Resolve adapter + path (best effort). tokens.css is emitted regardless; the
  // adapter hook is added only when the adapter is known.
  const resolved = resolveRecommendation(targetAbs);
  const adapter = ADAPTERS.includes(resolved?.rec?.styleAdapter)
    ? resolved.rec.styleAdapter
    : 'css-variables-only';
  const libPath =
    resolved?.rec?.libraryPath ??
    (resolved?.rec?.libraryForm ? defaultPathForForm(resolved.rec.libraryForm, resolved.det) : 'src/design-system');

  // Files to produce: always tokens.css; plus an adapter-specific hook.
  const files = [];
  files.push({ rel: path.join(libPath, 'src', 'tokens.css'), body: renderTokensCss(leaves) });
  const hook = renderAdapterHook(adapter, leaves, libPath);
  if (hook) files.push(hook);

  const header = `adapter=${adapter} path=${libPath}` +
    (resolved ? ` (from ${resolved.source})` : ' (defaults)');

  if (!args.write) {
    out(`tokens-sync plan — ${header}`);
    out('dry-run: nothing written. Re-run with --write to apply.');
    for (const f of files) {
      out(`--- ${f.rel} ---`);
      process.stdout.write(f.body.endsWith('\n') ? f.body : f.body + '\n');
    }
    return EXIT.OK;
  }

  out(`tokens-sync — ${header}`);
  for (const f of files) {
    atomicWrite(path.join(targetAbs, f.rel), f.body);
    out(`  wrote ${f.rel}`);
  }
  return EXIT.OK;
}

// flattenTokens — walk a DTCG tree collecting leaves (nodes with $value). The
// CSS var name is `--ds-` + non-meta key path joined by `-`. Meta keys ($type,
// $description, $schema, ...) are skipped.
function flattenTokens(tree) {
  const leaves = [];
  const walk = (node, trail) => {
    if (!node || typeof node !== 'object') return;
    if (Object.prototype.hasOwnProperty.call(node, '$value')) {
      leaves.push({ name: trail.join('-'), value: String(node.$value), group: trail[0] });
      return;
    }
    for (const key of Object.keys(node)) {
      if (key.startsWith('$')) continue;
      walk(node[key], [...trail, key]);
    }
  };
  walk(tree, []);
  return leaves;
}

function renderTokensCss(leaves) {
  const lines = [];
  lines.push('/* Materialized from design-wiki/tokens.json (DTCG). Do not hand-edit values here;');
  lines.push('   edit tokens.json and re-run `design-manager.mjs tokens-sync`. */');
  lines.push(':root {');
  let lastGroup = null;
  for (const l of leaves) {
    if (l.group !== lastGroup) {
      if (lastGroup !== null) lines.push('');
      lines.push(`  /* ${l.group} */`);
      lastGroup = l.group;
    }
    lines.push(`  --ds-${l.name}: ${l.value};`);
  }
  lines.push('}');
  return lines.join('\n') + '\n';
}

// renderAdapterHook — the adapter-specific token bridge, or null for adapters
// that consume tokens.css directly (css-modules, styled, css-variables-only).
function renderAdapterHook(adapter, leaves, libPath) {
  if (adapter === 'tailwind-v4') {
    return { rel: path.join(libPath, 'src', 'theme.css'), body: renderTailwindV4Theme(leaves) };
  }
  if (adapter === 'tailwind-v3') {
    return { rel: path.join(libPath, 'tailwind.tokens.cjs'), body: renderTailwindV3Tokens(leaves) };
  }
  if (adapter === 'vanilla-extract') {
    return { rel: path.join(libPath, 'src', 'tokens.css.ts'), body: renderVanillaExtract(leaves) };
  }
  return null;
}

// leafSub — the token sub-name within its group ('' when the leaf name is the
// bare group itself, e.g. `space`).
function leafSub(leaf) {
  return leaf.name === leaf.group ? '' : leaf.name.slice(leaf.group.length + 1);
}

// V4_THEME_NS — DTCG group → Tailwind v4 @theme namespace. Mirrors the v3
// group→theme.extend remap (see renderTailwindV3Tokens) but with v4's CSS-var
// namespaces, so a `space` group yields `--spacing-*` rather than a bare,
// unrecognized `--space-*` key.
const V4_THEME_NS = { color: 'color', space: 'spacing', spacing: 'spacing', radius: 'radius' };

function renderTailwindV4Theme(leaves) {
  const lines = [];
  lines.push('@import "tailwindcss";');
  lines.push('@import "./tokens.css";');
  lines.push('');
  lines.push('/* Materialized by tokens-sync: bridge --ds-* tokens into the Tailwind v4');
  lines.push('   theme. tokens.css remains the single source of token values. */');
  lines.push('@theme {');
  for (const l of leaves) {
    const ns = V4_THEME_NS[l.group] || l.group;
    const sub = leafSub(l);
    const key = sub ? `${ns}-${sub}` : ns;
    lines.push(`  --${key}: var(--ds-${l.name});`);
  }
  lines.push('}');
  return lines.join('\n') + '\n';
}

function renderTailwindV3Tokens(leaves) {
  // Group top-level DTCG groups into Tailwind theme.extend keys.
  const groupKey = { color: 'colors', space: 'spacing', spacing: 'spacing', radius: 'borderRadius' };
  const buckets = {};
  for (const l of leaves) {
    const key = groupKey[l.group] || l.group;
    const sub = leafSub(l) || 'DEFAULT';
    (buckets[key] ||= {})[sub] = `var(--ds-${l.name})`;
  }
  const body = JSON.stringify({ theme: { extend: buckets } }, null, 2);
  return (
    '// Materialized by tokens-sync from design-wiki/tokens.json. tokens.css holds\n' +
    '// the values; this maps them into Tailwind v3 theme.extend. require() this\n' +
    '// from tailwind.config.*.\n' +
    `module.exports = ${body};\n`
  );
}

function renderVanillaExtract(leaves) {
  const names = leaves.map((l) => l.name);
  const contract = {};
  for (const n of names) contract[n] = null;
  const lines = [];
  lines.push('// Materialized by tokens-sync from design-wiki/tokens.json. Binds the');
  lines.push('// --ds-* custom properties (see tokens.css) into a vanilla-extract contract.');
  lines.push("import { createGlobalThemeContract } from '@vanilla-extract/css';");
  lines.push('');
  lines.push('export const vars = createGlobalThemeContract(');
  lines.push('  {');
  for (const n of names) lines.push(`    '${n}': '${n}',`);
  lines.push('  },');
  lines.push('  (_value, path) => `ds-${path}`');
  lines.push(');');
  return lines.join('\n') + '\n';
}
