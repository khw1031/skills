# kstack 포팅 가이드

## 1. 개요

이 문서는 `cursor/plugins`의 `pstack` 플러그인을 일반 Agent Skills 번들 **`kstack`**으로 포팅한 `khw1031/skills` 유지보수 가이드다.
원본 `pstack`은 Cursor 플러그인 구조를 전제한다.
upstream이 제공하는 Claude Code 트리(`harness/pstack/claude-code/`)도 스킬 폴더 밖의 `../../docs/harness/claude-code.md`, `.claude-plugin/plugin.json`, `pstack:` 네임스페이스, 플러그인 등록 에이전트를 전제한다.
`npx skills`는 스킬 디렉터리만 설치하므로 외부 경로가 깨진다.
Codex CLI용 어댑터도 upstream에 없다.
이 포트는 Cursor 원본 `pstack/`에서 Claude Code와 Codex CLI 모두 동작하는 독립 스킬 디렉터리(`skills/kstack/<slug>/`)를 생성한다.

| 항목 | 값 |
| --- | --- |
| 포트 컬렉션 이름 | `kstack` (`pstack`의 비공식 Claude Code·Codex 호환 포트) |
| 원본 저장소 및 경로 | `https://github.com/cursor/plugins` (`pstack/`, `harness/pstack/claude-code/` 아님) |
| 저자 및 라이선스 | Lauren Tan / MIT |
| 고정 커밋 및 버전 | `398a4386fc824cb5e5aa538b156fccc93c73857a` (2026-12-01) / `pstack` v0.15.50 |
| 구성 규모 | upstream 스킬 59개(커맨드 35, 원칙 24) 중 `make-bot-ui` 제외 → 생성 스킬 58개(커맨드 34, 원칙 24, 어댑터 포함 26개), 플레이북 22개, 플러그인 에이전트 2개 |
| 출력 위치 | `khw1031/skills` 저장소의 `skills/kstack/<slug>/` |
| 설치 명령 | `npx skills add https://github.com/khw1031/skills/tree/main/skills/kstack --skill '*' -a claude-code -a codex -g` |

**원본 이름 `pstack`의 뜻(추론):** upstream의 README, 가이드, `plugin.json` 어디에도 `pstack`의 정의는 없다.
README의 `"i'm poteto ... pstack is my answer."`, 대표 스킬 `poteto-mode`, 마켓플레이스 `dyl-stack`("Dylan's agent style on top of pstack") 설명을 근거로 **"poteto's stack"**의 줄임말로 추론한다.

**컬렉션 이름 `kstack`과 원본 slug 유지 이유:** 포트 컬렉션 이름은 `pstack`에서 사용자의 포트 이름인 **`kstack`**으로 변경했다.
이에 따라 출력 경로(`skills/kstack/<slug>/`), 생성기(`scripts/port-kstack.mjs`), 소스·설정 폴더(`ports/kstack/`)는 모두 `kstack` 이름을 사용한다.
반면 upstream 원본을 그대로 추적하는 참조 설치본(`.refs/pstack/`)과 그 관리 스크립트(`scripts/pstack-refs.mjs`)는 upstream 이름 `pstack`을 의도적으로 유지한다.
개별 스킬 slug(예: `setup-pstack`, `poteto-mode`)는 접두사나 개명 없이 원본 그대로 유지하며, 별도의 `renames` 매핑도 두지 않는다.

- **상호 참조 위험:** `../name/`, `` `/name` ``, `**name** skill`, `poteto-mode`의 원칙 유도 규칙 등 upstream 본문 약 255곳이 개별 스킬을 slug로 상호 참조한다. `setup-pstack`, `poteto-mode`나 `how`, `why`, `correct`, `teach` 같은 일반 영단어를 정규식으로 치환하면 오치환 위험이 크고 upstream 문서와 영구히 어긋난다.
- **충돌 조사 결과:** `~/.agents/skills`(5개), `~/.claude/skills`(20개), `~/.codex/skills`(8개), Claude/Codex 플러그인 캐시(62개/43개)에는 충돌이 없다. `/Users/hynu/skills`의 gitignore된 `temp-skills/`(48개) 중 `teach` 1건만 충돌한다.
- **오발동 비용 없음:** 생성된 58개 중 57개 스킬이 양쪽 하네스에서 모델 자동 호출에서 숨겨진다(`setup-pstack`만 노출). 일반 이름 자체는 오발동 원인이 아니다.
- **번들 격리와 혼동 회피:** 컬렉션 이름을 `kstack`으로 분리하고 `skills/kstack/` 하위 경로를 지정함으로써 다른 스킬과 섞이지 않고 번들 단위 설치가 가능하며, Cursor 공식 `pstack`과 비공식 포트를 명확히 구분할 수 있다. 개별 slug에 `pstack-<name>` 같은 접두사를 붙이면 상호 참조가 깨질 뿐 아니라 Claude Code 공식 플러그인의 `/pstack:<name>`과 한 글자 차이로 오히려 혼동을 준다.
- **`teach` 충돌 정책:** 개인 `temp-skills/teach`를 같은 이름으로 이 저장소에 게시하지 않는 정책으로 해결한다.

## 2. 구조

| 경로 | 역할 | 비고 |
| --- | --- | --- |
| `ports/kstack/upstream.lock.json` | upstream 저장소, 경로, 고정 커밋, 날짜, 버전, 생성기·어댑터 SHA-256 해시 기록 | `--bump`로 갱신 |
| `ports/kstack/config.json` | 제외 스킬 목록(`exclude`)과 upstream 텍스트 치환용 `patches` 정의 | `make-bot-ui` 제외, 정확 일치 패치, `renames` 없음 |
| `ports/kstack/harness/codex.md` | Codex CLI용 독립 어댑터 원문 | 직접 유지보수 |
| `ports/kstack/harness/claude-code.overrides.md` | upstream `claude-code.md` 뒤에 붙이는 플랫 스킬 덮어쓰기 규칙 | 충돌 시 overrides 우선 |
| `ports/kstack/PORTING.md` | 유지보수용 포팅 가이드 | 이 문서 |
| `scripts/port-kstack.mjs` | `pstack/`과 `ports/kstack/`에서 `skills/kstack/`을 생성하는 스크립트 | 기본 쓰기, `--check`, `--bump` |
| `scripts/pstack-refs.mjs` | `.refs/pstack/` 초기화, 변경 확인, 갱신 스크립트 | `init`, `check`, `update` (upstream 이름 유지) |
| `skills/kstack/` | 생성된 Agent Skills 번들(58개 스킬) | 커밋 대상, **직접 수정 금지** |
| `.refs/pstack/` | upstream 원본 스킬 학습과 diff 추적용 pristine 설치 디렉터리 | `.gitignore` 대상 (upstream 이름 유지) |

### `ports/` 디렉터리의 역할

`ports/`는 생성기(`scripts/port-kstack.mjs`)의 입력을 모아 두는 소스 디렉터리다.
`ports/kstack/` 아래에는 `upstream.lock.json`(고정 커밋·버전·해시 핀), `config.json`(`exclude`와 `patches`), 하네스 어댑터 원문(`harness/claude-code.overrides.md`, `harness/codex.md`), 그리고 이 가이드(`PORTING.md`)가 들어 있다.
`npx skills`는 `SKILL.md`가 들어 있는 폴더만 스킬로 인식해 설치하므로, `ports/` 아래 파일은 설치 대상에 포함되지 않는다.

생성물 `skills/kstack/` 내부 배치:

- `skills/kstack/<slug>/SKILL.md`: upstream 본문, 추가 frontmatter(`license`, `compatibility`, `metadata`), 본문 상단 `kstack` 호환 고지 1줄, wrap 대상의 어댑터 포인터 1줄.
- `skills/kstack/<slug>/LICENSE`: 모든 스킬 폴더에 복제한 upstream MIT `LICENSE`.
- `skills/kstack/<slug>/harness/{claude-code,codex}.md`: wrap 대상 26개 스킬에만 복제한 어댑터 2종.
- `skills/kstack/<slug>/agents/openai.yaml`: `disable-model-invocation: true`인 57개 스킬(`setup-pstack` 제외 전부)에 생성한 Codex 숨김 설정.
- `skills/kstack/poteto-mode/briefs/poteto-agent.md`, `skills/kstack/no-comments/briefs/comment-sicko.md`: 플러그인 에이전트에서 변환한 브리프 파일.
- `skills/kstack/poteto-help/{README.md,guide/*.md}`: `poteto-help` 안으로 복사한 upstream README와 가이드 문서.
- `skills/kstack/{README.md,LICENSE}`: 번들 루트 안내 문서와 upstream MIT `LICENSE`.

`skills/kstack/` 아래 파일은 절대 직접 편집하지 않는다.
모든 수정은 `ports/kstack/` 또는 `scripts/port-kstack.mjs`에 반영한 뒤 재생성한다.

## 3. 생성기 동작

upstream `scripts/generate-pstack-harness-trees.mjs`(188줄)는 `pstack/`에서 단일 타깃 `harness/pstack/claude-code/`만 출력한다.
전역 부수효과와 하드코딩된 `ROOT` 때문에 직접 import할 수 없다.
`scripts/port-kstack.mjs`는 항상 Cursor 원본 `pstack/`을 입력으로 삼는다.
`harness/pstack/claude-code/`는 원본에 포인터 줄만 추가한 복사본이므로 입력으로 쓰지 않는다.

**그대로 쓰는 요소:** `pstack/skills/**` 파일 바이트와 실행 비트(`0o755`/`0o644`) 보존, `.DS_Store`와 `node_modules` 제외, 22개 `TERMS` 정규식과 `classify()` 기본 구조, `poteto-mode/scripts` 및 `statechart/scripts` 무수정 복사, upstream 검증 게이트 4종.

**경로 매핑 비교:**

| upstream `pstack/` | upstream `harness/pstack/claude-code/` | 포트 `skills/kstack/` |
| --- | --- | --- |
| `skills/<slug>/**` | `skills/<slug>/**` | `<slug>/**` (`exclude` 대상 제외) |
| `agents/poteto-agent.md` | `agents/poteto-agent.md` | `poteto-mode/briefs/poteto-agent.md` |
| `agents/comment-sicko.md` | `agents/comment-sicko.md` | `no-comments/briefs/comment-sicko.md` |
| `docs/harness/claude-code.md` | `docs/harness/claude-code.md` | 각 wrapped 스킬 `harness/claude-code.md` (+ overrides) |
| (없음) | (없음) | 각 wrapped 스킬 `harness/codex.md` |
| `README.md`, `docs/guide/*.md` | `README.md`, `docs/guide/**`(이미지 포함) | `poteto-help/{README.md,guide/*.md}`(이미지 제외) |
| `LICENSE` | `LICENSE` | 각 스킬 `<slug>/LICENSE` |
| `plugin.json` | `plugin.json`, `.claude-plugin/plugin.json` | 제외 |
| `.cursor-plugin/`, `.gitignore`, `assets/`, `automations/` | 제외 | 제외 |

**포트에서 바꾼 동작:**

- **Cursor 전용 스킬 제외(`exclude`):** `ports/kstack/config.json`의 `exclude`로 `make-bot-ui`를 제외한다. 이 스킬은 Cursor Automations 웹훅과 Grok Bot 환경에서만 동작하기 때문이다. 고정 커밋 기준 출력은 58개 스킬이며, 이 중 어댑터가 포함되는 wrapped 스킬은 26개다. `poteto-help`에서 `make-bot-ui`로 향하는 링크는 미포함 파일 규칙에 따라 `upstream.lock.json`의 고정 커밋 GitHub URL로 자동 치환된다.
- **`wrap` 기준 확대:** upstream `classify()`는 22개 `TERMS`나 `(../<name>/` 링크 없는 `the **<name>** skill` 또는 `` `/<name>` ``만 wrapped로 본다(upstream 59개 중 22개). 이 정규식은 `**<title>** principle skill` 표기와 링크 전용 형제 참조를 놓친다(`ketchup`, `ketchup-video`, `principle-explain-the-number`, `typescript-best-practices`, `blast-radius`). 포트는 Cursor 용어를 쓰거나 형제 스킬을 언급하는 모든 스킬, 그리고 `poteto-mode`, `poteto-help`, `no-comments`를 wrap 대상으로 포함한다. 고정 커밋 기준 결과는 `make-bot-ui`를 제외한 58개 중 26개다(upstream 22개 중 `make-bot-ui` 제외 21개 + `ketchup`, `ketchup-video`, `principle-explain-the-number`, `typescript-best-practices`, `blast-radius`). 형제 참조는 `**name**`, `**title** principle`, `` `name` ``, `` `/name` ``, `../name/` 링크 다섯 형태로 잡는다.
- **frontmatter와 본문 `kstack` 호환 고지 추가:** 모든 생성 `SKILL.md`에 `kstack` 호환성을 명시한다. frontmatter에는 upstream 키(`name`, `description`, `disable-model-invocation`, `icon`, `color`, `paths`)를 유지한 채 `license: MIT`, Agent Skills 명세의 선택 필드인 `compatibility: Claude Code and Codex. kstack port of pstack (cursor/plugins).`, `metadata: {collection: kstack, upstream: cursor/plugins/pstack, port: khw1031/skills}`를 추가한다. 본문에는 `> kstack: pstack, made compatible with Claude Code and Codex. An unofficial port of cursor/plugins pstack (MIT, Lauren Tan).` 한 줄을 첫 H1 아래에 넣는다(H1이 없는 4개 스킬 `bro`, `in-your-own-words`, `reframe`, `sharpen`은 frontmatter 바로 아래에 넣는다). wrap 대상 스킬은 그 아래에 어댑터 포인터 1줄이 이어진다. `SKILL.md`에는 커밋 SHA를 넣지 않는다. 커밋 SHA를 넣으면 bump 때마다 바뀌지 않은 스킬의 해시까지 전부 변하기 때문이다. `npx skills`는 `metadata.json`을 제외하므로 런타임 정보는 `metadata.json`에 두지 않는다.
- **어댑터 2종 복제와 포인터 줄:** wrap 대상 26개 `SKILL.md`에는 `kstack` 호환 고지 줄 바로 아래에 어댑터 포인터 1줄을 넣는다. 문구는 `Before you follow this skill, read the adapter for your harness once per session: the Claude Code adapter in Claude Code, the Codex adapter in Codex. They map the Cursor names in pstack skills.`이며 `harness/claude-code.md`와 `harness/codex.md`로 연결한다. `npx skills`는 스킬 디렉터리만 설치해 `../../docs/harness/`가 남지 않으므로, 부분 설치(`--skill`)에서도 독립 동작하도록 두 어댑터를 각 wrapped 스킬 안에 복제한다. `harness/claude-code.md`는 upstream 원문 뒤에 `ports/kstack/harness/claude-code.overrides.md`를 붙여 충돌 시 overrides가 우선하게 만든다. 특히 `claude-code.overrides.md`에는 `~/.claude/rules/pstack-models.md`에 해당 역할 줄이 없을 때 `model`과 `effort`를 모두 생략하지 말고 스킬이 지정한 기본 slug(`poteto-agent` → `model: "opus"`, `effort: "xhigh"`)를 쓰도록 명시한다(실제 Claude Code 프로브에서 둘 다 생략된 사례를 반영해 추가). `harness/codex.md`는 `ports/kstack/harness/codex.md`를 그대로 넣는다. 도구명·모델 slug·규칙 경로가 하네스마다 달라 단일 중립 어댑터 대신 2종 표를 각각 게이트로 검증한다.
- **`briefs/` 폴더:** 스킬 설치만으로는 네이티브 에이전트를 등록할 수 없다. Codex는 설정 레이어에서만 역할을 읽고, Claude Code도 스킬 기반 자동 등록은 문서화되어 있지 않다. Codex가 `agents/openai.yaml`을 읽는 `agents/` 폴더와 충돌하지 않도록 `briefs/`에 둔다. `poteto-agent.md`의 `~/.cursor/plugins/` 및 `.cursor-plugin/plugin.json` 탐색 문장은 `config.json` 패치로 재작성한다. 기본 호출은 일반 서브에이전트에 `Read <abs>/briefs/<agent>.md`를 첫 줄로 주는 brief-by-path 방식이다. `comment-sicko.md`는 `/why`를 호출하므로 `no-comments`에서 `why`로의 의존성이 생긴다.
- **`poteto-help` 가이드:** `pstack/README.md`와 `pstack/docs/guide/*.md`를 `poteto-help/README.md`와 `poteto-help/guide/`로 복사한다. `poteto-help/SKILL.md`의 Cursor·플러그인 설치 안내 문단(`pstack:` 접두사 포함)은 `config.json` 패치로 교체한다. 가이드 본문은 Cursor 표현이 남아 있는 참고 문서로 제공한다.
- **링크 재작성:** `poteto-help` 안의 `../../README.md`, `../../docs/guide/*.md`, `../../docs/harness/claude-code.md` 링크는 스킬 내부 경로로 바꾼다. 가이드 이미지(`docs/guide/images/*`), `automations/benny/*`, `exclude`로 제외한 `make-bot-ui` 등 미포함 파일로 향하는 상대 링크는 upstream처럼 `main`이 아니라 `upstream.lock.json`의 고정 커밋 SHA를 쓰는 GitHub URL로 바꾼다. 형제 스킬 링크는 `../<slug>/...`를 유지한다.
- **`agents/openai.yaml`:** `disable-model-invocation: true`가 있는 57개 스킬(`setup-pstack` 제외 전부)에 `policy: {allow_implicit_invocation: false}`를 담은 `agents/openai.yaml`을 생성한다.
- **`LICENSE`:** 부분 설치에서도 MIT 저작권 고지가 남도록 모든 스킬 폴더에 upstream `LICENSE`를 복사한다.

**검증 게이트(하나라도 실패하면 종료 코드 1):**

1. **upstream 기본 4종:** Cursor 용어를 쓰는 스킬의 H1 존재 여부, frontmatter `name`과 폴더명 일치 및 `^[a-z0-9]+(-[a-z0-9]+)*$`·64자 이하 여부, 사용 중인 `TERMS` 키의 어댑터 행 존재 여부, 미해결 상대 링크 부재.
2. **양쪽 어댑터 완전성:** 사용 중인 모든 `TERMS` 키가 `claude-code.md`와 `codex.md` 양쪽에 행을 갖는지 검사.
3. **경로 경계:** 스킬 폴더 밖 링크는 세트에 포함된 `../<slug>/...`만 허용하고 출력 전체에 `../../` 잔존 금지.
4. **잔존 문자열 차단:** 어댑터 밖의 생성물에 `pstack:`, `<pstack>`, `~/.cursor/plugins` 잔존 금지.
5. **패치 정합성:** `ports/kstack/config.json`의 `patches` 원문 문자열이 정확히 일치하지 않으면 실패.
6. **재현성(`--check`):** 디스크의 `skills/kstack/`과 생성 결과가 바이트와 실행 비트까지 완전히 일치하는지 검사.

## 4. 하네스 대응표

아래 표는 Cursor 원문 표현을 일반 스킬 환경의 Claude Code와 Codex CLI 0.173.0으로 대응시킨 기준이다.
실행 시점의 도구 스키마가 표와 다르면 항상 라이브 스키마가 허용하는 인자만 전달한다.

| Cursor (upstream 원문) | Claude Code (일반 스킬) | Codex CLI 0.173 |
| --- | --- | --- |
| `/name` 사용자 입력 | `/name` (`pstack:` 접두사 없음) | `$name` 또는 TUI `/skills`에서 선택 |
| 다른 pstack 스킬 실행 | `../<name>/SKILL.md`를 `Read`로 읽어 따름(`Skill`은 숨긴 스킬 거부) | 스킬 루트 표로 `../<name>/SKILL.md`를 읽어 따름(없으면 설치 명령 안내, 임의 대체 금지) |
| `disable-model-invocation: true` | 네이티브 지원(문서 확인) | 생성된 `agents/openai.yaml`로 대체 |
| `Task` | `Agent` | `spawn_agent`(V2 `collaboration.`, V1 `multi_agent_v1.`) 후 `wait_agent` |
| `subagent_type: generalPurpose` | `"general-purpose"` | `agent_type` 생략 또는 `"default"`, 코드 편집은 `"worker"` |
| `readonly: true` | `"Explore"` + "파일 수정 금지" 지시, 완료 후 `git status` 확인 | `"explorer"` + "파일 수정 금지" 지시, 완료 후 `git status` 확인(샌드박스 강제 여부 미확인) |
| `subagent_type: "poteto-agent"` | `general-purpose` 첫 줄에 `Read <abs poteto-mode>/briefs/poteto-agent.md` (선택 설치된 `~/.claude/agents/poteto-agent.md` 있으면 `"poteto-agent"`) | `default`/`worker` 첫 줄에 같은 읽기 지시(선택 설치된 `~/.codex/agents/poteto-agent.toml` 있으면 `agent_type: "poteto_agent"`) |
| `subagent_type: "comment-sicko"` | 같은 패턴으로 `<abs no-comments>/briefs/comment-sicko.md` 읽기 | 동일 |
| `model: claude-<fam>-<ver>-<effort>[-fast]` | `model: "<fam>"`, `effort: "<effort>"` (`-fast` 제거). `~/.claude/rules/pstack-models.md`에 해당 역할 줄이 없어도 둘을 모두 생략하지 않고 스킬의 기본 slug를 사용(`poteto-agent` → `model: "opus"`, `effort: "xhigh"`) | `~/.codex/pstack-models.md` 역할 줄 사용, 기본은 `model` 생략하고 `reasoning_effort` 설정, 둘 중 하나라도 설정하면 V2에서 `fork_turns: "none"` 필수 |
| `gemini-*` 또는 타 벤더 좌석 | `model` 생략 후 생략 사실 명시 | 규칙에 다른 Codex 모델이 있으면 사용, 없으면 생략하고 벤더 검사 미실행 명시 |
| `auto` / `inherit-parent` | `model` 생략 | `model` 생략 |
| 모델 규칙의 역할 값 | `<alias> <effort>` (예: `opus xhigh`) | `<model> <effort>` (예: `gpt-6.1-sol xhigh`) |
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
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json`, `<pstack>` | 현재 스킬 폴더의 상위 디렉터리 | 동일 |
| `~/.cursor/projects/` 트랜스크립트 | `~/.claude/projects/<slug>/*.jsonl` | `~/.codex/sessions/**` (스키마 차이 가능, 최선 노력) |
| `/deslop`, `control-ui`, `control-cli` | 설치되어 있으면 사용, 없으면 수동 수행 후 명시 | 동일 |
| Automations, Bugbot 시작/설정, cloud-agent 대시보드, Project workers, Custom Mode, `/add-plugin`, `/in-cloud` | `Skipped in Claude Code: ...` 한 줄 출력(Bugbot 댓글은 일반 PR 리뷰로 처리, Project worker는 일반 서브에이전트, Custom Mode는 작업마다 스킬 호출) | `Skipped in Codex: ...` 한 줄 출력(Project worker와 Custom Mode 대체 방식 동일) |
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
- **`$name` 호출 방식:** Codex는 `$name` 시길로 스킬을 명시 호출하고 TUI `/skills` 메뉴를 제공한다. 스킬별 `/name` 슬래시 커맨드는 없는 것으로 보인다(추론). 어댑터와 `poteto-help` 패치에서 사용자 호출 표기를 `$name`으로 대응시킨다.
- **`agents/openai.yaml`과 카탈로그 숨김:** Codex 파서는 `SKILL.md` frontmatter에서 `name`, `description`, `metadata.short-description`만 읽고 `disable-model-invocation: true`를 무시한다. 58개 설명(11,927자, upstream 59개 기준 12,768자)이 모두 노출되면 소스 상의 8,000자 기본 상수·컨텍스트 2% 예산을 초과할 가능성이 크다(추론). `setup-pstack`을 제외한 57개 스킬에 `agents/openai.yaml`(`policy: {allow_implicit_invocation: false}`)을 생성해 카탈로그에서 숨긴다. 숨긴 스킬도 `$name`으로 호출하면 본문이 주입됨을 확인했다.
- **`AGENTS.md`만 상시 로드:** Codex는 `~/.codex/AGENTS.override.md`(없으면 `~/.codex/AGENTS.md`)와 프로젝트 루트부터 `cwd`까지의 `AGENTS.override.md`/`AGENTS.md`만 상시 로드하며 총 32 KiB 예산을 공유한다. `~/.codex/rules/`는 execpolicy `prefix_rule(...)` 용도이지 자연어 규칙 폴더가 아니다. 모델 설정을 `~/.codex/AGENTS.md`에 덧붙이지 않고 `~/.codex/pstack-models.md`에 저장해 필요할 때만 읽는다.
- **`update_plan` 기본 꺼짐:** `update_plan`은 `tools.update_plan.enabled` 플래그가 기본 꺼짐이라 일반 세션 도구 목록에 나타나지 않는다. 목표 도구(`create_goal` 등)는 단계 목록이 아니다. 어댑터는 `update_plan`이 제공될 때만 쓰고 없으면 응답 본문에 단계 목록을 유지하도록 지시한다.

## 6. upstream 업데이트 절차

### (a) 변경 확인

`node scripts/pstack-refs.mjs check`를 실행한다.
이 명령은 읽기 전용이다.
`npx skills`에는 check-only 모드가 없으므로 `.refs/pstack/skills-lock.json`에 기록된 각 스킬의 `commit`과 upstream `HEAD` 사이의 `git diff`를 비교해 바뀐 스킬 목록을 출력한다.
`.refs/pstack/`이 없다면 먼저 `node scripts/pstack-refs.mjs init`으로 초기화한다.
초기화는 `npx skills add https://github.com/cursor/plugins/tree/main/pstack/skills --skill '*' -a codex --copy`로 pristine 복사본을 만든다.

### (b) `.refs/pstack/` 갱신과 스킬별 `CHANGELOG.md` 작성

`node scripts/pstack-refs.mjs update`를 실행한다.
스크립트는 각 스킬 폴더의 `CHANGELOG.md`를 임시 백업하고 `npx skills update`를 실행한 뒤, `.refs/pstack/.claude/`를 삭제하고 `CHANGELOG.md`를 복원한다.
이어서 변경된 스킬마다 `git diff`를 바탕으로 `agy neon`이 요약한 간결한 한국어 변경 항목을 `CHANGELOG.md` 맨 위에 추가한다.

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

### (c) 포트 재생성과 `REVIEW` 줄 처리

`node scripts/port-kstack.mjs --bump main`(또는 특정 커밋 SHA)을 실행한다.
스크립트는 `ports/kstack/upstream.lock.json`의 핀을 갱신하고 `skills/kstack/`을 재생성한 뒤 검토가 필요한 `REVIEW` 줄을 출력한다.

| `REVIEW` 종류 | 발생 조건 | 대응 방법 |
| --- | --- | --- |
| `generatorSha256` 변경 | upstream `generate-pstack-harness-trees.mjs` 수정 | `TERMS`, `classify()`, 링크·게이트 diff를 확인해 `scripts/port-kstack.mjs`에 반영 |
| `adapterSha256` 변경 | upstream `docs/harness/claude-code.md` 수정 | `claude-code.overrides.md` 충돌 여부를 점검하고 대응 변경을 `ports/kstack/harness/codex.md`에 반영 |
| 스킬 추가 / 삭제 | `pstack/skills/` 목록 변동 | 신규 스킬의 의존성·충돌·wrap·`exclude` 여부를 확인하고, 삭제 스킬 관련 `config.json` 패치를 정리 |
| `agents/` 또는 `docs/harness/` 신규 파일 | 플러그인 에이전트나 하네스 문서 추가 | 새 에이전트는 `briefs/` 변환·패치 추가, 새 하네스 문서는 포트 반영 여부 판단 |

새 `TERMS` 키 때문에 어댑터 행 누락 게이트가 실패하면 `ports/kstack/harness/codex.md`와 `claude-code.overrides.md`에 해당 행을 추가한다.

### (d) patch 실패 시 `config.json` 수정

`ports/kstack/config.json`의 `patches`는 원문 문자열 정확 일치로 적용된다.
upstream 문구가 바뀌어 패치가 실패하면 새 upstream 파일에서 바뀐 구간을 확인한다.
`config.json`의 대상 문자열과 치환문을 새 원문에 맞게 수정한 뒤 `node scripts/port-kstack.mjs`를 다시 실행한다.

### (e) 검증

1. `node scripts/port-kstack.mjs --check`로 바이트·실행 비트 일치와 모든 게이트 통과를 확인한다.
2. `npx skills add . --list`(또는 `npx skills add ./skills/kstack --list`)로 인식되는 스킬 수와 slug를 확인한다.
3. 어댑터나 주요 워크플로가 바뀌었으면 7절의 수용 테스트를 수행한다.

### (f) 커밋

`ports/kstack/upstream.lock.json`, 변경된 `ports/kstack/` 파일, 수정된 `scripts/port-kstack.mjs`, 재생성된 `skills/kstack/`을 함께 커밋한다.
`.refs/pstack/`은 gitignore 대상이므로 커밋하지 않는다.

## 7. 검증 체크리스트(수용 테스트)

**2026-12-02 실측 결과 (고정 커밋 `398a4386fc82`):**

| 항목 | 결과 |
| --- | --- |
| 설치·목록 (`--list`, 로컬 설치) | 통과. `npx skills add <repo> --list`에 `kstack` 스킬만 표시(`.refs/`·`temp-skills/` 중복 없음). 로컬 설치본이 `agents/openai.yaml`, `LICENSE`, `briefs/`, `harness/`를 포함해 바이트 단위로 동일 |
| Claude Code `/poteto-mode` Investigation | 통과. 어댑터, 플레이북, 원칙을 읽고 읽기 전용으로 수행 |
| Claude Code `poteto-agent` 브리프 생성 | 통과(비고 수정 완료). `Agent {subagent_type: "general-purpose", prompt: "Read <abs>/briefs/poteto-agent.md before anything else. ..."}`로 호출했고 자식이 브리프의 H1 `# Poteto subagent`를 응답. 당시 `model`과 `effort`가 모두 생략되어 `claude-code.overrides.md`에 기본 slug 사용 규칙(`poteto-agent` → `model: "opus"`, `effort: "xhigh"`, 둘 다 생략 금지)을 추가해 수정 |
| Claude Code `/arena` | 통과. 후보 3개(`fable` `high`, `opus` `high`, 세션 모델 `xhigh`)와 `Explore` 교차 심판 실행, 결과물 `src/median.js` 검증 완료($4.02) |
| Claude Code `/swarm` | 통과. `isolation: "worktree"`, `opus` `low` 워커 2개 실행 후 통합, 테스트 통과($1.15) |
| Codex `$poteto-mode` Investigation | 통과. `harness/codex.md`, `worker.md`, 브리프, `~/.codex/pstack-models.md`를 읽고 읽기 전용으로 수행 |
| Codex `poteto-agent` 생성 | 통과. 세션 기록상 부모는 어댑터만 읽고 `spawn_agent {task_name, fork_turns: "none", message}`를 호출, 자식 스레드(`depth: 1`, `parent_thread_id` 기록)가 브리프 → `worker.md` → `poteto-mode` `SKILL.md` → 어댑터 순으로 읽음 |
| Codex `$arena` | 통과. `candidate_1..3`과 `cross_judge` 서브에이전트 4개를 동시 자식 3개 제한에 따라 배치로 분할 실행, 어댑터 규칙대로 `"Cross-vendor judging was unavailable"`을 보고하고 3번 후보를 선택 |
| Codex `$swarm` | 통과. `sum_initial_value`, `sum_tests` 서브에이전트가 어댑터 지시대로 각각 전용 `git worktree add` 디렉터리에서 작업 후 통합, 테스트 통과, 워크트리 정리 완료 |
| 미실행 | GitHub 하위 경로 설치 URL(저장소 푸시 필요) |

**공통 확인:**

- [ ] `node scripts/port-kstack.mjs --check`가 오류 없이 통과한다.
- [ ] `npx skills add ./skills/kstack --list`가 58개 스킬을 모두 표시한다.
- [ ] 실제 `npx skills add` 설치 후 숨김 스킬 폴더에 `agents/openai.yaml`과 `LICENSE`가 보존되어 있다.

**Claude Code 수용 테스트:**

- [ ] 자동 호출 카탈로그에 `setup-pstack` 외 스킬이 노출되지 않고 `/poteto-mode`, `/how`가 `pstack:` 접두사 없이 호출된다.
- [ ] 읽기 전용 플레이북 실행: `/poteto-mode`로 코드베이스 구조 파악(Investigation 플레이북)을 실행해 `harness/claude-code.md` 참조, `../<name>/SKILL.md`의 `Read` 로드, 완료 후 `git status` 무변경을 확인한다.
- [ ] 서브에이전트 확인: `/how` 실행 시 `Agent` 도구가 `subagent_type: "Explore"`로 호출되고 파일 변경 없이 설명을 반환한다.
- [ ] 선택 확인: 간단한 버그 수정 1회로 `briefs/poteto-agent.md`와 `worker.md` 읽기 지시가 전달되는지 확인한다.

**Codex CLI 수용 테스트:**

- [ ] 카탈로그에서 `setup-pstack` 외 57개 스킬이 숨겨지고 `$poteto-mode`, `$how` 명시 호출 시 본문이 주입된다.
- [ ] 읽기 전용 플레이북 실행: `$poteto-mode`로 Investigation 플레이북을 실행해 `harness/codex.md` 참조, 스킬 루트 표 기준 `../<name>/SKILL.md` 읽기, 완료 후 `git status` 무변경을 확인한다.
- [ ] Codex 서브에이전트 생성 확인: `$how` 실행 시 라이브 스키마에 맞는 `spawn_agent`(V2 `collaboration.spawn_agent` 또는 V1 `multi_agent_v1.spawn_agent`)와 `wait_agent`가 호출된다. V2에서 `model`이나 `reasoning_effort`를 넘길 때 `fork_turns: "none"`이 함께 전달되는지 확인한다. 비대화식 `codex exec` 실행 시 stdin 대기 차단을 막으려 `< /dev/null`을 붙인다.
- [ ] 선택 확인: `arena`(동시 3개 제한 배치 동작)와 `swarm`(`git worktree add` 브리프 규약)을 각 1회 실행한다.

## 8. 알려진 위험과 미검증 항목

| 우선순위 | 위험 / 미검증 항목 | 세부 내용 및 대응 방향 |
| --- | --- | --- |
| 1 | 런타임 어댑터 의존성 | 포트의 동작은 모델이 매 세션 어댑터 표를 읽고 따르는지에 달려 있다. 양쪽 하네스에서 `poteto-mode` Investigation, `poteto-agent` 브리프 생성, `arena`, `swarm`을 모두 실측했다(7절). 다만 런타임 준수가 모델 해석에 의존하는 구조적 위험은 남는다(실제 Claude Code `poteto-agent` 프로브에서 `model`·`effort`를 모두 생략한 사례가 있어 `claude-code.overrides.md` 규칙을 보강했다). |
| 2 | Codex 팬아웃과 중첩 깊이 제한 | V2 기본 동시 자식은 3개뿐이어서 `arena`(3+1)와 `swarm`(N)의 동시 생성 계약이 배치로 바뀐다. V1의 `max_depth = 1`은 `worker.md`의 중첩 생성을 깨뜨릴 가능성이 크다(추론). |
| 3 | Codex 서브에이전트 격리 부재 | 병렬 쓰기 워커가 같은 체크아웃을 공유한다. 브리프의 `git worktree add` 규약은 강제가 아닌 권고다. |
| 4 | 모델 역할 체계 약화와 `setup-pstack` 드리프트 | 두 하네스 모두 교차 벤더 패널 규칙이 성립하지 않고 Codex에서는 Cursor 기본 모델 slug가 무의미하다. `setup-pstack` 1·3b·5단계는 오버레이 비중이 가장 커 드리프트 위험이 높다. |
| 5 | Codex 모델 규칙 비자동 로드 | `~/.codex/pstack-models.md`가 상시 로드되지 않으므로 스킬이 읽기를 건너뛰면 조용히 기본 모델로 동작한다. |
| 6 | Codex 커스텀 에이전트 로더 부분 미검증 | 신뢰 부여된 프로젝트의 `.codex/agents/` 로딩은 실측하지 않았고, `~/.codex/agents/`도 소스 분석으로만 확인했다. |
| 7 | 부분 설치 시 허브 의존성 누락 | `--skill poteto-mode`만 설치하면 약 40개 형제 스킬이 빠진다. 어댑터의 소프트 실패 안내는 완화책일 뿐이다. |
| 8 | Claude Code 일부 문서 기반 미실측 항목 | 일반 스킬 로드와 미지 frontmatter(`license`, `compatibility`, `metadata`, `icon`, `color`) 허용, `Agent`(`general-purpose`, `Explore`, `isolation: "worktree"`) 실행은 7절에서 실측했다. 반면 `~/.claude/rules/` 자동 로드, `disable-model-invocation`의 `Skill` 차단, 숨김 스킬의 `paths` 동작, 선택 설치 사용자 에이전트 `subagent_type`은 여전히 문서 확인 수준이며 별도 실측이 필요하다. |
| 9 | `teach` 충돌과 일반 slug 덮어쓰기 | `npx skills`는 bare name으로 설치해 나중 설치가 앞을 덮어쓴다. `temp-skills/teach` 외에도 `how`, `why`, `correct` 등 일반 이름은 다른 컬렉션과 충돌할 수 있다(추론). |
| 10 | `agents/openai.yaml` 설치 보존 (검증됨) | 2026-12-02 로컬 경로에서 `npx skills add <repo> --skill '*' -a codex -a claude-code --copy`로 실측했다. `agents/openai.yaml`을 포함한 설치본이 `skills/kstack/<slug>/`와 바이트 단위로 같다. |
| 11 | upstream 잔존 공백 계승 | `cursor-team-kit` 스킬(`/deslop`, `control-ui`, `control-cli`)은 미설치 시 수동 처리해야 한다. 가이드와 README는 Cursor 표현이 남아 있다(Cursor 전용인 `make-bot-ui`는 `config.json` `exclude`로 제외했으며 `poteto-help`의 링크는 고정 커밋 GitHub URL로 연결된다). |
| 12 | 용량과 외부 런타임 의존성 | `statechart`는 약 4.5 MB(약 500개 파일)이며 Node 22.18 이상, Bun 또는 Deno가 필요하다. `poteto-mode/scripts`는 `bun`, `commander`, `gh`가 필요하다. |
| 13 | Codex 모델 카탈로그 기반 드리프트 | Codex 도구명과 인자는 모델 카탈로그가 결정하므로 모델·CLI 업데이트만으로 바뀔 수 있다. 어댑터는 V1/V2를 모두 적되 라이브 스키마를 우선하도록 유지해야 한다. |
