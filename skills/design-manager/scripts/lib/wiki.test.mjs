// wiki.test.mjs — node:test tests for the wiki-gate rules.md pointer.
// Run: node --test scripts/lib/wiki.test.mjs

import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { parseArgs } from './common.mjs';
import { wikiInit, wikiPropose, wikiDecide, wikiGate } from './wiki.mjs';

const HANDLERS = { 'wiki-init': wikiInit, 'wiki-propose': wikiPropose, 'wiki-decide': wikiDecide, 'wiki-gate': wikiGate };

// run — call one handler with parsed CLI args; returns its exit code and stdout.
// The handlers write synchronously, so stdout is swapped only during the call.
async function run(target, sub, ...args) {
  const write = process.stdout.write;
  let out = '';
  let result;
  process.stdout.write = (s) => { out += s; return true; };
  try {
    result = HANDLERS[sub](parseArgs(['--target', target, ...args]));
  } finally {
    process.stdout.write = write;
  }
  return { code: await result, out };
}

// project — a temp target with an empty design-wiki, removed after the test.
async function project(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dm-wiki-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.equal((await run(dir, 'wiki-init', '--write')).code, 0);
  return dir;
}

function writeRules(dir, text) {
  fs.writeFileSync(path.join(dir, 'design-wiki', 'rules.md'), text);
}

// decide — one decided layout-shell record, so the gate has a constraint.
async function decide(dir) {
  const files = ['a', 'b'].map((id) => {
    const f = path.join(dir, `${id}.html`);
    fs.writeFileSync(f, `<!DOCTYPE html><html><head><title>${id}</title></head><body>${id}</body></html>`);
    return ['--option', `${id}=${f}`];
  });
  assert.equal((await run(dir, 'wiki-propose', '--topic', 'layout-shell', '--question', 'q', ...files.flat(), '--write')).code, 0);
  assert.equal((await run(dir, 'wiki-decide', '--decision', '001-layout-shell', '--chosen', 'a', '--reason', 'r', '--actor', 'human:t', '--write')).code, 0);
}

const gate = (dir, ...args) => run(dir, 'wiki-gate', '--topic', 'layout-shell', ...args);

test('wiki-gate: without rules.md nothing about rules is printed', async (t) => {
  const dir = await project(t);
  assert.deepEqual(await gate(dir), { code: 0, out: 'no constraints for topic=layout-shell.\n' });
  assert.deepEqual(JSON.parse((await gate(dir, '--json')).out), { topic: 'layout-shell', scopes: [], constraints: [] });
});

test('wiki-gate: rules.md is pointed at and the exit code stays 0', async (t) => {
  const dir = await project(t);
  writeRules(dir, '- rule one\n- rule two\n');
  const text = await gate(dir);
  assert.equal(text.code, 0);
  assert.match(text.out, /^read design-wiki\/rules\.md \(2 line\(s\)\)/m);
  const json = await gate(dir, '--json');
  assert.equal(json.code, 0);
  assert.deepEqual(JSON.parse(json.out).rules, { path: 'design-wiki/rules.md', lines: 2 });
});

test('wiki-gate: line count without a final newline, and for an empty file', async (t) => {
  const dir = await project(t);
  writeRules(dir, '- rule one\n- rule two');
  assert.equal(JSON.parse((await gate(dir, '--json')).out).rules.lines, 2);
  writeRules(dir, '');
  assert.equal(JSON.parse((await gate(dir, '--json')).out).rules.lines, 0);
});

test('wiki-gate: with a constraint the exit code stays 3 and rules.md is still pointed at', async (t) => {
  const dir = await project(t);
  await decide(dir);
  assert.equal((await gate(dir)).code, 3);
  assert.doesNotMatch((await gate(dir)).out, /rules\.md/);
  writeRules(dir, '- rule one\n');
  const text = await gate(dir);
  assert.equal(text.code, 3);
  assert.match(text.out, /^read design-wiki\/rules\.md \(1 line\(s\)\)/m);
  const json = await gate(dir, '--json');
  assert.equal(json.code, 3);
  const parsed = JSON.parse(json.out);
  assert.equal(parsed.constraints.length, 1);
  assert.deepEqual(parsed.rules, { path: 'design-wiki/rules.md', lines: 1 });
});
