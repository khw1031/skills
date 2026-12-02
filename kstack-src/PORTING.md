# kstack 포팅 가이드

## 1. 개요

이 문서는 `cursor/plugins`의 `pstack` 플러그인을 일반 Agent Skills 번들 **`kstack`**으로 포팅한 `khw1031/skills` 유지보수 가이드다.
원본 `pstack`은 Cursor 플러그인 구조를 전제한다.
upstream이 제공하는 Claude Code 트리(`harness/pstack/claude-code/`)도 스킬 폴더 밖의 `../../docs/harness/claude-code.md`, `.claude-plugin/plugin.json`, `pstack:` 네임스페이스, 플러그인 등록 에이전트를 전제한다.
`npx skills`는 스킬 디렉터리만 설치하므로 외부 경로가 깨진다.
Codex CLI용 어댑터도 upstream에 없다.
이 포트는 Cursor 원본 `pstack/`에서 Claude Code와 Codex CLI 모두 동작하는 단일 Agent Skill 폴더(`skills/kstack/`)를 생성한다.

| 항목 | 값 |
| --- | --- |
| 포트 이름 | `kstack` (`pstack`의 비공식 Claude Code·Codex 호환 포트) |
| 원본 저장소 및 경로 | `https://github.com/cursor/plugins` (`pstack/`, `harness/pstack/claude-code/` 아님) |
| 저자 및 라이선스 | Lauren Tan / MIT |
| 고정 커밋 및 버전 | `398a4386fc824cb5e5aa538b156fccc93c73857a` (2026-12-01) / `pstack` v0.15.50 |
| 구성 규모 | 진입 스킬 1개(`kstack`), 내장 스킬 59개(upstream 파생 58개: upstream 59개 중 `make-bot-ui` 제외, 워크플로 34, 원칙 24, 어댑터 포인터 포함 26 + 로컬 1개: `unslop-ko`), 플레이북 22개, 플러그인 에이전트 2개 |
| 출력 위치 | `khw1031/skills` 저장소의 `skills/kstack/` |
| 설치 명령 | `npx skills add https://github.com/khw1031/skills/tree/main/skills/kstack -a claude-code -a codex` |

**원본 이름 `pstack`의 뜻(추론):** upstream의 README, 가이드, `plugin.json` 어디에도 `pstack`의 정의는 없다.
README의 `"i'm poteto ... pstack is my answer."`, 대표 스킬 `poteto-mode`, 마켓플레이스 `dyl-stack`("Dylan's agent style on top of pstack") 설명을 근거로 **"poteto's stack"**의 줄임말로 추론한다.

**단일 진입점 `kstack` 구조와 선택 이유:** `kstack`은 59개 스킬을 각각 등록하지 않고 `kstack` 스킬 1개로 설치한다.
사용자는 Claude Code에서 `/kstack <task>`(`poteto-mode` 실행) 또는 `/kstack <skill> <args>`를 입력하고, Codex에서는 `$kstack`으로 같은 인자를 전달한다.
라우터는 `mode`(`poteto-mode`), `help`(`poteto-help`), `setup`(`setup-pstack`), `principle <title>` 또는 `<title>`(`principle-<title>`) 별칭을 지원한다.
인자 없이 호출하면 짧은 메뉴만 답하고 멈춘다.
단일 진입점 구조를 택한 이유는 네 가지다.

- **네임스페이스 문법 제약:** 사용자가 `kstack:` 형식의 네임스페이스를 원했으나, Agent Skills 명세의 스킬 이름은 `[a-z0-9-]`만 허용한다. `:` 구분자는 Claude Code 플러그인 전용 네임스페이스다.
- **상호 참조 재작성 비용:** 58개 slug 전체에 접두사를 붙이면 `../name/`, `` `/name` ``, `**name** skill`, `poteto-mode`의 원칙 유도 규칙 등 upstream 본문 약 255곳을 치환해야 한다. `how`, `why`, `correct`, `teach` 같은 일반 영단어를 정규식으로 바꾸면 오치환 위험이 크고 upstream 문서와 영구히 어긋난다.
- **설치 시 폴더 평탄화:** `npx skills` 설치 후에는 폴더가 스킬 이름 기준으로 평탄화(`.agents/skills/<name>`, `.claude/skills/<name>`)되고 lock 키와 `/name`·`$name` 호출도 이름 기준이다. 소스 저장소에서 하위 폴더로 묶어 두는 것만으로는 다른 스킬과의 이름 충돌을 막을 수 없다.
- **충돌과 부분 설치 제거:** 단일 진입점 `kstack` 안에 59개 스킬을 `.skills/<name>/`로 묶으면 다른 스킬과의 이름 충돌과 일부 스킬만 설치해 허브 의존성이 깨지는 문제가 원천적으로 사라진다. 동시에 `.skills/` 아래에서 `../<name>/SKILL.md` 형제 경로가 원본 그대로 유지된다.

**탐색 동작 실측 결과:** Codex는 중첩된 `SKILL.md`를 재귀적으로 탐색한다(비숨김 중첩 폴더 `inner-a`를 넣으면 별도 스킬로 노출됨을 실측했다).
다만 Codex 스캐너는 `.`으로 시작하는 숨김 디렉터리를 건너뛰므로 `.skills/` 아래 59개 스킬은 카탈로그에 올라오지 않는다.
Claude Code는 최상위 스킬(`kstack`)만 등록하고 중첩 스킬은 등록하지 않는다.
`npx skills add ... --list`는 `kstack` 1개 스킬만 인식하며 설치 시 `.skills/` 하위 전체를 함께 복사한다.

포트 자체와 관련된 생성기(`scripts/port-kstack.mjs`), 소스 폴더(`kstack-src/`), 출력 폴더(`skills/kstack/`)는 모두 `kstack` 이름을 사용한다.
반면 upstream 원본을 그대로 추적하는 참조 사본(`.refs/pstack/`)과 그 관리 스크립트(`scripts/pstack-refs.mjs`)는 upstream 이름 `pstack`을 의도적으로 유지한다.

## 2. 구조

이 저장소에서 `kstack`과 관련된 위치는 네 곳이며 역할이 엄격히 나뉜다.

```text
.refs/.cache/cursor-plugins   (고정 커밋의 upstream git 캐시: skills, agents, adapter, README, guide, generator)
             +
        kstack-src/           (우리 쪽 변경분만 보관: lock, config, router, menu, adapters, PORTING.md, skills/<로컬 스킬>)
             |
             v  node scripts/port-kstack.mjs
       skills/kstack/         (생성 결과물, 단일 스킬, 커밋 대상, 직접 수정 금지)

.refs/pstack/                 (별도 학습용 사본: npx skills 설치 + skills-lock.json + 스킬별 CHANGELOG.md, 생성기 입력 아님)
```

1. **`.refs/.cache/cursor-plugins` (`.gitignore` 대상, 생성기 입력):** `cursor/plugins`의 git 캐시(`--filter=blob:none --no-checkout`)다. 생성기는 `kstack-src/upstream.lock.json`에 고정된 커밋에서 `pstack/` 전체(`skills/`, `agents/`, `docs/harness/`, `README.md`, `docs/guide/`, `plugin.json`, `LICENSE`)와 upstream 생성기(`scripts/generate-pstack-harness-trees.mjs`)를 추출한다. `scripts/pstack-refs.mjs`도 변경 diff 계산에 이 캐시를 공유한다.
2. **`kstack-src/` (커밋 대상, 생성기 입력):** upstream에 없는 우리 쪽 변경과 메타데이터, 그리고 kstack용으로 직접 쓴 로컬 스킬(`kstack-src/skills/<slug>/`)을 보관하는 디렉터리다. 이전 `ports/kstack/`에서 이름을 바꾸었다. 최상위에는 `SKILL.md`가 없고 로컬 스킬 폴더에만 있다. 2026-12-03 실측에서 `npx skills add <repo> --list`는 `kstack` 1개만 나열했고 `kstack-src/skills/unslop-ko`를 설치 대상으로 잡지 않았다. `--full-depth`를 주면 `.skills/` 아래 스킬이 모두 나열되고(변경 전 59개, 변경 후 60개) `kstack-src/skills/<slug>/`도 탐색된다(임시 사본에 넣은 `zz-test`가 나열됨을 실측). `unslop-ko`는 `.skills/unslop-ko`와 이름이 같아 하나로 합쳐져 나온다. `--full-depth`는 원래 숨김 폴더까지 여는 옵션이라 기본 목록과 설치 경로에는 영향이 없다.
3. **`skills/kstack/` (커밋 대상, 생성 결과물):** `scripts/port-kstack.mjs`가 생성하는 단일 스킬 폴더다. **절대 직접 수정하지 않는다.** 모든 수정은 `kstack-src/` 또는 `scripts/port-kstack.mjs`에 반영한 뒤 재생성한다.
4. **`.refs/pstack/` (`.gitignore` 대상, 별도 학습용 사본):** `scripts/pstack-refs.mjs`가 `npx skills`로 설치하고 `skills-lock.json`과 스킬별 `CHANGELOG.md`를 유지하는 upstream 원본 학습용 사본이다. 스킬 디렉터리만 들어 있어 에이전트·어댑터·가이드가 없으므로 생성기 입력으로 쓰지 않는다.

| 경로 | 역할 | 비고 |
| --- | --- | --- |
| `.refs/.cache/cursor-plugins` | 고정 커밋 추출과 diff 비교에 쓰는 upstream git 캐시 | `.gitignore` 대상, 생성기·`pstack-refs.mjs` 공용 |
| `kstack-src/upstream.lock.json` | upstream 저장소, 경로, 고정 커밋, 날짜, 버전, 생성기·어댑터 SHA-256 해시 기록 | `--bump`로 갱신 |
| `kstack-src/config.json` | 제외 스킬 목록(`exclude`)과 upstream 텍스트 치환용 `patches` 정의 | `make-bot-ui` 제외, 정확 1회 일치 패치 |
| `kstack-src/harness/codex.md` | Codex CLI용 독립 어댑터 원문 | 직접 유지보수 |
| `kstack-src/harness/claude-code.overrides.md` | upstream `claude-code.md` 뒤에 붙이는 단일 스킬 덮어쓰기 규칙 | 충돌 시 overrides 우선 |
| `kstack-src/router.md` | 단일 진입점 `skills/kstack/SKILL.md`의 상단 라우터 원문 | 생성 시 `Bundled skills` 카탈로그 첨부 |
| `kstack-src/menu.md` | 인자 없는 `/kstack`에 출력하는 한국어 메뉴 | 모든 내장 스킬(로컬 포함) 행 필수 |
| `kstack-src/skills/<slug>/` | kstack용 로컬 스킬 원본(현재 `unslop-ko`). `references/`, `LICENSE`까지 폴더 전체 | `.skills/<slug>/`로 그대로 복사, 3절 "로컬 스킬" 참고 |
| `kstack-src/PORTING.md` | 유지보수용 포팅 가이드 | 이 문서 |
| `scripts/port-kstack.mjs` | upstream git 캐시와 `kstack-src/`에서 `skills/kstack/`을 생성하는 스크립트 | 기본 쓰기, `--check`, `--bump` |
| `scripts/pstack-refs.mjs` | `.refs/pstack/` 초기화, 변경 확인, 갱신 및 포트 자동 bump 스크립트 | `init`, `check`, `update` (upstream 이름 유지) |
| `skills/kstack/` | 생성된 단일 Agent Skill(내장 스킬 59개 포함) | 커밋 대상, **직접 수정 금지** |
| `.refs/pstack/` | upstream 원본 스킬 학습과 `CHANGELOG.md` 추적용 설치 사본 | `.gitignore` 대상, 생성기 입력 아님 |

생성물 `skills/kstack/` 내부 배치:

- `skills/kstack/SKILL.md`: 유일한 진입점 라우터다. `kstack-src/router.md` 본문 뒤에 59개 내장 스킬의 이름과 설명을 `Workflows`(34개), `Principles`(24개), `Local`(1개) 표로 정리한 `## Bundled skills` 섹션을 붙인다.
- `skills/kstack/agents/openai.yaml`: `policy: {allow_implicit_invocation: false}`로 라우터를 Codex 암시적 카탈로그에서 숨긴다. 명시적 `$kstack` 호출은 정상 동작한다.
- `skills/kstack/harness/{claude-code,codex}.md`: 하네스 어댑터 2종을 루트에 각 1부씩 둔다.
- `skills/kstack/{LICENSE,README.md}`: upstream MIT `LICENSE` 1부와 생성기가 만든 번들 안내 문서다.
- `skills/kstack/.skills/<slug>/`: 숨김 폴더 `.skills/` 아래에 58개 upstream 스킬을 배치한다. 각 `SKILL.md`는 upstream frontmatter를 원문 그대로 유지하며, 본문 상단에 `kstack` 호환 고지 1줄(wrap 대상 26개는 `../../harness/*.md` 어댑터 포인터 1줄 추가)만 삽입한다. 개별 스킬별 `agents/openai.yaml`, `LICENSE`, 추가 frontmatter, 복제 어댑터는 두지 않는다. 예외는 로컬 스킬 `unslop-ko`로, upstream이 다른 MIT 원작(korean-humanizer, im-not-ai)의 고지를 보존해야 해서 자체 `LICENSE`를 둔다.
- `skills/kstack/.skills/poteto-mode/briefs/poteto-agent.md`, `skills/kstack/.skills/no-comments/briefs/comment-sicko.md`: 플러그인 에이전트에서 변환한 브리프 파일이다.
- `skills/kstack/.skills/poteto-help/{README.md,guide/*.md}`: `poteto-help` 안으로 복사한 upstream README와 가이드 문서다.
- `skills/kstack/.skills/unslop-ko/`: `kstack-src/skills/unslop-ko/`를 그대로 복사한 로컬 스킬이다. upstream 스킬이 아니므로 `kstack` 고지 줄과 어댑터 포인터가 없고, 예외적으로 자체 `LICENSE`(원작 MIT 고지 2건)와 `references/`를 둔다.

## 3. 생성기 동작

upstream `scripts/generate-pstack-harness-trees.mjs`는 `pstack/`에서 단일 타깃 `harness/pstack/claude-code/`만 출력한다.
전역 부수효과와 하드코딩된 `ROOT` 때문에 직접 import할 수 없다.
`scripts/port-kstack.mjs`는 항상 Cursor 원본 `pstack/`을 입력으로 삼고, `kstack-src/skills/`의 로컬 스킬을 따로 더한다.
`harness/pstack/claude-code/`는 원본에 포인터 줄만 추가한 복사본이므로 입력으로 쓰지 않는다.

**그대로 쓰는 요소:** `pstack/skills/**` 파일 바이트와 실행 비트(`0o755`/`0o644`) 보존, `.DS_Store`와 `node_modules` 제외, 22개 `TERMS` 정규식, `poteto-mode/scripts` 및 `statechart/scripts` 무수정 복사.

**경로 매핑 비교:**

| upstream `pstack/` | upstream `harness/pstack/claude-code/` | 포트 `skills/kstack/` |
| --- | --- | --- |
| `skills/<slug>/**` | `skills/<slug>/**` | `.skills/<slug>/**` (`exclude` 대상 제외) |
| `agents/poteto-agent.md` | `agents/poteto-agent.md` | `.skills/poteto-mode/briefs/poteto-agent.md` |
| `agents/comment-sicko.md` | `agents/comment-sicko.md` | `.skills/no-comments/briefs/comment-sicko.md` |
| `docs/harness/claude-code.md` | `docs/harness/claude-code.md` | `harness/claude-code.md` (+ `claude-code.overrides.md`, 1부) |
| (없음) | (없음) | `harness/codex.md` (1부) |
| (없음) | (없음) | `SKILL.md` (`router.md` + 59개 카탈로그), `agents/openai.yaml`, `README.md` |
| (없음, `kstack-src/skills/<slug>/**`) | (없음) | `.skills/<slug>/**` (로컬 스킬, 바이트·실행 비트 그대로) |
| `README.md`, `docs/guide/*.md` | `README.md`, `docs/guide/**`(이미지 포함) | `.skills/poteto-help/{README.md,guide/*.md}`(이미지 제외) |
| `LICENSE` | `LICENSE` | `LICENSE` (루트 1부) |
| `plugin.json` | `plugin.json`, `.claude-plugin/plugin.json` | 제외 |
| `.cursor-plugin/`, `.gitignore`, `assets/`, `automations/` | 제외 | 제외 |

**포트에서 바꾼 동작:**

- **Cursor 전용 스킬 제외(`exclude`):** `kstack-src/config.json`의 `exclude`로 `make-bot-ui`를 제외한다. 이 스킬은 Cursor Automations 웹훅과 Grok Bot 환경에서만 동작하기 때문이다. 고정 커밋 기준 내장 스킬은 58개이며, 이 중 어댑터 포인터가 붙는 wrapped 스킬은 26개다. `poteto-help`에서 `make-bot-ui`로 향하는 링크는 미포함 파일 규칙에 따라 `upstream.lock.json`의 고정 커밋 GitHub URL로 자동 치환된다.
- **단일 진입 라우터 생성(`SKILL.md`와 `agents/openai.yaml`):** `kstack-src/router.md` 뒤에 59개 내장 스킬의 `name`과 `description`을 `Workflows`(34개), `Principles`(24개), `Local`(1개) 표로 정리한 `## Bundled skills` 섹션을 붙여 `skills/kstack/SKILL.md`를 생성한다. `name: kstack`, `disable-model-invocation: true`, `license`, `compatibility`, `metadata`는 `router.md` frontmatter에 둔다. 라우터를 Codex 암시적 카탈로그에서 숨기기 위해 루트에 `agents/openai.yaml`(`policy: {allow_implicit_invocation: false}`) 1부를 생성한다.
- **숨김 폴더 `.skills/`와 원문 보존:** 58개 내장 스킬은 `.skills/<slug>/`에 두므로 개별 등록되지 않는다. 따라서 스킬별 `agents/openai.yaml`, 개별 `LICENSE`, 추가 frontmatter, 어댑터 복제가 모두 필요 없다(로컬 스킬 `unslop-ko`의 자체 `LICENSE`만 예외). 각 내장 스킬 `SKILL.md`는 upstream frontmatter를 원문 그대로 보존하고, 본문 첫 H1 아래(H1이 없는 4개 스킬 `bro`, `in-your-own-words`, `reframe`, `sharpen`은 frontmatter 바로 아래)에 `> kstack: pstack, made compatible with Claude Code and Codex. An unofficial port of cursor/plugins pstack (MIT, Lauren Tan).` 한 줄을 넣는다. `SKILL.md`에는 커밋 SHA를 넣지 않는다. `npx skills`는 `metadata.json`을 제외하므로 런타임 정보는 `metadata.json`에 두지 않는다.
- **`wrap` 기준 확대와 루트 공용 어댑터:** upstream `classify()`는 22개 `TERMS`나 링크 없는 `the **<name>** skill`, `` `/<name>` ``만 wrapped로 본다(upstream 59개 중 22개). 이 정규식은 `**<title>** principle skill` 표기와 링크 전용 형제 참조를 놓친다(`ketchup`, `ketchup-video`, `principle-explain-the-number`, `typescript-best-practices`, `blast-radius`). 포트는 Cursor 용어를 쓰거나 형제 스킬을 언급하는 모든 스킬, 그리고 `poteto-mode`, `poteto-help`, `no-comments`를 wrap 대상으로 포함한다. 고정 커밋 기준 대상은 `make-bot-ui`를 제외한 58개 중 26개다. 형제 참조는 `**name**`, `**title** principle`, `` `name` ``, `` `/name` ``, `../name/` 링크 다섯 형태로 잡는다. wrapped 26개 `SKILL.md`에는 `kstack` 고지 줄 바로 아래에 어댑터 포인터 1줄(`../../harness/claude-code.md`, `../../harness/codex.md`)을 넣는다. `harness/claude-code.md`는 upstream 원문 뒤에 `kstack-src/harness/claude-code.overrides.md`를 붙여 충돌 시 overrides가 우선하게 만들고, `harness/codex.md`는 `kstack-src/harness/codex.md`를 그대로 넣는다.
- **기본 모델 effort 하향(`high`):** 사용자 선호를 반영해, 모델 규칙 파일(`~/.claude/rules/pstack-models.md` 또는 `~/.codex/pstack-models.md`)에 해당 역할 줄이 없을 때 upstream 기본 slug가 `claude-opus-5-5-xhigh-fast` 또는 `claude-opus-5-5-xhigh`인 역할은 `xhigh` 대신 `high`를 사용한다. Claude Code에서는 `model: "opus"`, `effort: "high"`를 전달하며(실제 프로브에서 둘 다 생략된 사례를 막기 위해 둘 다 생략하지 않도록 명시), Codex에서는 `model`을 생략하고 `reasoning_effort: "high"`(V2에서는 `fork_turns: "none"` 필수)를 전달한다. `setup-pstack` 기본값도 해당 역할에 `opus high`(Codex는 감지된 모델 + `high`)를 기록한다. 그 외 slug는 원래 effort를 유지하며, 모델 규칙 파일에 해당 역할 줄이 있으면 규칙이 우선한다.
- **`briefs/` 폴더:** 스킬 설치만으로는 네이티브 에이전트를 등록할 수 없다. Codex는 설정 레이어에서만 역할을 읽고, Claude Code도 스킬 기반 자동 등록은 문서화되어 있지 않다. 브리프 파일은 `.skills/poteto-mode/briefs/poteto-agent.md`와 `.skills/no-comments/briefs/comment-sicko.md`에 둔다. `poteto-agent.md`의 `~/.cursor/plugins/` 및 `.cursor-plugin/plugin.json` 탐색 문장은 `kstack-src/config.json` 패치로 `kstack/.skills/poteto-mode/SKILL.md` 탐색 문장으로 교체한다. 기본 호출은 일반 서브에이전트 프롬프트 첫 줄에 `Read <abs path to kstack>/.skills/.../briefs/<agent>.md before anything else.`를 넣는 brief-by-path 방식이다.
- **`poteto-help` 가이드:** `pstack/README.md`와 `pstack/docs/guide/*.md`를 `.skills/poteto-help/README.md`와 `.skills/poteto-help/guide/`로 복사한다. `poteto-help/SKILL.md`의 Cursor·플러그인 설치 안내 문단(`pstack:` 접두사 포함)은 `kstack-src/config.json` 패치로 단일 진입점 `/kstack`·`$kstack` 안내로 교체한다. 가이드 본문은 Cursor 표현이 남아 있는 참고 문서로 제공한다.
- **링크 재작성:** 출력에 포함된 파일로 향하는 상대 링크(`README.md`, `docs/guide/*.md`, `docs/harness/claude-code.md`, 형제 스킬 등)는 매핑된 출력 경로 기준 상대 링크로 바꾼다. 형제 스킬 간 `../<slug>/...`는 유지되고 `docs/harness/claude-code.md`는 `../../harness/claude-code.md`로 연결된다. 가이드 이미지(`docs/guide/images/*`), `automations/benny/*`, `exclude` 대상 `make-bot-ui` 등 미포함 파일로 향하는 상대 링크는 `upstream.lock.json` 고정 커밋 SHA를 쓰는 GitHub URL로 바꾼다.
- **`LICENSE`와 `README.md`:** 단일 스킬 구조이므로 upstream `LICENSE`와 생성된 `README.md`를 루트 `skills/kstack/`에 각 1부씩 둔다.

**검증 게이트(하나라도 실패하면 `FAIL` 출력 후 종료 코드 1):**

1. **스킬 메타데이터:** 모든 내장 `SKILL.md`(로컬 포함)의 frontmatter 존재 여부, `name`과 폴더명 일치 및 `^[a-z0-9]+(?:-[a-z0-9]+)*$`·64자 이하 여부, `description` 존재 및 1024자 이하 여부, `description`이 한 줄인지(YAML 블록 스칼라 `>`·`|`나 들여쓴 이어지는 줄이면 카탈로그가 깨지므로 실패), `kstack-src/router.md`의 `name: kstack` 여부.
2. **양쪽 어댑터 완전성:** 사용 중인 모든 `TERMS` 키와 형제 라우팅 키(`Run another pstack skill`)가 `harness/claude-code.md`와 `harness/codex.md` 양쪽에 행을 갖는지 검사.
3. **신규 에이전트·하네스 문서 감지:** `pstack/agents/`에 매핑되지 않은 파일이 추가되거나 `pstack/docs/harness/`에 `claude-code.md` 외 파일이 추가되면 실패.
4. **패치 정합성:** `kstack-src/config.json`의 `patches` 원문 문자열이 정확히 1회 일치하지 않으면 실패. 패치 `replace`가 새로 넣는 상대 링크는 출력 안의 실제 파일을 가리켜야 한다(링크 경계 게이트는 upstream 원문의 죽은 링크를 건너뛰므로 따로 검사).
5. **링크 경계:** 출력된 모든 `.md`의 상대 링크가 `skills/kstack/` 밖(`..` 초과)으로 벗어나지 않고 출력 내부의 실제 파일이나 디렉터리를 가리키는지 검사. 로컬 스킬 파일은 예외 없이 검사한다.
6. **재현성(`--check`):** 디스크의 `skills/kstack/`과 생성 결과(로컬 스킬 포함)가 파일 목록·바이트·실행 비트까지 완전히 일치하는지 검사.
7. **로컬 스킬 이름:** `kstack-src/skills/<slug>/`에 `SKILL.md`가 없거나, slug가 upstream 스킬 이름(`exclude` 대상 포함)과 같거나, `principle-`로 시작하거나, `router.md`의 별칭(`mode`, `help`, `setup`, `principle`) 또는 원칙 제목(`principle-<title>`의 `<title>`)과 같으면 실패.
8. **메뉴 완전성:** 로컬 스킬을 포함한 모든 내장 스킬이 `kstack-src/menu.md`에 행을 가져야 한다.
9. **unslop 규칙 인용:** 로컬 스킬의 `.md`가 `unslop N` 형태로 unslop 규칙을 인용하면, 인용한 번호가 모두 렌더된 `.skills/unslop/SKILL.md`에 `N. `으로 존재해야 하고 unslop의 모든 규칙 번호를 빠짐없이 인용해야 한다. upstream이 unslop 규칙을 추가·삭제하면 `unslop-ko` 승계표를 고치라는 실패로 드러난다.

### 로컬 스킬 (`kstack-src/skills/`)

- **용도:** upstream pstack에 없는, kstack용으로 직접 쓴 스킬이다. 현재 `unslop-ko`(한국어 AI 티 제거) 1개다.
- **생성 방식:** 생성기가 `kstack-src/skills/<slug>/` 폴더 전체(`references/`, `LICENSE` 포함)를 `skills/kstack/.skills/<slug>/`로 바이트와 실행 비트 그대로 복사한다. upstream `skills` 목록과는 별도로 다루므로 `--bump`의 `REVIEW new skill`/`removed skill`에 잡히지 않고, upstream 경로를 읽는 단계(TERMS·형제 참조 분석, 링크 재작성)도 거치지 않는다.
- **고지와 포인터 없음:** pstack 포트가 아니므로 `> kstack: pstack, ... (MIT, Lauren Tan).` 고지 줄과 어댑터 포인터를 넣지 않는다. Cursor 용어를 쓰지 않으므로 어댑터가 필요 없다.
- **카탈로그와 문서:** 라우터 `## Bundled skills`에 별도 `### Local` 표(알파벳순)로 실리고 `Workflows`(34)와 `Principles`(24) 수는 그대로다. 생성 `README.md`와 카탈로그 머리말은 upstream 수와 로컬 수를 따로 적는다.
- **연결:** `unslop-ko`는 `kstack-src/config.json` 패치 1건으로 `.skills/unslop/SKILL.md` H1 바로 아래에 "Korean prose: follow unslop-ko instead" 한 줄을 넣어 연결한다. `unslop`을 인용하는 다른 스킬(`poteto-mode`, `technical-writing`, `teach` 등)은 고치지 않는다. `unslop`이 유일한 허브다. 라우터는 `.skills/` 폴더명 일치로 `/kstack unslop-ko ...`를 이미 처리하므로 별칭을 추가하지 않는다.
- **라이선스:** `unslop-ko/LICENSE`에 NomaDamas/k-skill(저작권자 이름이 빈 원문 그대로)과 epoko77-ai/im-not-ai의 MIT 전문을 원문 그대로 싣고, kstack용 수정분은 khw1031의 MIT라고 적는다. 원작 크레딧(happy-nut PR #311, blader/humanizer, Wikipedia "Signs of AI writing", 학술 인용)은 `references/ai-tell-taxonomy.md` 끝에 보존한다.
- **원작에서 뺀 것:** `npx @nomadamas/k-skill` instruct/read/files/update 안내, `korean-character-count`·`korean-spell-check`·`korean-slang-writing` 위임, Dolshoi/CloakBrowser 분기, 결제 등 hard rules 상용구, PERSONALITY AND SOUL 절(unslop 32와 의미 불변 철칙에 어긋남), 사실을 지어낸 Full Example.


### 메뉴 (menu.md)

- `kstack-src/menu.md`는 `agy`가 한 번 작성해 두고 수동으로 관리하는 한국어 메뉴이며, `skills/kstack/menu.md`로 복사된다.
- 사용자가 작업 없이 `/kstack`(Codex에서는 `$kstack`)만 입력하거나 `hmm`, `?`, `list`, `menu` 같은 단순 단어를 넣으면 라우터가 이 파일을 그대로 출력하고 어떤 스킬도 실행하지 않는다.
- 34개 워크플로 스킬과 로컬 스킬 `unslop-ko`(글 섹션)까지 35개가 각각 행으로 정리되며 `핵심` 한 줄 설명, `사용 예` 명령, `호출`(`자동`: `poteto-mode`가 호출, 16개, `unslop-ko`는 `unslop`을 거쳐 호출 / `직접`: 사용자가 이름을 지정, 19개) 열을 갖추고 24개 원칙 표도 함께 포함한다.
- 번들 스킬(로컬 포함)이 메뉴에 빠져 있으면 생성기가 `kstack-src/menu.md does not list <skill>` 오류로 실패하므로, 업스트림에 새 스킬이 추가되거나 로컬 스킬을 추가하면 메뉴 행도 함께 추가해야 한다.
- 2026-12-02 검증: Claude Code와 Codex에서 `/kstack hmm`을 실행해 121줄 메뉴 출력을 확인했으며, Codex는 명령어를 `$kstack`으로 변환해 출력했다.

## 4. 하네스 대응표

아래 표는 Cursor 원문 표현을 단일 스킬 환경의 Claude Code와 Codex CLI 0.173.0으로 대응시킨 기준이다.
실행 시점의 도구 스키마가 표와 다르면 항상 라이브 스키마가 허용하는 인자만 전달한다.

| Cursor (upstream 원문) | Claude Code (단일 스킬 `kstack`) | Codex CLI 0.173 (단일 스킬 `kstack`) |
| --- | --- | --- |
| `/name` 사용자 입력 | `/kstack <name> [args]` (`poteto-mode`는 `/kstack <task>`, 직접 `/<name>` 미등록) | `$kstack <name> [args]` (`poteto-mode`는 `$kstack <task>`, 직접 `$<name>` 미등록) |
| 다른 pstack 스킬 실행 | `.skills/<name>/SKILL.md`(번들 내부에서는 `../<name>/SKILL.md`)를 `Read`로 읽어 따름(미등록이므로 `Skill` 호출 금지, 누락 시 설치 손상 안내) | `../<name>/SKILL.md`(`<pstack>/<name>/SKILL.md`)를 읽어 따름(누락 시 설치 손상과 재설치 명령 안내, 임의 대체 금지) |
| `disable-model-invocation: true` | 라우터 `SKILL.md`에서 네이티브 지원(문서 확인), `.skills/` 하위 59개는 중첩 경로라 미등록 | 라우터 `agents/openai.yaml`로 암시적 노출 숨김, `.skills/` 하위 59개는 숨김 폴더 프루닝으로 카탈로그 미노출 |
| `Task` | `Agent` | `spawn_agent`(V2 `collaboration.`, V1 `multi_agent_v1.`) 후 `wait_agent` |
| `subagent_type: generalPurpose` | `"general-purpose"` | `agent_type` 생략 또는 `"default"`, 코드 편집은 `"worker"` |
| `readonly: true` | `"Explore"` + "파일 수정 금지" 지시, 완료 후 `git status` 확인 | `"explorer"` + "파일 수정 금지" 지시, 완료 후 `git status` 확인(샌드박스 강제 여부 미확인) |
| `subagent_type: "poteto-agent"` | `general-purpose` 첫 줄에 `Read <abs path to kstack>/.skills/poteto-mode/briefs/poteto-agent.md before anything else.` (선택 설치된 `~/.claude/agents/poteto-agent.md` 있으면 `"poteto-agent"`) | `default`/`worker` 첫 줄에 같은 읽기 지시(선택 설치된 `~/.codex/agents/poteto-agent.toml` 있고 스키마 허용 시 `agent_type: "poteto_agent"`) |
| `subagent_type: "comment-sicko"` | 같은 패턴으로 `<abs path to kstack>/.skills/no-comments/briefs/comment-sicko.md` 읽기 | 동일 |
| `model: claude-<fam>-<ver>-<effort>[-fast]` | `model: "<fam>"`, `effort: "<effort>"` (`-fast` 제거). 규칙 파일에 해당 역할 줄이 없어도 둘 다 생략 금지. `claude-opus-5-5-xhigh-fast`·`claude-opus-5-5-xhigh`는 kstack 기본값 `model: "opus"`, `effort: "high"` 사용(그 외 slug는 원래 effort 유지, 규칙 줄 우선) | `~/.codex/pstack-models.md` 역할 줄 사용. 없으면 `model` 생략하고 `reasoning_effort` 설정(`claude-opus-5-5-xhigh-fast`·`claude-opus-5-5-xhigh`는 `"high"`, 그 외는 slug의 effort 유지). 둘 중 하나라도 설정하면 V2에서 `fork_turns: "none"` 필수 |
| `gemini-*` 또는 타 벤더 좌석 | `model` 생략 후 생략 사실 명시 | 규칙에 다른 Codex 모델이 있으면 사용, 없으면 생략하고 벤더 검사 미실행 명시 |
| `auto` / `inherit-parent` | `model` 생략 | `model` 생략 |
| 모델 규칙의 역할 값 | `<alias> <effort>` (`setup-pstack` 기본값은 `claude-opus-5-5-xhigh(-fast)` 역할에 `opus high` 기록) | `<model> <effort>` (예: `gpt-6.1-sol high`, `setup-pstack` 기본값은 해당 역할에 `high` 기록) |
| `~/.cursor/rules/pstack-models.mdc` | `~/.claude/rules/pstack-models.md` (상시 로드, 문서 확인) | `~/.codex/pstack-models.md` (필요 시 직접 읽기) |
| `setup-pstack` 모델 탐색 | `Agent` 도구 스키마의 `model`/`effort` enum | `codex debug models` |
| `run_in_background: true` | 생략 | 생략하고 `wait_agent`로 결과 수집 |
| 팬아웃(동시 서브에이전트) 수 | 도구 자체 제한 없음 | 기본 동시 자식 3개. 배치 분할 또는 `[agents] max_concurrent_threads_per_session` 상향 |
| `environment: "cloud"`, 후보별 격리 | `isolation: "worktree"` | 워커 브리프에 `git worktree add` 전용 디렉터리 생성 지시 |
| `cloud_base_branch: <b>` | 브리프에 `<b>` 먼저 체크아웃 지시 | `<b>` 기준으로 워크트리 생성 |
| `resume` | 새 에이전트 생성 후 이전 결과 첨부 | V2 `followup_task`, V1 `send_input`/`resume_agent`, 불가 시 새 에이전트 |
| `file_attachments` | 브리프에 파일 경로 나열 | 브리프에 파일 경로 나열 |
| `AskQuestion` | `AskUserQuestion` (`-p` 모드에서는 일반 텍스트) | `request_user_input` 제공 시 사용, 없으면 일반 텍스트(`codex exec`에서는 질문 금지) |
| todolist 도구 | 제공 시 `TaskCreate`/`TaskUpdate` 또는 `TodoWrite`, 없으면 응답에 목록 유지 | 제공 시 `update_plan`, 없으면 응답에 목록 유지 |
| `.cursor/skills/`, `~/.cursor/skills/` | `.claude/skills/`, `~/.claude/skills/` | `.agents/skills/`, `~/.agents/skills/` |
| `.cursor/rules/*.mdc` 상시 적용 규칙 | `CLAUDE.md` 또는 `.claude/rules/*.md` | `AGENTS.md`, `~/.codex/AGENTS.md` |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json`, `<pstack>` | `<pstack>`은 `kstack/.skills/`, 어댑터는 `kstack/harness/`(설치된 `kstack/` 직접 편집 금지) | 동일 |
| `~/.cursor/projects/` 트랜스크립트 | `~/.claude/projects/<slug>/*.jsonl` | `~/.codex/sessions/**` (스키마 차이 가능, 최선 노력) |
| `/deslop`, `control-ui`, `control-cli` | 설치되어 있으면 사용, 없으면 수동 수행 후 명시 | 동일 |
| Automations, Bugbot 시작/설정, cloud-agent 대시보드, Project workers, Custom Mode, `/add-plugin`, `/in-cloud` | `Skipped in Claude Code: ...` 한 줄 출력(Bugbot 댓글은 일반 PR 리뷰로 처리, Project worker는 일반 서브에이전트, Custom Mode는 `/kstack <task>`로 대체) | `Skipped in Codex: ...` 한 줄 출력(Custom Mode는 `$kstack <task>`로 대체, 나머지 동일) |
| `/loop` | 번들 `/loop` 스킬 사용 | 미지원으로 추정, `Skipped in Codex: ...` 한 줄 출력 |
| 내장 PR 도구 | `gh pr create` | `gh pr create` |

## 5. Codex 고유 제약과 대응

아래 내용은 `codex-cli 0.173.0`(`rust-v0.173.0`) 소스 분석과 프로브 실측을 기준으로 정리했다.

- **`spawn_agent` V1/V2 분기(모델 카탈로그 결정):** 멀티에이전트 버전은 기능 플래그보다 모델 카탈로그가 주로 결정한다. 우선순위는 `features.multi_agent_v2` 활성화 시 V2, `agents.enabled = false` 시 비활성, 그 외 모델 카탈로그의 `multi_agent_version`, 마지막으로 `multi_agent` 시 V1 순이다. `codex features list`에 `multi_agent_v2`가 `false`여도 `gpt-6.1-sol`, `gpt-6.2-*`, `gpt-6-*`, `gpt-5.6-sol/terra`는 V2로 동작한다. `gpt-5.6-luna`와 `gpt-reserve`는 V1이다.
  - **V2 (`collaboration.spawn_agent`):** `task_name`과 `message`가 필수다. 선택 인자는 `agent_type`, `fork_turns`(`"all"` 기본 또는 `"none"`), `model`, `reasoning_effort`다. 형제 도구는 `followup_task`, `send_message`, `wait_agent`, `interrupt_agent`, `list_agents`다. 전체 히스토리 포크에서는 오버라이드가 거부되므로 `model`이나 `reasoning_effort`를 지정할 때 `fork_turns: "none"`을 함께 전달해야 한다. 자식도 자식을 생성할 수 있다.
  - **V1 (`multi_agent_v1.spawn_agent`):** `message` 또는 `items`, `agent_type`, `fork_context`, `model`, `reasoning_effort`를 받으며 필수 인자가 없다. 형제 도구는 `send_input`, `wait_agent`, `resume_agent`, `close_agent`다. 기본값은 스레드 6개, `max_depth = 1`이다. 이 때문에 V1에서는 `worker.md`의 중첩 생성이 막힐 가능성이 크다(추론).
  - **대응:** 어댑터에 V1/V2 인자를 모두 안내하되 항상 라이브 도구 스키마가 노출한 인자만 쓰도록 지시한다.
- **동시 자식 3개 제한:** V2 기본 동시 슬롯은 호출자 포함 4개이므로 자식 서브에이전트는 동시에 3개까지 실행된다. `arena`(러너 3 + 심판 1)나 `swarm`(N개)처럼 3개를 넘으면 배치로 나누어 실행하거나 `~/.codex/config.toml`의 `[agents] max_concurrent_threads_per_session`을 높인다.
- **같은 디렉터리 공유와 워크트리 부재:** `spawn_agent`에는 `cwd`나 격리 인자가 없다. 모든 에이전트가 같은 디렉터리를 공유한다(`subagent_thread_environments`는 개발 중 비활성). `codex exec --worktree`와 TUI 워크트리는 세션 단위 격리만 제공한다. 병렬 편집 시 각 워커 브리프에 `git worktree add <path> <base>`를 실행해 전용 경로에서만 작업하도록 지시한다. 읽기 전용 작업은 `agent_type: "explorer"`에 "파일 수정 금지" 지시를 붙이고 완료 후 `git status`를 확인한다(`explorer`의 샌드박스 강제 여부는 미확인).
- **custom agent TOML 제약:** Codex는 설정 레이어의 `[agents.<name>]` 테이블과 `<config_folder>/agents/*.toml`(`~/.codex/agents/`, 신뢰된 프로젝트 `.codex/agents/`)에서만 역할을 읽는다. 스킬 폴더 파일은 역할로 등록되지 않는다. TOML 스키마(`deny_unknown_fields`)는 `name`과 `developer_instructions`가 필수이며 `description`, `nickname_candidates`, `model`, `model_reasoning_effort`, `sandbox_mode` 등을 받는다. `model_reasoning_effort`를 고정한 역할은 호출 시 강도를 바꿀 수 없다. 신뢰되지 않은 프로젝트의 `.codex/agents/*.toml`은 로드되지 않으며 `-c 'projects."<path>".trust_level="trusted"'`로도 신뢰가 부여되지 않는다. 기본은 네이티브 등록 없이 `briefs/`를 읽는 brief-by-path 방식을 쓴다.
- **`$kstack` 호출 방식:** Codex는 `$name` 시길로 스킬을 명시 호출하고 TUI `/skills` 메뉴를 제공한다. 스킬별 `/name` 슬래시 커맨드는 없는 것으로 보인다(추론). 단일 진입점 구조에서는 `$kstack <skill> [args]` 또는 `$kstack <task>`로 호출하며, 어댑터와 `poteto-help` 패치에서 사용자 호출 표기를 `$kstack` 형식으로 대응시킨다.
- **숨김 폴더 `.skills/`와 `agents/openai.yaml`:** Codex 파서는 `SKILL.md` frontmatter에서 `name`, `description`, `metadata.short-description`만 읽고 `disable-model-invocation: true`를 무시한다. 또한 중첩된 `SKILL.md`를 재귀 탐색하지만 `.`으로 시작하는 숨김 디렉터리는 건너뛴다(비숨김 중첩 폴더 `inner-a`가 노출되고 `.skills/`가 노출되지 않음을 실측). 59개 설명(약 12,000자)을 모두 노출하면 소스 상의 8,000자 기본 상수·컨텍스트 2% 예산을 초과할 가능성이 크다(추론). 단일 진입점 구조에서는 59개 스킬을 `.skills/`에 두어 카탈로그에서 제외하고, 루트 `kstack` 라우터에만 `agents/openai.yaml`(`policy: {allow_implicit_invocation: false}`)을 두어 암시적 호출을 막는다. 숨긴 스킬도 `$kstack`으로 명시 호출하면 라우터 본문이 주입된다.
- **`AGENTS.md`만 상시 로드:** Codex는 `~/.codex/AGENTS.override.md`(없으면 `~/.codex/AGENTS.md`)와 프로젝트 루트부터 `cwd`까지의 `AGENTS.override.md`/`AGENTS.md`만 상시 로드하며 총 32 KiB 예산을 공유한다. `~/.codex/rules/`는 execpolicy `prefix_rule(...)` 용도이지 자연어 규칙 폴더가 아니다. 모델 설정을 `~/.codex/AGENTS.md`에 덧붙이지 않고 `~/.codex/pstack-models.md`에 저장해 필요할 때만 읽는다.
- **`update_plan` 기본 꺼짐:** `update_plan`은 `tools.update_plan.enabled` 플래그가 기본 꺼짐이라 일반 세션 도구 목록에 나타나지 않는다. 목표 도구(`create_goal` 등)는 단계 목록이 아니다. 어댑터는 `update_plan`이 제공될 때만 쓰고 없으면 응답 본문에 단계 목록을 유지하도록 지시한다.

## 6. upstream 업데이트 절차

### (a) 변경 확인

`node scripts/pstack-refs.mjs check`를 실행한다.
이 명령은 읽기 전용이다.
`npx skills`에는 check-only 모드가 없으므로 `.refs/pstack/skills-lock.json`에 기록된 각 스킬의 `commit`과 upstream `HEAD` 사이의 `git diff`를 비교해 `CHANGED`·`ADDED`·`REMOVED` 목록을 출력한다.
이어서 `kstack-src/upstream.lock.json`의 고정 커밋과 upstream `HEAD` 사이의 `pstack/` 전체 diff를 확인해 **`PORT` 줄**을 함께 출력한다.
이 `PORT` 줄 덕분에 `pstack/skills/`는 바뀌지 않고 어댑터(`docs/harness/claude-code.md`), 에이전트(`agents/`), 가이드, `plugin.json`만 바뀐 경우도 감지할 수 있다.
`.refs/pstack/`이 없다면 먼저 `node scripts/pstack-refs.mjs init`으로 초기화한다.
초기화는 `npx skills add https://github.com/cursor/plugins/tree/main/pstack/skills --skill '*' -a codex --copy -y`로 학습용 사본을 만든다.

### (b) `.refs/pstack/` 갱신, `CHANGELOG.md` 작성, 자동 포트 bump

`node scripts/pstack-refs.mjs update`를 실행한다(요약 생략 시 `--no-agy`).
스크립트는 아래 순서로 동작한다.

1. 각 스킬 폴더의 `CHANGELOG.md`를 임시 백업한다.
2. 변경 스킬에 `npx skills update -p -y`, 추가 스킬에 `npx skills add ... -a codex --copy -y`를 실행한다.
3. `.refs/pstack/.claude/`를 삭제한다.
4. `CHANGELOG.md`를 복원하고, 변경된 스킬마다 `git diff`를 바탕으로 `agy`(`gemini-4-neon-high`, 실패 또는 `--no-agy` 시 바뀐 파일 목록 fallback)가 요약한 간결한 한국어 변경 항목을 맨 위에 추가한다.
5. 마지막으로 `node scripts/port-kstack.mjs --bump <같은 커밋 SHA>`를 **자동 실행**해 `.refs/pstack/`과 `skills/kstack/`이 같은 upstream 커밋을 공유하도록 맞춘다.

`pstack/skills/`에 변경·추가 스킬이 없어 `update`가 조기 종료되었더라도 `PORT` 줄이 upstream `pstack/` 변경을 알리면 `node scripts/port-kstack.mjs --bump`를 수동으로 실행한다.

**`skills-lock.json` v2 구조와 `npx skills update` 실측 동작(`skills@1.10.0`):**

| 필드 | 의미 |
| --- | --- |
| `source` | 원본 저장소 식별자 |
| `ref` | 추적 브랜치 또는 참조 |
| `commit` | 해당 스킬이 설치·갱신된 시점의 커밋 SHA |
| `skillPath` | 하위 경로 설치 시 `pstack/skills/<name>/SKILL.md`로 고정 |
| `computedHash` | `npx skills update`가 변경 판단에 쓰는 콘텐츠 해시 |

- `npx skills update`는 `commit` SHA나 로컬 파일 수정 여부가 아니라 upstream 콘텐츠 해시와 `computedHash`를 비교한다.
- 해시가 바뀐 스킬은 폴더를 통째로 교체하므로 `CHANGELOG.md` 같은 추가 파일이 삭제된다. 이 때문에 `pstack-refs.mjs update`가 백업과 복원을 수행한다.
- `npx skills update`에는 에이전트 지정 옵션이 없어 `.refs/pstack/.claude/skills/` 사본도 함께 만든다. Claude Code가 이를 중첩 스킬로 읽을 수 있으므로 `pstack-refs.mjs update`가 `npx skills update` 직후 `.refs/pstack/.claude/`를 삭제한다.
- 해시가 같은 스킬은 건드리지 않으며 lockfile의 기존 `commit` 값도 그대로 남는다.

### (c) 수동 포트 재생성과 `REVIEW` / `FAIL` 처리

어댑터·에이전트만 바뀌었거나 특정 커밋으로 핀을 직접 옮길 때는 `node scripts/port-kstack.mjs --bump main`(또는 특정 커밋 SHA)을 실행한다.
스크립트는 `kstack-src/upstream.lock.json`의 핀을 갱신하고 `skills/kstack/`을 재생성한 뒤 검토가 필요한 `REVIEW` 줄이나 차단 사유인 `FAIL` 줄을 출력한다.

| 종류 | 발생 조건 | 대응 방법 |
| --- | --- | --- |
| `REVIEW` `generatorSha256` 변경 | upstream `generate-pstack-harness-trees.mjs` 수정 | `TERMS`, `classify()`, 링크·게이트 diff를 확인해 `scripts/port-kstack.mjs`에 반영 |
| `REVIEW` `adapterSha256` 변경 | upstream `docs/harness/claude-code.md` 수정 | `kstack-src/harness/claude-code.overrides.md` 충돌 여부를 점검하고 대응 변경을 `kstack-src/harness/codex.md`에 반영 |
| `REVIEW` 스킬 추가 / 삭제 | `pstack/skills/` 목록 변동 | 신규 스킬의 의존성·wrap·`exclude` 여부를 확인하고, 삭제 스킬 관련 `kstack-src/config.json` 패치를 정리 |
| `FAIL` `agents/` 또는 `docs/harness/` 신규 파일 | 플러그인 에이전트나 하네스 문서 추가 | 새 에이전트는 `scripts/port-kstack.mjs`에 `briefs/` 매핑과 패치 추가, 새 하네스 문서는 포트 반영 여부 판단 |
| `FAIL` 어댑터 행 누락 | 새 `TERMS` 키나 라우팅 키가 어댑터에 없음 | `kstack-src/harness/codex.md`와 `kstack-src/harness/claude-code.overrides.md`에 해당 행을 추가 |
| `FAIL` 패치 불일치 | `kstack-src/config.json` 패치 원문이 정확히 1회 일치하지 않음 | 아래 (d) 절차에 따라 `config.json` 수정 |
| `FAIL` 패치 링크 대상 없음 | 패치가 넣는 링크(예: `../unslop-ko/SKILL.md`)의 대상이 출력에 없음 | 로컬 스킬 폴더 이름이나 패치 링크를 바로잡음 |
| `FAIL` 로컬 스킬 이름 충돌 | upstream이 로컬 스킬과 같은 이름의 스킬(또는 원칙 제목·라우터 별칭)을 추가 | 로컬 스킬 이름을 바꾸고 `menu.md`, 패치 링크, `PORTING.md`를 함께 수정. upstream 스킬로 대체할 수 있으면 로컬 스킬을 삭제 |
| `FAIL` unslop 규칙 인용 | upstream `unslop`이 규칙 번호를 추가·삭제 | 아래 (g) 절차로 `unslop-ko` 승계표 갱신 |

### (d) patch 실패 시 `config.json` 수정

`kstack-src/config.json`의 `patches`는 원문 문자열 정확 1회 일치로 적용되며, 파일 경로는 출력 기준으로 적는다. 현재 패치 대상은 `.skills/poteto-mode/briefs/poteto-agent.md`, `.skills/poteto-help/SKILL.md`, `.skills/unslop/SKILL.md`(H1 `# Unslop\n\n` 뒤에 `unslop-ko` 안내 1줄) 3개다. 패치는 `kstack` 고지 줄을 넣은 뒤에 적용되므로 `unslop` 안내 줄은 H1과 고지 줄 사이에 놓인다.
upstream 문구가 바뀌어 패치가 실패하면 새 upstream 파일에서 바뀐 구간을 확인한다.
`kstack-src/config.json`의 대상 문자열과 치환문을 새 원문에 맞게 수정한 뒤 `node scripts/port-kstack.mjs`를 다시 실행한다.

### (e) 검증

1. `node scripts/port-kstack.mjs --check`로 바이트·실행 비트 일치와 모든 게이트 통과를 확인한다.
2. `npx skills add ./skills/kstack --list`(또는 `npx skills add . --list`)로 `kstack` 1개 스킬만 인식되는지 확인한다. `kstack-src/skills/`의 로컬 스킬 원본도 따로 나열되면 안 된다.
3. 어댑터나 주요 워크플로가 바뀌었으면 7절의 수용 테스트를 수행한다.

### (f) 커밋

`kstack-src/upstream.lock.json`, 변경된 `kstack-src/` 파일(`kstack-src/skills/` 포함), 수정된 `scripts/port-kstack.mjs`, 재생성된 `skills/kstack/`을 함께 커밋한다.
`.refs/`(`.refs/pstack/`, `.refs/.cache/`)는 gitignore 대상이므로 커밋하지 않는다.

### (g) 로컬 스킬 `unslop-ko` 재동기화

`unslop-ko`는 upstream 추적 대상이 아니므로 `pstack-refs.mjs`와 `--bump`가 자동으로 갱신하지 않는다. 다음 두 경우에 손으로 맞춘다.

1. **`unslop`이 바뀐 경우(`--bump` 후):** 규칙 번호가 추가·삭제되면 9번 게이트가 `FAIL ... cites unslop N` 또는 `does not cite unslop N`으로 알린다. 번호는 같고 문구만 바뀐 경우는 게이트가 잡지 못하므로, `--bump` 출력에 `unslop`이 포함되면 `git diff skills/kstack/.skills/unslop/SKILL.md`를 직접 읽는다. 어느 경우든 `kstack-src/skills/unslop-ko/SKILL.md`의 "unslop 승계표"에서 해당 규칙을 승계, 모드별 조정, 한국어 항목으로 대체, 적용 안 함 중 한 곳에 `unslop N (요지)` 형태로 넣거나 뺀다. H1이 바뀌어 패치가 실패하면 (d) 절차를 따른다.
2. **원작 korean-humanizer가 바뀐 경우:** `gh api 'repos/nomadamas/k-skill/compare/4e3bb066c8bce18d88e414d8606b8b24077e172d...main' --jq '[.files[]?.filename | select(startswith("korean-humanizer/"))]'`로 기록된 원작 커밋 이후 바뀐 파일을 확인한다(빈 배열이면 변경 없음, 2026-12-03 기준 빈 배열). 바뀌었으면 `korean-humanizer/instruction.md`, `korean-humanizer/references/ai-tell-taxonomy.md`의 diff를 읽는다. 패턴·심각도·가드 변경 중 받아들일 것만 `kstack-src/skills/unslop-ko/`의 `SKILL.md`(S1 목록, 철칙), `references/ai-tell-taxonomy.md`(전체 표), `references/edit-workflow.md`(절차, 등급, 예시)에 옮긴다. 외부 CLI·다른 k-skill 스킬 위임은 계속 뺀다. 원작 커밋 SHA는 `SKILL.md` 출처 절, `references/ai-tell-taxonomy.md` 머리말, `LICENSE` 머리말 3곳에 함께 고친다. 원작 `LICENSE`가 바뀌었으면 `LICENSE`의 해당 원문 블록을 새 원문으로 통째로 교체한다.
3. 고친 뒤 `node scripts/port-kstack.mjs`와 `--check`를 실행하고, `grep -rn '[—–]' kstack-src/skills/unslop-ko`로 줄표가 Before 예시와 규칙 설명에만 남았는지 확인한다.

## 7. 검증 체크리스트(수용 테스트)

**2026-12-02 실측 결과 (이전 스킬별 구조 `skills/kstack/<slug>/`, 고정 커밋 `398a4386fc82`):**

| 항목 | 결과 |
| --- | --- |
| 설치·목록 (`--list`, 로컬 설치) | 통과. `npx skills add <repo> --list`에 `kstack` 스킬만 표시(`.refs/`·`temp-skills/` 중복 없음). 로컬 설치본이 `agents/openai.yaml`, `LICENSE`, `briefs/`, `harness/`를 포함해 바이트 단위로 동일 |
| Claude Code `/poteto-mode` Investigation | 통과. 어댑터, 플레이북, 원칙을 읽고 읽기 전용으로 수행 |
| Claude Code `poteto-agent` 브리프 생성 | 통과(비고 수정 완료). `Agent {subagent_type: "general-purpose", prompt: "Read <abs>/briefs/poteto-agent.md before anything else. ..."}`로 호출했고 자식이 브리프의 H1 `# Poteto subagent`를 응답. 당시 `model`과 `effort`가 모두 생략되어 `claude-code.overrides.md`에 기본 slug 사용 규칙(둘 다 생략 금지)을 추가해 수정(이후 기본 effort를 `high`로 조정) |
| Claude Code `/arena` | 통과. 후보 3개(`fable` `high`, `opus` `high`, 세션 모델 `xhigh`)와 `Explore` 교차 심판 실행, 결과물 `src/median.js` 검증 완료($4.02) |
| Claude Code `/swarm` | 통과. `isolation: "worktree"`, `opus` `low` 워커 2개 실행 후 통합, 테스트 통과($1.15) |
| Codex `$poteto-mode` Investigation | 통과. `harness/codex.md`, `worker.md`, 브리프, `~/.codex/pstack-models.md`를 읽고 읽기 전용으로 수행 |
| Codex `poteto-agent` 생성 | 통과. 세션 기록상 부모는 어댑터만 읽고 `spawn_agent {task_name, fork_turns: "none", message}`를 호출, 자식 스레드(`depth: 1`, `parent_thread_id` 기록)가 브리프 → `worker.md` → `poteto-mode` `SKILL.md` → 어댑터 순으로 읽음 |
| Codex `$arena` | 통과. `candidate_1..3`과 `cross_judge` 서브에이전트 4개를 동시 자식 3개 제한에 따라 배치로 분할 실행, 어댑터 규칙대로 `"Cross-vendor judging was unavailable"`을 보고하고 3번 후보를 선택 |
| Codex `$swarm` | 통과. `sum_initial_value`, `sum_tests` 서브에이전트가 어댑터 지시대로 각각 전용 `git worktree add` 디렉터리에서 작업 후 통합, 테스트 통과, 워크트리 정리 완료 |
| 미실행 | GitHub 하위 경로 설치 URL(저장소 푸시 필요) |

**단일 진입점 구조 실측 (2026-12-02, 고정 커밋 `398a4386fc82`):**

| 항목 | 결과 |
| --- | --- |
| 설치 | `npx skills add <repo> -a claude-code` / `-a codex` 모두 lock에 `kstack` 1개만 기록, `.skills/` 포함 `SKILL.md` 59개 복사(2026-12-03 `unslop-ko` 추가 후 임시 프로젝트에 `-a claude-code`로 재측정: 60개, `unslop-ko/` 바이트 동일) |
| 카탈로그 | Claude Code와 Codex 모두 번들 스킬을 하나도 나열하지 않음(`NONE`). `kstack` 자신도 자동 호출이 꺼져 있어 명시 호출로만 실행 |
| 링크 | 출력 안 상대 링크 0건 깨짐 |
| Claude Code `/kstack <조사 작업>` | 통과. 어댑터 → `.skills/poteto-mode/SKILL.md` → 플레이북·원칙 순서로 읽음. `Agent {subagent_type: "general-purpose", model: "opus", effort: "high"}`, 자식이 `worker.md` → brief → `poteto-mode/SKILL.md`를 읽고 추적. 코드 무변경, $2.69 |
| Codex `$kstack <조사 작업>` | 통과. 어댑터와 brief를 읽고 `spawn_agent {task_name: "poteto_agent", fork_turns: "none", reasoning_effort: "high"}` 호출, `depth: 1` 자식 세션 기록. 코드 무변경 |

**로컬 스킬 `unslop-ko` 추가 실측 (2026-12-03, 고정 커밋 `398a4386fc82`):**

| 항목 | 결과 |
| --- | --- |
| 생성·재현성 | `node scripts/port-kstack.mjs` 후 `--check` 종료 코드 0. `.skills/unslop-ko/`가 `kstack-src/skills/unslop-ko/`와 바이트 동일. 임시 사본에서 실행 파일을 넣어 `0o755` 보존과 권한 변경 시 `--check` 드리프트 검출 확인 |
| 새 게이트 | 임시 사본에서 upstream 이름(`unslop`), 제외 스킬 이름(`make-bot-ui`), 별칭(`mode`), 원칙 제목(`experience-first`), `principle-` 접두사, `unslop 99` 인용과 규칙 누락, 메뉴 행 삭제, 패치 링크 오타, 로컬 스킬 내부 깨진 링크, 블록 스칼라·줄바꿈 description, `SKILL.md` 없는 폴더를 각각 넣어 모두 `FAIL` 확인 |
| `--bump` 잡음 | 캐시를 복사한 임시 사본에서 `--bump <현재 고정 커밋>` 실행: `REVIEW` 줄 없음, 파일 변화 없음 |
| 설치·목록 | `npx skills add <repo> --list`와 `npx skills add ./skills/kstack --list` 모두 `kstack` 1개. `--full-depth`는 60개(`.skills/` 59개 포함, 변경 전 59개. `kstack-src/skills/<slug>/`도 탐색되지만 `unslop-ko`는 같은 이름으로 합쳐짐). `-a claude-code` 설치 시 `SKILL.md` 60개, `unslop-ko/` 바이트 동일 |
| 스모크(Claude Code 서브에이전트, 기대 결과 미제공) | AI 티 가득한 보도자료(10문장, 챗봇 잔재 3문장)는 예상 변경률 6/7 = 86%로 가드 중단, 원문 유지, 탐지표와 전면 재작성 여부 질문. 이효석 「낙엽을 태우면서」 첫 문단(기억에서 옮겨 원문과 다를 수 있음)은 0/5 = 0%, 등급 A로 그대로 둠. 작성 모드 답변은 다섯 문장, 줄표·등급 보고 없음 |
| 미실행 | Codex에서 `$kstack unslop-ko` 실행, `poteto-mode`가 한국어 답변에 `unslop`을 거쳐 `unslop-ko`를 읽는지 실제 세션 확인 |

**공통 확인:**

- [ ] `node scripts/port-kstack.mjs --check`가 오류 없이 통과한다.
- [ ] `npx skills add ./skills/kstack --list`가 `kstack` 1개 스킬만 표시한다.
- [ ] 실제 `npx skills add` 설치 후 `kstack/` 안에 `agents/openai.yaml`, `LICENSE`, `harness/{claude-code,codex}.md`, `.skills/`(59개 스킬과 `briefs/`, `unslop-ko/{LICENSE,references/}`, `poteto-help/{README.md,guide/}`)가 보존되어 있다.

**Claude Code 수용 테스트:**

- [ ] 등록 스킬 목록에 `kstack`만 노출되고 `.skills/` 아래 59개는 별도 스킬로 등록되지 않는다. `/kstack`을 인자 없이 호출하면 메뉴를 답하고, `/kstack <task>`와 `/kstack how ...`가 라우터를 거쳐 동작한다.
- [ ] 읽기 전용 플레이북 실행: `/kstack`으로 코드베이스 구조 파악(`poteto-mode` Investigation 플레이북)을 실행해 `harness/claude-code.md` 참조, `.skills/poteto-mode/SKILL.md`와 `../<name>/SKILL.md`의 `Read` 로드, 완료 후 `git status` 무변경을 확인한다.
- [ ] 서브에이전트 확인: `/kstack how ...` 실행 시 `Agent` 도구가 `subagent_type: "Explore"`로 호출되고 파일 변경 없이 설명을 반환한다.
- [ ] 선택 확인: 간단한 버그 수정 1회로 `.skills/poteto-mode/briefs/poteto-agent.md`와 `worker.md` 읽기 지시 및 기본 effort(`model: "opus"`, `effort: "high"`) 전달을 확인한다.

**Codex CLI 수용 테스트:**

- [ ] 카탈로그에서 `kstack`(`agents/openai.yaml`)과 `.skills/` 아래 59개 스킬이 모두 숨겨지고 `$kstack <task>`, `$kstack how ...` 명시 호출 시 라우터 본문이 주입된다.
- [ ] 읽기 전용 플레이북 실행: `$kstack`으로 Investigation 플레이북을 실행해 `harness/codex.md` 참조, `.skills/<name>/SKILL.md` 및 `../<name>/SKILL.md` 읽기, 완료 후 `git status` 무변경을 확인한다.
- [ ] Codex 서브에이전트 생성 확인: `$kstack how ...` 실행 시 라이브 스키마에 맞는 `spawn_agent`(V2 `collaboration.spawn_agent` 또는 V1 `multi_agent_v1.spawn_agent`)와 `wait_agent`가 호출된다. V2에서 `model`이나 `reasoning_effort`를 넘길 때 `fork_turns: "none"`이 함께 전달되고 기본 effort가 `"high"`인지 확인한다. 비대화식 `codex exec` 실행 시 stdin 대기 차단을 막으려 `< /dev/null`을 붙인다.
- [ ] 선택 확인: `$kstack arena`(동시 3개 제한 배치 동작)와 `$kstack swarm`(`git worktree add` 브리프 규약)을 각 1회 실행한다.

## 8. 알려진 위험과 미검증 항목

| 우선순위 | 위험 / 미검증 항목 | 세부 내용 및 대응 방향 |
| --- | --- | --- |
| 1 | 런타임 라우터·어댑터 의존성 | 포트의 동작은 모델이 라우터 지시에 따라 내장 `SKILL.md` 전문과 어댑터 표를 읽고 따르는지에 달려 있다. 이전 스킬별 구조에서는 양쪽 하네스에서 `poteto-mode` Investigation, `poteto-agent` 브리프 생성, `arena`, `swarm`을 실측했다(7절). 단일 진입점 구조에서도 런타임 준수가 모델 해석에 의존하는 구조적 위험은 남는다. |
| 2 | 숨김 폴더 `.skills/` 스캐너·설치기 의존성 | 단일 진입점 격리는 Codex 스캐너가 숨김 디렉터리를 건너뛰고 Claude Code가 중첩 스킬을 등록하지 않으며 `npx skills`가 `.skills/`를 복사하는 현재 동작에 의존한다. 두 하네스나 `npx skills` 업데이트로 숨김 폴더 정책이 바뀌면 스킬이 중복 노출되거나 누락될 수 있다. |
| 3 | Codex 팬아웃과 중첩 깊이 제한 | V2 기본 동시 자식은 3개뿐이어서 `arena`(3+1)와 `swarm`(N)의 동시 생성 계약이 배치로 바뀐다. V1의 `max_depth = 1`은 `worker.md`의 중첩 생성을 깨뜨릴 가능성이 크다(추론). |
| 4 | Codex 서브에이전트 격리 부재 | 병렬 쓰기 워커가 같은 체크아웃을 공유한다. 브리프의 `git worktree add` 규약은 강제가 아닌 권고다. |
| 5 | 모델 역할 체계 약화와 `setup-pstack` 드리프트 | 두 하네스 모두 교차 벤더 패널 규칙이 성립하지 않고 Codex에서는 Cursor 기본 모델 slug가 무의미하다. `setup-pstack` 1·3b·5단계는 오버레이 비중이 가장 커 드리프트 위험이 높다. |
| 6 | Codex 모델 규칙 비자동 로드 | `~/.codex/pstack-models.md`가 상시 로드되지 않으므로 스킬이 읽기를 건너뛰면 조용히 기본 모델로 동작한다. |
| 7 | Codex 커스텀 에이전트 로더 부분 미검증 | 신뢰 부여된 프로젝트의 `.codex/agents/` 로딩은 실측하지 않았고, `~/.codex/agents/`도 소스 분석으로만 확인했다. |
| 8 | Claude Code 일부 문서 기반 미실측 항목 | 일반 스킬 로드와 미지 frontmatter(`license`, `compatibility`, `metadata`) 허용, `Agent`(`general-purpose`, `Explore`, `isolation: "worktree"`) 실행은 이전 구조에서 실측했다. 반면 `~/.claude/rules/` 자동 로드, `disable-model-invocation`의 `Skill` 차단, 선택 설치 사용자 에이전트 `subagent_type`은 여전히 문서 확인 수준이며 별도 실측이 필요하다. |
| 9 | upstream 잔존 공백 계승 | `cursor-team-kit` 스킬(`/deslop`, `control-ui`, `control-cli`)은 미설치 시 수동 처리해야 한다. 가이드와 README는 Cursor 표현이 남아 있다(Cursor 전용인 `make-bot-ui`는 `kstack-src/config.json` `exclude`로 제외했으며 `poteto-help`의 링크는 고정 커밋 GitHub URL로 연결된다). |
| 10 | 용량과 외부 런타임 의존성 | `statechart`는 약 4.5 MB(약 500개 파일)이며 Node 22.18 이상, Bun 또는 Deno가 필요하다. `poteto-mode/scripts`는 `bun`, `commander`, `gh`가 필요하다. |
| 11 | Codex 모델 카탈로그 기반 드리프트 | Codex 도구명과 인자는 모델 카탈로그가 결정하므로 모델·CLI 업데이트만으로 바뀔 수 있다. 어댑터는 V1/V2를 모두 적되 라이브 스키마를 우선하도록 유지해야 한다. |
| 12 | 로컬 스킬 `unslop-ko` 수동 동기화 | upstream 추적 대상이 아니라 `unslop`의 문구 변경이나 원작 korean-humanizer 변경이 자동 반영되지 않는다. 규칙 번호 변경만 9번 게이트가 잡으므로 6절 (g) 절차로 손으로 맞춘다. |
| 13 | `unslop-ko` 런타임 준수와 가드 체감 | 한국어 판별, 작성·편집 모드 선택, 변경률 계산은 모델 해석에 달려 있다. 가드 때문에 거의 전부 AI식인 초안은 고치지 않고 재작성 허락을 먼저 묻는다(스모크에서 확인). 이 한 번의 왕복이 불편하면 `references/edit-workflow.md`의 가드 문구를 조정한다. |
