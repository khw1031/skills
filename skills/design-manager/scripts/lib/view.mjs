// view.mjs — `design-manager wiki-view`: render design-wiki/ as a browsable,
// self-contained index.html plus one decisions/<id>/compare.html per decision
// (every option side by side), with relative links only. No network, stdlib only.
//
// The output is a derived artifact (see design-wiki-contract.md). Every piece
// of user-supplied text (questions, reasons, option/decision titles) is
// HTML-escaped, and every link is relative — no http(s):// or file:// ever
// appears in the output, and no absolute filesystem path leaks in.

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
  renderTemplate,
} from './common.mjs';

// escapeHtml — neutralize the five HTML-significant characters so any
// user-supplied text renders as literal text. `<script>` becomes
// `&lt;script&gt;`, never an executable element or an attribute breakout.
function escapeHtml(input) {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// isSafeRelHref — a link is emittable only when it is a relative path with no
// scheme. Rejects absolute paths (`/x`, `C:\x`), any `scheme:` prefix
// (http:, https:, file:, javascript:, data:), protocol-relative (`//host`),
// and backslash-escaped variants.
function isSafeRelHref(href) {
  const s = String(href);
  if (s === '') return false;
  if (s.startsWith('/') || s.startsWith('\\')) return false; // absolute or protocol-relative
  if (/^[A-Za-z]:[\\/]/.test(s)) return false; // Windows drive
  if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(s)) return false; // any scheme (file:, http:, ...)
  return true;
}

// optionHref — relative path from design-wiki/index.html to an option's
// wireframe. Built from the decision id and the option's declared wireframe
// (e.g. `options/a.html`), always POSIX-separated and relative.
function optionHref(decisionId, opt) {
  const rel = typeof opt.wireframe === 'string' && opt.wireframe
    ? opt.wireframe
    : `options/${opt.id}.html`;
  // Join under decisions/<id>/ and normalize to forward slashes.
  const joined = path.posix.join('decisions', String(decisionId), rel.split(path.sep).join('/'));
  return joined;
}

// narrowedByMap — wide-round id → the narrowing rounds that refine it, each as
// { id, picked[] } so the wide round's compare page can mark the human's picks.
function narrowedByMap(decisions) {
  const map = new Map();
  for (const d of decisions) {
    const wide = d && d.narrows && d.narrows.decision;
    if (!wide) continue;
    if (!map.has(wide)) map.set(wide, []);
    map.get(wide).push({ id: d.id, picked: Array.isArray(d.narrows.picked) ? d.narrows.picked.map(String) : [] });
  }
  return map;
}

// roundMeta — " · narrows X (picked a, c)" / " · narrowed by Y" fragments.
function roundMeta(decision, narrowedBy) {
  let s = '';
  const n = decision.narrows;
  if (n && n.decision) {
    const picked = Array.isArray(n.picked) ? n.picked.join(', ') : '';
    s += ` &middot; narrows ${escapeHtml(n.decision)} (picked ${escapeHtml(picked)})`;
  }
  const by = narrowedBy.get(decision.id);
  if (by && by.length) s += ` &middot; narrowed by ${escapeHtml(by.map((b) => b.id).join(', '))}`;
  return s;
}

// renderDecision — one decision card. All dynamic text is escaped; hrefs are
// validated before being emitted.
function renderDecision(decision, narrowedBy = new Map()) {
  const id = decision.id ?? '(no id)';
  const topic = decision.topic ?? '';
  const status = decision.status ?? '';
  const chosen = decision.chosen ?? null;
  const reason = decision.reason ?? null;
  const question = decision.question ?? '';

  const statusClass = ['decided', 'proposed', 'superseded'].includes(status) ? ` ${status}` : '';

  const parts = [];
  parts.push('    <section class="decision">');
  parts.push(`      <h2>${escapeHtml(id)}</h2>`);
  parts.push('      <p class="meta">' +
    `<span class="status${statusClass}">${escapeHtml(status || 'unknown')}</span>` +
    (topic ? ` &middot; topic: ${escapeHtml(topic)}` : '') +
    (chosen != null ? ` &middot; chosen: ${escapeHtml(chosen)}` : '') +
    roundMeta(decision, narrowedBy) +
    '</p>');
  if (question) {
    parts.push(`      <p class="question">${escapeHtml(question)}</p>`);
  }
  const compare = path.posix.join('decisions', String(id), 'compare.html');
  if (isSafeRelHref(compare)) {
    parts.push(`      <p class="compare"><a href="${escapeHtml(compare)}">시안 나란히 비교 &rarr;</a></p>`);
  }

  const options = Array.isArray(decision.options) ? decision.options : [];
  if (options.length) {
    parts.push('      <ul class="options">');
    for (const opt of options) {
      const optId = opt && opt.id != null ? String(opt.id) : '';
      const title = opt && opt.title != null ? opt.title : optId;
      const href = optionHref(id, opt || {});
      const isChosen = chosen != null && optId === String(chosen);
      const label = escapeHtml(title) + (isChosen ? ' &check;' : '');
      if (isSafeRelHref(href)) {
        const cls = isChosen ? ' class="chosen"' : '';
        parts.push(`        <li><a href="${escapeHtml(href)}"${cls}>${label}</a></li>`);
      } else {
        // Refuse to emit an unsafe link; show the label as plain text instead.
        parts.push(`        <li><span>${label}</span></li>`);
      }
    }
    parts.push('      </ul>');
  }

  if (reason) {
    parts.push(`      <p class="reason">${escapeHtml(reason)}</p>`);
  }
  parts.push('    </section>');
  return parts.join('\n');
}

// buildBody — assemble the decision-list HTML, or an empty-state note.
function buildBody(decisions) {
  if (!decisions.length) {
    return '    <p class="empty">아직 기록된 결정이 없습니다. wiki-propose / wiki-decide 로 첫 결정을 남기세요.</p>';
  }
  const narrowedBy = narrowedByMap(decisions);
  return decisions.map((d) => renderDecision(d, narrowedBy)).join('\n');
}

// renderCompareBody — header + one card per option for decisions/<id>/compare.html.
// Hrefs are relative to that page (options/<id>.html); every one is checked by
// isSafeRelHref, and an unsafe one renders as text with no iframe.
function renderCompareBody(decision, narrowedBy) {
  const id = decision.id ?? '(no id)';
  const chosen = decision.chosen ?? null;
  // A narrowed wide round marks the options the human picked or mixed there.
  const picked = new Set((narrowedBy.get(decision.id) ?? []).flatMap((b) => b.picked));
  const parts = [];
  parts.push('    <a class="back" href="../../index.html">&larr; design-wiki</a>');
  parts.push(`    <h1>${escapeHtml(id)}</h1>`);
  const options = Array.isArray(decision.options) ? decision.options : [];
  parts.push('    <p class="meta">' +
    `${escapeHtml(decision.status ?? 'unknown')}` +
    (decision.topic ? ` &middot; topic: ${escapeHtml(decision.topic)}` : '') +
    ` &middot; ${options.length} options` +
    roundMeta(decision, narrowedBy) + '</p>');
  if (decision.question) parts.push(`    <p class="question">${escapeHtml(decision.question)}</p>`);
  if (!options.length) {
    parts.push('    <p class="empty">옵션이 없습니다.</p>');
    return parts.join('\n');
  }
  parts.push('    <div class="grid">');
  for (const opt of options) {
    const optId = opt && opt.id != null ? String(opt.id) : '';
    const title = opt && opt.title != null ? opt.title : optId;
    const href = typeof opt?.wireframe === 'string' && opt.wireframe ? opt.wireframe : `options/${optId}.html`;
    const isChosen = chosen != null && optId === String(chosen);
    const isPicked = picked.has(optId);
    const cls = isChosen ? ' chosen' : isPicked ? ' picked' : '';
    const mark = isChosen ? '<span class="mark">&check; chosen</span>' : isPicked ? '<span class="mark">picked</span>' : '';
    parts.push(`      <article class="card${cls}">`);
    if (isSafeRelHref(href) && !href.split('/').includes('..')) {
      const h = escapeHtml(href);
      parts.push(`        <header><span class="id">${escapeHtml(optId)}</span><span class="name" title="${escapeHtml(title)}">${escapeHtml(title)}</span>${mark}<a class="open" href="${h}" target="_blank" rel="noopener">열기</a></header>`);
      parts.push(`        <div class="frame"><iframe src="${h}" title="${escapeHtml(title)}" sandbox="" loading="lazy"></iframe></div>`);
    } else {
      parts.push(`        <header><span class="id">${escapeHtml(optId)}</span><span class="name">${escapeHtml(title)}</span>${mark}</header>`);
      parts.push('        <p class="empty">unsafe wireframe path — not rendered</p>');
    }
    parts.push('      </article>');
  }
  parts.push('    </div>');
  return parts.join('\n');
}

// wikiView — render design-wiki/index.html. Dry-run (no --write) prints the
// full HTML to stdout and writes nothing; --write atomically writes
// design-wiki/index.html.
export async function wikiView(args) {
  const target = resolveTarget(args.target);

  const wikiDir = wikiDirOf(target);
  const wiki = readJsonSafe(path.join(wikiDir, 'wiki.json'), null);
  if (!wiki) {
    process.stderr.write(`design-wiki not found or unreadable at ${path.join(wikiDir, 'wiki.json')}\n`);
    return EXIT.VALIDATION;
  }

  // The full decision records live under decisions/<id>/decision.json; wiki.json
  // is only a derived index, so read the records straight from the ledger.
  const decisions = loadDecisions(wikiDir);

  const title = wiki.project ? `design-wiki — ${wiki.project}` : 'design-wiki';
  const body = buildBody(decisions);

  let template;
  try {
    template = fs.readFileSync(assetPath(import.meta.url, 'assets', 'templates', 'wiki-index.template.html'), 'utf8');
  } catch (err) {
    process.stderr.write(`template not found: ${err.message}\n`);
    return EXIT.VALIDATION;
  }

  // Drop authoring comments that mention the placeholder tokens, so the
  // substitution below only fills the real slots (the template documents
  // {{title}}/{{body}} inside an HTML comment).
  const cleaned = template.replace(/<!--[\s\S]*?-->/g, (c) => (c.includes('{{') ? '' : c));
  const html = renderTemplate(cleaned, { title: escapeHtml(title), body });

  if (args.write) {
    const out = atomicWrite(path.join(wikiDir, 'index.html'), html);
    process.stdout.write(`wrote ${path.relative(target, out)}\n`);
    // One derived compare page per decision, beside its options/ directory.
    let compareTpl;
    try {
      compareTpl = fs.readFileSync(assetPath(import.meta.url, 'assets', 'templates', 'compare.template.html'), 'utf8');
    } catch (err) {
      process.stderr.write(`template not found: ${err.message}\n`);
      return EXIT.VALIDATION;
    }
    const compareCleaned = compareTpl.replace(/<!--[\s\S]*?-->/g, (c) => (c.includes('{{') ? '' : c));
    const narrowedBy = narrowedByMap(decisions);
    let written = 0;
    for (const d of decisions) {
      // Decision ids are directory names read from disk; refuse anything that
      // would escape decisions/.
      if (typeof d.id !== 'string' || !d.id || d.id.includes('/') || d.id.includes('\\') || d.id.startsWith('.')) continue;
      const page = renderTemplate(compareCleaned, {
        title: escapeHtml(`${d.id} — 시안 비교`),
        body: renderCompareBody(d, narrowedBy),
      });
      atomicWrite(path.join(wikiDir, 'decisions', d.id, 'compare.html'), page);
      written++;
    }
    process.stdout.write(`wrote ${written} compare page(s) under ${path.relative(target, path.join(wikiDir, 'decisions'))}/<id>/compare.html\n`);
  } else {
    process.stdout.write(html);
    if (!html.endsWith('\n')) process.stdout.write('\n');
  }
  return EXIT.OK;
}
