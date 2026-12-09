// detect.mjs — static stack detection for a target JS/TS project.
// Node >= 18, stdlib only, ES modules. Offline: no network, no subprocess, no
// require/import of the target's config files (parse only). See
// references/detection-contract.md for the authoritative input list, output
// schema, and decision rules; scripts/fixtures/*/expected.detect.json are the
// spec by example (output must deep-subset-match each).

import fs from 'node:fs';
import path from 'node:path';

import {
  EXIT,
  resolveTarget,
  atomicWrite,
  readJsonSafe,
  readTextSafe,
  miniYamlList,
  assertRelative,
  relFrom,
  nowIso,
  wikiDir as wikiDirOf,
} from './common.mjs';

// ---------------------------------------------------------------------------
// small local helpers
// ---------------------------------------------------------------------------

function exists(p) {
  try {
    fs.statSync(p);
    return true;
  } catch {
    return false;
  }
}

function isDir(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

// depsOf — merge dependencies + devDependencies of a parsed package.json into a
// single { name: versionRange } map. Missing/broken pkg yields {}.
function depsOf(pkg) {
  const out = {};
  if (!pkg || typeof pkg !== 'object') return out;
  for (const field of ['dependencies', 'devDependencies']) {
    const d = pkg[field];
    if (d && typeof d === 'object') {
      for (const [k, v] of Object.entries(d)) out[k] = v;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// bounded file scan (depth <= 6, skipping node_modules/.git/dist/.next)
// ---------------------------------------------------------------------------

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.next']);

function boundedScan(root) {
  const counts = {
    moduleCss: 0, // *.module.css / *.module.scss
    cssTs: 0, //     *.css.ts
    scss: 0, //      *.scss (non-module)
    css: 0, //       *.css (non-module)
    styledTs: 0, //  *.styled.ts
  };
  // css files (relative) that carry @tailwind directives — entry-css candidates.
  const tailwindEntryCandidates = [];

  const walk = (dir, depth) => {
    if (depth > 6) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      const name = ent.name;
      const abs = path.join(dir, name);
      if (ent.isDirectory()) {
        if (SKIP_DIRS.has(name)) continue;
        walk(abs, depth + 1);
        continue;
      }
      if (!ent.isFile()) continue;
      if (/\.module\.(css|scss)$/.test(name)) counts.moduleCss++;
      else if (/\.css\.ts$/.test(name)) counts.cssTs++;
      else if (/\.styled\.ts$/.test(name)) counts.styledTs++;
      else if (/\.scss$/.test(name)) counts.scss++;
      else if (/\.css$/.test(name)) {
        counts.css++;
        const txt = readTextSafe(abs);
        if (txt && /@tailwind\b|@import\s+["']tailwindcss["']/.test(txt)) {
          tailwindEntryCandidates.push(relFrom(root, abs));
        }
      }
    }
  };

  walk(root, 0);
  return { counts, tailwindEntryCandidates };
}

// ---------------------------------------------------------------------------
// workspace glob expansion
// ---------------------------------------------------------------------------

// expandGlob — expand a workspace pattern like "apps/*" or "packages/ui" into
// concrete directories (relative to root) that contain a package.json. Only the
// trailing single-level "*" and literal paths are supported — enough for the
// workspace shapes we read without a full glob engine.
function expandWorkspaceGlob(root, pattern) {
  const out = [];
  const cleaned = pattern.replace(/\/+$/, '');
  if (cleaned.endsWith('/*')) {
    const base = cleaned.slice(0, -2);
    const baseAbs = path.join(root, base);
    let entries;
    try {
      entries = fs.readdirSync(baseAbs, { withFileTypes: true });
    } catch {
      return out;
    }
    for (const ent of entries) {
      if (!ent.isDirectory()) continue;
      const rel = path.posix.join(base, ent.name);
      if (exists(path.join(root, rel, 'package.json'))) out.push(rel);
    }
  } else if (!cleaned.includes('*')) {
    if (exists(path.join(root, cleaned, 'package.json'))) out.push(cleaned);
  }
  return out;
}

const UI_NAME_RE = /(^|\/)(ui|design-system|components)$/;

function packageKind(pkg, deps) {
  const name = pkg && typeof pkg.name === 'string' ? pkg.name : '';
  const exportsField = pkg && pkg.exports;
  const hasComponentsEntry =
    exportsField && typeof exportsField === 'object' && Object.prototype.hasOwnProperty.call(exportsField, './components');
  if (UI_NAME_RE.test(name) || hasComponentsEntry) return 'ui';
  const frameworkDep = ['next', 'nuxt', 'astro', 'vite', '@remix-run/react'].some((d) =>
    Object.prototype.hasOwnProperty.call(deps, d),
  );
  if (frameworkDep) return 'app';
  if (Object.keys(deps).length > 0) return 'lib';
  return 'unknown';
}

// ---------------------------------------------------------------------------
// main detection
// ---------------------------------------------------------------------------

// buildDetection — the pure core: read a project's local inputs and return the
// full detection object (schema per references/detection-contract.md, including
// `.recommendation` { libraryForm, libraryPath, styleAdapter, reasons }).
// `target` is an absolute directory path (resolve with resolveTarget first). No
// stdout, no file writes, no exit code — callers that need those use detect().
export function buildDetection(target) {
  const rootPkg = readJsonSafe(path.join(target, 'package.json'), null);
  const hasRootPkg = rootPkg !== null;

  // --- package manager -----------------------------------------------------
  let packageManager = 'unknown';
  const pmField = hasRootPkg && typeof rootPkg.packageManager === 'string' ? rootPkg.packageManager : '';
  const pmName = pmField.split('@')[0].trim();
  if (['pnpm', 'npm', 'yarn', 'bun'].includes(pmName)) {
    packageManager = pmName;
  } else if (exists(path.join(target, 'pnpm-lock.yaml'))) packageManager = 'pnpm';
  else if (exists(path.join(target, 'yarn.lock'))) packageManager = 'yarn';
  else if (exists(path.join(target, 'package-lock.json'))) packageManager = 'npm';
  else if (exists(path.join(target, 'bun.lock')) || exists(path.join(target, 'bun.lockb'))) packageManager = 'bun';

  // --- language ------------------------------------------------------------
  const language = exists(path.join(target, 'tsconfig.json')) ? 'ts' : 'js';

  // --- monorepo + workspace packages --------------------------------------
  const pnpmWsText = readTextSafe(path.join(target, 'pnpm-workspace.yaml'), null);
  const wsField = hasRootPkg ? rootPkg.workspaces : undefined;
  const wsFieldGlobs = Array.isArray(wsField)
    ? wsField
    : wsField && Array.isArray(wsField.packages)
      ? wsField.packages
      : [];
  const pnpmGlobs = pnpmWsText ? miniYamlList(pnpmWsText, 'packages') : [];

  let tool = 'none';
  let globs = [];
  if (pnpmWsText) {
    tool = 'pnpm-workspaces';
    globs = pnpmGlobs;
  } else if (wsFieldGlobs.length > 0 || (wsField && !Array.isArray(wsField))) {
    tool = packageManager === 'yarn' ? 'yarn-workspaces' : 'npm-workspaces';
    globs = wsFieldGlobs;
  }
  const isMonorepo = tool !== 'none';

  let orchestrator = null;
  if (exists(path.join(target, 'turbo.json'))) orchestrator = 'turbo';
  else if (exists(path.join(target, 'nx.json'))) orchestrator = 'nx';
  else if (exists(path.join(target, 'lerna.json'))) orchestrator = 'lerna';

  // expand workspace packages
  const packages = [];
  const wsPkgDeps = [];
  const seen = new Set();
  for (const g of globs) {
    for (const rel of expandWorkspaceGlob(target, g)) {
      if (seen.has(rel)) continue;
      seen.add(rel);
      const pkg = readJsonSafe(path.join(target, rel, 'package.json'), null);
      const d = depsOf(pkg);
      wsPkgDeps.push(d);
      packages.push({
        name: pkg && typeof pkg.name === 'string' ? pkg.name : path.posix.basename(rel),
        path: assertRelative(rel),
        kind: packageKind(pkg, d),
      });
    }
  }

  // --- dependency union ----------------------------------------------------
  const deps = {};
  for (const [k, v] of Object.entries(depsOf(rootPkg))) deps[k] = v;
  for (const d of wsPkgDeps) for (const [k, v] of Object.entries(d)) if (!(k in deps)) deps[k] = v;
  const has = (name) => Object.prototype.hasOwnProperty.call(deps, name);
  const hasPrefix = (prefix) => Object.keys(deps).some((k) => k.startsWith(prefix));

  // --- tailwind config / postcss signals ----------------------------------
  const twConfigOrder = ['tailwind.config.ts', 'tailwind.config.mjs', 'tailwind.config.cjs', 'tailwind.config.js'];
  let twConfigPath = null;
  for (const c of twConfigOrder) {
    if (exists(path.join(target, c))) {
      twConfigPath = c;
      break;
    }
  }
  let postcssText = null;
  for (const c of ['postcss.config.js', 'postcss.config.cjs', 'postcss.config.mjs', 'postcss.config.ts', 'postcss.config.json']) {
    const t = readTextSafe(path.join(target, c), null);
    if (t !== null) {
      postcssText = t;
      break;
    }
  }
  const postcssHasTwV4 = !!postcssText && postcssText.includes('@tailwindcss/postcss');
  const postcssHasTw = !!postcssText && /tailwindcss/.test(postcssText);

  const componentsJson = readJsonSafe(path.join(target, 'components.json'), null);
  const hasComponentsJson = componentsJson !== null;

  const scan = boundedScan(target);

  // --- tailwind presence + major ------------------------------------------
  const tailwindDep = has('tailwindcss');
  const tailwindPresent =
    tailwindDep ||
    twConfigPath !== null ||
    postcssHasTw ||
    scan.tailwindEntryCandidates.length > 0 ||
    (hasComponentsJson && !!(componentsJson.tailwind && componentsJson.tailwind.css));
  const tailwindV4Signal = has('@tailwindcss/postcss') || has('@tailwindcss/vite') || postcssHasTwV4;
  let tailwindMajor = null;
  if (tailwindPresent) tailwindMajor = tailwindV4Signal ? 4 : 3;

  // entry css
  let entryCss = null;
  if (hasComponentsJson && componentsJson.tailwind && typeof componentsJson.tailwind.css === 'string') {
    entryCss = assertRelative(componentsJson.tailwind.css);
  } else if (scan.tailwindEntryCandidates.length > 0) {
    entryCss = scan.tailwindEntryCandidates[0];
  }

  // --- primary css method --------------------------------------------------
  const evidence = [];
  let primary = 'unknown';
  if (tailwindPresent) {
    primary = 'tailwind';
    if (tailwindDep) evidence.push({ kind: 'dep', value: 'tailwindcss' });
    if (twConfigPath) evidence.push({ kind: 'file', value: twConfigPath });
    if (tailwindV4Signal) evidence.push({ kind: 'dep', value: '@tailwindcss/postcss' });
  } else if (has('@vanilla-extract/css')) {
    primary = 'vanilla-extract';
    evidence.push({ kind: 'dep', value: '@vanilla-extract/css' });
  } else if (has('@pandacss/dev')) {
    primary = 'panda';
    evidence.push({ kind: 'dep', value: '@pandacss/dev' });
  } else if (has('styled-components')) {
    primary = 'styled-components';
    evidence.push({ kind: 'dep', value: 'styled-components' });
  } else if (hasPrefix('@emotion/')) {
    primary = 'emotion';
    evidence.push({ kind: 'dep', value: '@emotion/react' });
  } else if (has('@stitches/react') || hasPrefix('@linaria/')) {
    primary = has('@stitches/react') ? 'stitches' : 'linaria';
    evidence.push({ kind: 'dep', value: has('@stitches/react') ? '@stitches/react' : '@linaria/core' });
  } else if (has('sass')) {
    primary = 'sass';
    evidence.push({ kind: 'dep', value: 'sass' });
  } else {
    // fall back to bounded scan counts
    const c = scan.counts;
    const ranked = [
      ['css-modules', c.moduleCss],
      ['vanilla-extract', c.cssTs],
      ['styled-components', c.styledTs],
      ['sass', c.scss],
      ['plain-css', c.css],
    ]
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1]);
    if (ranked.length > 0) {
      primary = ranked[0][0];
      evidence.push({ kind: 'count', value: `${primary}:${ranked[0][1]}` });
    }
  }

  // --- ui library ----------------------------------------------------------
  const headless = Object.keys(deps)
    .filter((k) => k.startsWith('@radix-ui/'))
    .sort();
  const styled = ['class-variance-authority', 'tailwind-merge', 'clsx'].filter((k) => has(k));
  const shadcnPresent = hasComponentsJson;
  // primitives is only surfaced via shadcn.primitives, which is masked to
  // 'unknown' unless shadcn is present — so only compute it in that case.
  let primitives = 'unknown';
  if (shadcnPresent) {
    primitives = has('@base-ui-components/react') ? 'base-ui' : 'radix';
  }
  const shadcn = {
    present: shadcnPresent,
    configPath: shadcnPresent ? 'components.json' : null,
    style: shadcnPresent && typeof componentsJson.style === 'string' ? componentsJson.style : null,
    primitives,
  };

  let existingDesignSystemPackage = null;
  const uiPkg = packages.find((p) => p.kind === 'ui');
  if (uiPkg) existingDesignSystemPackage = { name: uiPkg.name, path: uiPkg.path };

  // --- framework -----------------------------------------------------------
  let fwName = 'unknown';
  let fwVersion;
  if (has('next')) {
    fwName = 'next';
    fwVersion = deps['next'];
  } else if (has('nuxt')) {
    fwName = 'nuxt';
    fwVersion = deps['nuxt'];
  } else if (has('astro')) {
    fwName = 'astro';
    fwVersion = deps['astro'];
  } else if (hasPrefix('@remix-run/')) {
    fwName = 'remix';
  } else if (has('svelte')) {
    fwName = 'sveltekit';
    fwVersion = deps['svelte'];
  } else if (has('vite') && (has('react') || has('react-dom'))) {
    fwName = 'vite-react';
    fwVersion = deps['vite'];
  }
  if (fwName === 'unknown') {
    // file-based fallback when no dependency signal is available
    const hasNextConfig = ['next.config.js', 'next.config.mjs', 'next.config.ts', 'next.config.cjs'].some((c) =>
      exists(path.join(target, c)),
    );
    if (hasNextConfig || isDir(path.join(target, 'app')) || isDir(path.join(target, 'src', 'app'))) fwName = 'next';
    else if (['nuxt.config.js', 'nuxt.config.ts', 'nuxt.config.mjs'].some((c) => exists(path.join(target, c)))) fwName = 'nuxt';
    else if (['astro.config.js', 'astro.config.ts', 'astro.config.mjs'].some((c) => exists(path.join(target, c)))) fwName = 'astro';
    else if (['svelte.config.js', 'svelte.config.ts'].some((c) => exists(path.join(target, c)))) fwName = 'sveltekit';
    else if (['vite.config.js', 'vite.config.ts', 'vite.config.mjs'].some((c) => exists(path.join(target, c)))) fwName = 'vite-react';
  }
  const framework = { name: fwName };
  if (fwVersion) framework.version = fwVersion;

  // --- design inputs -------------------------------------------------------
  const designInputs = [];
  if (exists(path.join(target, 'DESIGN.md'))) designInputs.push('DESIGN.md');
  if (exists(path.join(target, 'design', 'tokens.json'))) designInputs.push('design/tokens.json');
  else if (isDir(path.join(target, 'design', 'tokens'))) designInputs.push('design/tokens');
  else if (isDir(path.join(target, 'design'))) {
    // record a tokens file if present under design/
    if (exists(path.join(target, 'design', 'tokens.css'))) designInputs.push('design/tokens.css');
  }

  // --- recommendation ------------------------------------------------------
  const unknowns = [];
  const reasons = [];
  let libraryForm;
  let libraryPath;
  if (isMonorepo && existingDesignSystemPackage) {
    libraryForm = 'extend-existing';
    libraryPath = existingDesignSystemPackage.path;
    reasons.push('monorepo with an existing design-system package');
  } else if (isMonorepo) {
    libraryForm = 'workspace-package';
    const occupied = packages.some((p) => p.path === 'packages/ui');
    libraryPath = occupied ? 'packages/design-system' : 'packages/ui';
    reasons.push('monorepo without an existing design-system package');
  } else {
    libraryForm = 'in-app-module';
    libraryPath = 'src/design-system';
    reasons.push('single-package project');
  }
  assertRelative(libraryPath, 'libraryPath');

  let styleAdapter;
  switch (primary) {
    case 'tailwind':
      styleAdapter = tailwindMajor === 4 ? 'tailwind-v4' : tailwindMajor === 3 ? 'tailwind-v3' : 'css-variables-only';
      reasons.push(`tailwind v${tailwindMajor ?? '?'} detected`);
      break;
    case 'css-modules':
      styleAdapter = 'css-modules';
      break;
    case 'vanilla-extract':
      styleAdapter = 'vanilla-extract';
      break;
    case 'styled-components':
    case 'emotion':
      styleAdapter = 'styled';
      break;
    case 'sass':
    case 'plain-css':
    case 'unknown':
      styleAdapter = 'css-variables-only';
      break;
    default:
      // panda, stitches, linaria — no direct adapter mapping
      styleAdapter = 'css-variables-only';
      unknowns.push(`css.method:${primary}`);
      break;
  }

  // --- confidence + unknowns ----------------------------------------------
  if (primary === 'unknown') unknowns.push('css.primary');
  if (fwName === 'unknown') unknowns.push('framework');
  if (tailwindPresent && tailwindMajor === null) unknowns.push('tailwind.major');
  if (packageManager === 'unknown') unknowns.push('packageManager');

  let confidence;
  if (primary === 'unknown' || !hasRootPkg) confidence = 'low';
  else if (unknowns.length > 0) confidence = 'medium';
  else confidence = 'high';

  const output = {
    schemaVersion: 1,
    detectedAt: nowIso(),
    packageManager,
    language,
    monorepo: {
      isMonorepo,
      tool,
      orchestrator,
      packages,
    },
    framework,
    css: {
      primary,
      tailwind: {
        present: tailwindPresent,
        major: tailwindMajor,
        configPath: twConfigPath,
        entryCss,
      },
      evidence,
    },
    uiLibrary: {
      shadcn,
      headless,
      styled,
      existingDesignSystemPackage,
    },
    designInputs,
    recommendation: {
      libraryForm,
      libraryPath,
      styleAdapter,
      reasons,
    },
    confidence,
    unknowns,
  };

  return output;
}

// ---------------------------------------------------------------------------
// human-readable summary
// ---------------------------------------------------------------------------

function humanSummary(o) {
  const L = [];
  L.push('design-manager detect');
  L.push('');
  L.push(`  package manager : ${o.packageManager}`);
  L.push(`  language        : ${o.language}`);
  L.push(
    `  monorepo        : ${o.monorepo.isMonorepo ? `yes (${o.monorepo.tool}${o.monorepo.orchestrator ? `, ${o.monorepo.orchestrator}` : ''}, ${o.monorepo.packages.length} pkg)` : 'no'}`,
  );
  L.push(`  framework       : ${o.framework.name}${o.framework.version ? ` ${o.framework.version}` : ''}`);
  const tw = o.css.tailwind;
  L.push(
    `  css primary     : ${o.css.primary}${tw.present ? ` (tailwind v${tw.major ?? '?'}${tw.configPath ? `, ${tw.configPath}` : ''})` : ''}`,
  );
  L.push(
    `  ui library      : shadcn=${o.uiLibrary.shadcn.present ? `yes (${o.uiLibrary.shadcn.primitives})` : 'no'}${o.uiLibrary.existingDesignSystemPackage ? `, existing ds=${o.uiLibrary.existingDesignSystemPackage.path}` : ''}`,
  );
  if (o.designInputs.length) L.push(`  design inputs   : ${o.designInputs.join(', ')}`);
  L.push('');
  L.push(`  recommendation  : ${o.recommendation.libraryForm} @ ${o.recommendation.libraryPath} · ${o.recommendation.styleAdapter}`);
  if (o.recommendation.reasons.length) for (const r of o.recommendation.reasons) L.push(`      - ${r}`);
  L.push('');
  L.push(`  confidence      : ${o.confidence}${o.unknowns.length ? ` (unknowns: ${o.unknowns.join(', ')})` : ''}`);
  return L.join('\n');
}

// ---------------------------------------------------------------------------
// handler
// ---------------------------------------------------------------------------

export async function detect(args) {
  const target = resolveTarget(args.target);
  const output = buildDetection(target);

  const json = JSON.stringify(output, null, 2);

  if (args.write) {
    // Guard: nothing machine-specific may leak into the artifact. A JSON string
    // value that is absolute reads as `"/...` (POSIX) or `"C:\...` (Windows);
    // relative values never start with a slash or drive letter.
    if (/"\/|"[A-Za-z]:[\\/]/.test(json)) {
      throw new Error('refusing to write detection.json: output contains an absolute path');
    }
    atomicWrite(path.join(wikiDirOf(target), 'detection.json'), json + '\n');
  }

  if (args.json) {
    process.stdout.write(json + '\n');
  } else {
    process.stdout.write(humanSummary(output) + '\n');
  }

  if (output.confidence === 'low' && !args['allow-low-confidence']) {
    return EXIT.ABSTAIN;
  }
  return EXIT.OK;
}
