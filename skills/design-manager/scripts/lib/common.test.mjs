// common.test.mjs — node:test unit tests for common.mjs.
// Run: node --test scripts/lib/common.test.mjs

import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  parseArgs,
  miniYamlList,
  atomicWrite,
  assertRelative,
  relFrom,
  sha256,
  readJsonSafe,
  resolveTarget,
} from './common.mjs';

test('parseArgs: boolean flag', () => {
  const a = parseArgs(['--write'], ['write']);
  assert.equal(a.write, true);
  assert.deepEqual(a._, []);
});

test('parseArgs: key/value', () => {
  const a = parseArgs(['--target', '/abs/x', '--topic', 'library-form']);
  assert.equal(a.target, '/abs/x');
  assert.equal(a.topic, 'library-form');
});

test('parseArgs: --key=value inline', () => {
  const a = parseArgs(['--option', 'a=one.html', '--option', 'b=two.html']);
  assert.deepEqual(a.option, ['a=one.html', 'b=two.html']);
});

test('parseArgs: repeated option collects into array', () => {
  const a = parseArgs(['--scope', 'library.form', '--scope', 'tokens.color']);
  assert.deepEqual(a.scope, ['library.form', 'tokens.color']);
});

test('parseArgs: flag before value-taking key stays boolean', () => {
  const a = parseArgs(['--write', '--target', 'x'], ['write']);
  assert.equal(a.write, true);
  assert.equal(a.target, 'x');
});

test('parseArgs: positionals and --', () => {
  const a = parseArgs(['pos1', '--k', 'v', '--', '--not-a-flag']);
  assert.deepEqual(a._, ['pos1', '--not-a-flag']);
  assert.equal(a.k, 'v');
});

test('miniYamlList: single-quoted block sequence', () => {
  const y = "packages:\n  - 'apps/*'\n  - 'packages/*'\n";
  assert.deepEqual(miniYamlList(y), ['apps/*', 'packages/*']);
});

test('miniYamlList: double-quoted and bare items', () => {
  const y = 'packages:\n  - "apps/web"\n  - libs/ui\n';
  assert.deepEqual(miniYamlList(y), ['apps/web', 'libs/ui']);
});

test('miniYamlList: flow sequence and absent key', () => {
  assert.deepEqual(miniYamlList("packages: ['a/*', \"b\"]"), ['a/*', 'b']);
  assert.deepEqual(miniYamlList('other: 1\n'), []);
});

test('atomicWrite: writes file and leaves no .tmp residue', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dm-common-'));
  try {
    const target = path.join(dir, 'nested', 'out.json');
    atomicWrite(target, '{"ok":true}');
    assert.equal(fs.readFileSync(target, 'utf8'), '{"ok":true}');
    const nested = fs.readdirSync(path.join(dir, 'nested'));
    assert.deepEqual(
      nested.filter((f) => f.endsWith('.tmp')),
      [],
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('assertRelative: throws on absolute, passes relative', () => {
  assert.throws(() => assertRelative('/Users/x/thing'), /must be relative/);
  assert.throws(() => assertRelative('C:\\Users\\x'), /must be relative/);
  assert.equal(assertRelative('a/b/c'), 'a/b/c');
});

test('relFrom: produces a relative path', () => {
  const r = relFrom('/base/proj', '/base/proj/design-wiki/index.html');
  assert.equal(r, 'design-wiki/index.html');
});

test('sha256: stable hex digest', () => {
  assert.equal(sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('readJsonSafe: fallback on missing/broken', () => {
  assert.equal(readJsonSafe('/no/such/file.json', 'FB'), 'FB');
});

test('resolveTarget: refuses missing directory', () => {
  assert.throws(() => resolveTarget('/no/such/dir/here'), /does not exist/);
  const abs = resolveTarget(os.tmpdir());
  assert.equal(path.isAbsolute(abs), true);
});
