#!/usr/bin/env node
// design-manager.mjs — CLI dispatcher for the design-manager skill.
// Node >= 18, stdlib only. Offline: no network and no subprocess spawning.
//
// Every subcommand: --target PATH, stdout by default, writes only with
// --write, --json for machine output. Exit-code constants live in common.mjs.

import { parseArgs, EXIT } from './lib/common.mjs';

// Subcommand registry. `module` is a lib file lazily imported only when the
// subcommand actually runs, so a missing sibling module never breaks --help.
// `handler` is the exported function name in that module.
const COMMANDS = {
  detect: {
    module: './lib/detect.mjs',
    handler: 'detect',
    summary: '대상 프로젝트의 패키지 매니저/모노레포/프레임워크/CSS 스택/UI 라이브러리를 탐지한다.',
    usage: 'detect --target PATH [--json] [--write] [--allow-low-confidence]',
  },
  'wiki-init': {
    module: './lib/wiki.mjs',
    handler: 'wikiInit',
    summary: 'design-wiki/ 를 초기화한다 (wiki.json, references.jsonl, decisions/).',
    usage: 'wiki-init --target PATH [--write]',
  },
  'wiki-status': {
    module: './lib/wiki.mjs',
    handler: 'wikiStatus',
    summary: '기록된 결정과 상태를 요약한다.',
    usage: 'wiki-status --target PATH [--json]',
  },
  'wiki-gate': {
    module: './lib/wiki.mjs',
    handler: 'wikiGate',
    summary: '화면을 만들기 전 게이트: topic/scope에 걸린 결정 제약을 반환하고 (exit 3 = 제약 있음), rules.md가 있으면 알린다.',
    usage: 'wiki-gate --target PATH --topic TOPIC [--scope DOTTED ...] [--json]',
  },
  'ref-add': {
    module: './lib/wiki.mjs',
    handler: 'refAdd',
    summary: 'references.jsonl 에 레퍼런스(링크 + 해석)를 append 한다.',
    usage: 'ref-add --target PATH --url URL --interpretation TEXT [--title T] [--tag T ...] [--license L] [--asset PATH] [--write]',
  },
  'wiki-propose': {
    module: './lib/wiki.mjs',
    handler: 'wikiPropose',
    summary: '여러 안을 낼 때 옵션(2개 이상, 보통 3~4개)을 proposed 상태로 기록한다. 사용자가 더 좁혀 달라고 하면 --narrows로 앞 제안을 잇는다.',
    usage: 'wiki-propose --target PATH --topic TOPIC --question Q --option a=FILE ... [--narrows ID --picked a [--picked c] [--narrow-note TEXT]] [--scope DOTTED ...] [--supersedes ID] [--write]',
  },
  'wiki-decide': {
    module: './lib/wiki.mjs',
    handler: 'wikiDecide',
    summary: '사람의 선택 + 이유로 결정을 decided 상태로 확정한다.',
    usage: 'wiki-decide --target PATH --decision ID --chosen a --reason TEXT --actor human:LABEL [--reason-status STATUS] [--write]',
  },
  'wiki-view': {
    module: './lib/view.mjs',
    handler: 'wikiView',
    summary: 'design-wiki/index.html 과 결정별 시안 나란히 비교 페이지(decisions/<id>/compare.html)를 생성한다 (상대 링크 전용).',
    usage: 'wiki-view --target PATH [--write]',
  },
  'wiki-audit': {
    module: './lib/wiki.mjs',
    handler: 'wikiAudit',
    summary: '정본/hash/불변식 무결성을 검사한다 (변조 시 exit 2).',
    usage: 'wiki-audit --target PATH [--json]',
  },
  scaffold: {
    module: './lib/scaffold.mjs',
    handler: 'scaffold',
    summary: '탐지 결과/결정에 맞춰 디자인 시스템 라이브러리를 스캐폴딩한다.',
    usage: 'scaffold --target PATH [--form FORM] [--adapter ADAPTER] [--path PATH] [--force] [--write]',
  },
  'tokens-sync': {
    module: './lib/scaffold.mjs',
    handler: 'tokensSync',
    summary: 'tokens.json (DTCG) 을 tokens.css (--ds-* 변수) 와 어댑터 훅으로 materialize 한다.',
    usage: 'tokens-sync --target PATH [--write]',
  },
};

const FLAGS = ['json', 'write', 'force', 'allow-low-confidence', 'help', 'h'];

function topLevelHelp() {
  const lines = [];
  lines.push('design-manager — UI 작업의 진입점: 스택 탐지 · 결정 게이트형 design-wiki · 실제 라이브러리 패키지.');
  lines.push('');
  lines.push('Usage: design-manager <subcommand> --target PATH [options]');
  lines.push('');
  lines.push('공통 옵션: --target PATH (필수) · --json · --write (없으면 dry-run/stdout) · --help');
  lines.push('Exit codes: 0 ok · 1 usage · 2 validation/refusal · 3 gate/conflict · 4 abstain');
  lines.push('');
  lines.push('Subcommands:');
  const width = Math.max(...Object.keys(COMMANDS).map((k) => k.length));
  for (const [name, def] of Object.entries(COMMANDS)) {
    lines.push(`  ${name.padEnd(width)}  ${def.summary}`);
  }
  lines.push('');
  lines.push('자세한 사용법: design-manager <subcommand> --help');
  return lines.join('\n');
}

function subHelp(name) {
  const def = COMMANDS[name];
  return [`design-manager ${name}`, '', def.summary, '', `Usage: design-manager ${def.usage}`].join('\n');
}

async function main(argv) {
  const sub = argv[0];

  if (!sub || sub === '--help' || sub === '-h' || sub === 'help') {
    process.stdout.write(topLevelHelp() + '\n');
    return EXIT.OK;
  }

  const def = COMMANDS[sub];
  if (!def) {
    process.stderr.write(`unknown subcommand: ${sub}\n\n`);
    process.stderr.write(topLevelHelp() + '\n');
    return EXIT.USAGE;
  }

  const args = parseArgs(argv.slice(1), FLAGS);
  if (args.help || args.h) {
    process.stdout.write(subHelp(sub) + '\n');
    return EXIT.OK;
  }

  const mod = await import(def.module);
  const fn = mod[def.handler];

  try {
    const code = await fn(args);
    return typeof code === 'number' ? code : EXIT.OK;
  } catch (err) {
    // A resolveTarget failure (missing / non-directory --target) is a bad
    // invocation — report it uniformly as a usage error across subcommands.
    const msg = err && err.message ? err.message : String(err);
    if (/does not exist|not a directory/.test(msg)) {
      process.stderr.write(`${msg}\n`);
      return EXIT.USAGE;
    }
    throw err;
  }
}

main(process.argv.slice(2))
  .then((code) => {
    process.exitCode = code;
  })
  .catch((err) => {
    process.stderr.write(`error: ${err && err.message ? err.message : err}\n`);
    process.exitCode = EXIT.VALIDATION;
  });
