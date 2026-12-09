---
name: design-manager
description: >
  Entry point for UI work when a project's design guide is unclear or unbuilt.
  Detects the target project's package manager, monorepo shape, framework, CSS
  stack, and existing UI libraries; collects public design references via a real
  browser (link + interpretation only); proposes a design guide as HTML
  wireframes in two rounds (4-6 wide, then 2-3 narrowed to the pick) on a
  side-by-side page with an argued recommendation; records the human's
  choice
  and reason into a project-local design-wiki whose prior decisions gate later
  proposals; then scaffolds and maintains a real design-system library (workspace
  package or in-app module) matching the detected CSS stack, using shadcn
  conventions on Base UI primitives. Triggers - "디자인 가이드 잡아줘", "디자인
  시스템 패키지 만들어줘", "design-wiki", "UI 작업인데 가이드가 불명확". NOT for -
  moodboard-only collection, prose design-intent documents, reusable global
  reference catalogs, automatic aesthetic selection, or one-off graphics.
metadata:
  operating-targets: design-wiki/, packages/ui, packages/design-system, src/design-system
argument-hint: "[detect|wiki-init|wiki-status|wiki-gate|ref-add|wiki-propose|wiki-decide|wiki-view|wiki-audit|scaffold|tokens-sync] --target PATH"
---

# design-manager

UI 작업의 진입점이다. 대상 프로젝트의 디자인 가이드가 불명확하거나 아직 없을 때, (1) 스택을
탐지하고, (2) 공개 레퍼런스를 수집하고, (3) 방향을 넓게→좁게 2라운드(HTML 와이어프레임 4~6개 →
고른 방향의 변형 2~3개)로 나란히 비교 페이지에 근거 있는 추천과 함께 제안하고, (4) 사람의 선택 + 이유를
프로젝트 안의 design-wiki에 기록하며, (5) 탐지된 CSS 스택에
맞는 실제 디자인 시스템 라이브러리를 스캐폴딩·유지한다. 기록된 결정은 이후 모든 제안을 게이트한다.

이 스킬은 스택 탐지, 결정 게이트형 design-wiki, 대상 코드베이스의 실제 라이브러리 패키지를
소유한다. 무드보드 라운드, 산문형 디자인 의도 문서(`DESIGN.md`), 재사용 전역 레퍼런스 카탈로그,
자동 미학 선택은 소유하지 않는다 — 존재하면 입력으로 읽되 쓰지 않는다.

## When to use / NOT

- When: UI를 만들어야 하는데 디자인 가이드가 불명확·미구축, 디자인 시스템 패키지 생성·유지,
  방향 후보를 와이어프레임으로 비교·확정, design-wiki 기록/조회.
- NOT: 이미 확정된 스펙의 단순 구현, 무드보드 수집만, 산문형 디자인 의도 문서 관리, 전역 재사용
  카탈로그, 자동 미학 판정, 단발 그래픽·로고.

## Safety boundary

- 수집은 공개 접근 자료만. 로그인 우회·타인 세션 재사용·접근통제 회피 금지. 자격증명을 출력하지
  않는다. 스크린샷은 세션 내 확인용이며, 에셋 저장은 `--asset` + 명시적 라이선스(`metadata-only`·
  `unknown` 아님)일 때만. 기본은 링크 + 해석만 — ToS가 캐시·재호스팅을 막으면 저장하지 않는다.
- `--write` 없이는 어떤 파일도 쓰지 않는다(dry-run/stdout). 항상 dry-run으로 먼저 보여준다.
- 방향은 사람이 고르고 이유를 반드시 남긴다. 자동 판정·모델 추천을 결정으로 승격하지 않는다.
  **적용 전 결정 불변식:** 사람이 고른 방향이 `wiki-decide`로 decided 되기 전에는 그 방향을 어디에도
  적용하지 않는다 — 제품 UI 코드, 라이브러리 스캐폴딩, 토큰 반영 모두. 레퍼런스 해석과 에이전트 추천은
  제안의 입력이지 적용 근거가 아니다.
- 확정된(decided) 결정 기록은 수정하지 않는다. 정정은 새 결정 + `supersedes`로 잇는다.
- design-wiki 산출물에 절대경로·비밀값·개인정보를 기록하지 않는다(경로는 상대경로만).

## Ownership in the target project

- 소유(쓰기): `design-wiki/`(결정 원장·레퍼런스·토큰·와이어프레임·index), 그리고 해석된 라이브러리
  경로(`packages/ui`·`packages/design-system`·`src/design-system`).
- 읽기 전용(있으면 입력): `DESIGN.md`, `design/tokens`.
- 정적 절차 자료: 수집 출발점 사이트 목록(`references/reference-sources.md`). 수집된 레퍼런스 자체는 `design-wiki/references.jsonl`이 소유한다.
- design-wiki 위치는 대상 프로젝트(모노레포면 워크스페이스) 루트의 `design-wiki/`.

## Workflow

각 단계는 dry-run으로 먼저 제시하고, 사용자가 요청한 범위에서만 `--write`한다. 단, 요청이 Build·Tokens나
제품 UI 작성이어도 해당 topic의 decided 방향이 없으면 3→4→5를 먼저 거친다 — 요청 범위가 제안·선택을
생략시키지 않는다.

0. Detect — 패키지 매니저·모노레포·프레임워크·CSS 스택·UI 라이브러리를 탐지한다.
   `detect`. 신뢰도가 낮으면(빈 프로젝트·미상 스택) 추측하지 말고 사용자에게 묻는다.
   상세: [detection-contract.md](references/detection-contract.md).
1. Gate — 제안 전에 관련 topic/scope의 확정 결정을 조회한다. `wiki-gate`. 제약이 있으면
   그에 맞추거나 명시적으로 supersede한다. 상세: [design-wiki-contract.md](references/design-wiki-contract.md).
2. Collect — 실제 브라우저로 공개 레퍼런스를 링크 + 해석으로 수집한다. `ref-add`.
   상세: [collection-procedure.md](references/collection-procedure.md).
3. Propose (1라운드) — 열린 방향 주제는 취향 축을 질문하지 않고, 축 위치가 서로 다른 자체 포함 HTML
   와이어프레임 4~6개로 펼친다. 열거형 주제(`library-form` 등)는 실제 선택지 2~3개로 단일 라운드다.
   `wiki-propose` 후 `wiki-view --write`로 생긴 비교 페이지(`decisions/<id>/compare.html`)에 근거 있는
   추천과 함께 제시한다. 각 옵션은 [cognitive-constraint.md](references/cognitive-constraint.md)의 인지
   제약 규칙을 통과해야 한다. 상세: [proposal-procedure.md](references/proposal-procedure.md).
4. Choose (2라운드) — 사용자가 1라운드에서 고르거나 섞으면, 그 방향의 세부 변형 2~3개를
   `wiki-propose --narrows <1라운드 id> --picked ...`로 제시하고 같은 방식으로 비교 페이지를 준다.
   사용자가 최종 옵션을 고르고 이유를 준다(이유 없으면 다시 확인). 2라운드는 사용자가 명시할 때만 생략한다.
5. Record — 선택 + 이유 + 근거를 확정 결정으로 기록한다. `wiki-decide`는 최종 라운드 레코드에만 한다 —
   1라운드는 proposed로 남아 두 라운드 사이에 적용 근거가 생기지 않는다. 결정은 이후 제안을 게이트한다.
6. Build — 선행: 5단계의 decided 방향 결정이 있어야 한다. 없으면 스캐폴딩하지 말고 3단계로 돌아간다.
   탐지·결정에 맞는 라이브러리를 스캐폴딩한다(워크스페이스 패키지 vs in-app 모듈, 어댑터별).
   scaffold 서브커맨드를 쓴다. 상세: [library-adapters.md](references/library-adapters.md).
7. Tokens — DTCG 토큰을 `--ds-*` CSS 변수 + 어댑터 훅으로 materialize한다. `tokens-sync`.
8. View / Audit — 브라우징 뷰를 생성하고 원장 무결성을 검사한다. `wiki-view`, `wiki-status`, `wiki-audit`.

## Gates

- 탐지 신뢰도가 low면 스캐폴딩하지 않고 사용자에게 확인한다(추측 금지).
- 제안 전에 `wiki-gate`를 먼저 실행했고, 결과에 맞췄거나 supersede했다.
- 열린 방향 주제는 1라운드에 축 위치가 서로 다른 시안 4~6개(각 `<title>`에 축 위치 표기)를 냈고, 사람의
  pick으로 2라운드 2~3개를 `--narrows`로 이었다. 열거형 주제는 실제 선택지만 단일 라운드로 냈다. 취향 축을
  질문으로 묻지 않았고, 옵션 제안을 생략하지 않았다.
- 매 라운드 `wiki-view --write`로 비교 페이지를 만들어 그 경로를 사용자에게 줬다.
- 적용(Build·Tokens·제품 UI 작성) 전에 해당 topic의 방향 결정이 decided 상태다. 수집·추천만으로 적용하지 않았다.
- 결정에는 옵션이 2개 이상, 사람의 선택, 그리고 이유가 있다.
- 제시한 각 옵션이 인지 제약 규칙을 통과했다(화면당 primary 하나·필수 요소만·인식 기반·정보 단서 유지).
- 확정 결정을 수정하지 않았다. 정정은 새 결정으로 이었다.
- `wiki-audit`가 error 0으로 통과한다.
- 모든 쓰기는 dry-run으로 먼저 보여준 뒤 `--write`했다.

## 실패 명세

| 신호 (false-success 포함) | 조치 |
| --- | --- |
| decided 방향·library-form 없이 스캐폴딩(scaffold 스크립트는 결정 부재를 통과시킨다) | 중단. detect + 제안 + 사람의 결정을 먼저 만든다 |
| 에이전트가 지어낸 이유를 사람의 이유로 기록 | 사람에게 확인받고, 분석과 확인된 이유를 분리한다 |
| 와이어프레임이 외부 URL(CDN·http(s))을 참조 | 거부. 자체 포함 인라인 CSS로 다시 만든다 |
| 브라우저 NL 에이전트의 exit 0을 근거로 착각 | 근거로 쓰지 않는다. DOM/스크린샷으로 직접 검증한다 |
| ToS가 막는 사이트의 스크린샷·에셋을 저장 | 저장하지 않고 링크 + 해석만 남긴다 |
| `wiki-gate` 없이 제안 | 거부. 먼저 게이트를 실행하고 결과에 맞춘다 |
| 1라운드 4~6개가 축 위치가 겹치는 변형(색만 바꾼 시안 등)이라 개수만 채움 | 거부. 축 위치가 겹치는 옵션을 버리고 빈 축 위치를 채운 뒤 각 `<title>`에 축 위치를 적는다 |
| 열거형 주제에 없는 선택지를 지어내 4~6개를 채움 | 거부. 실제 선택지만 단일 라운드로 낸다 |
| 취향 축을 질문으로 먼저 물어 시안을 미룸 | 중단. 질문 대신 그 축을 1라운드 시안으로 펼친다. 시안으로 보여줄 수 없는 사실 전제만 묻는다 |
| 열린 방향 주제에서 사용자 명시 없이 1라운드만으로 decide·적용(2라운드 생략), 또는 `--narrows`로 좁혀진 1라운드를 decide | 중단. pick을 `--narrows`로 2라운드에 잇고 최종 라운드만 decide한다. 열거형 주제의 단일 라운드와 사용자가 명시한 생략은 첫 레코드를 decide하는 정상 경로다 |
| 비교 페이지 없이 시안 파일을 하나씩 열게 함 | 중단. `wiki-view --write` 후 `decisions/<id>/compare.html`을 준다 |
| 레퍼런스를 수집·해석한 뒤 제안 없이 한 방향을 바로 적용(제품 UI·스캐폴딩·토큰) — 산출물이 있어 완료처럼 보임 | false-success. 중단. 적용분을 되돌리거나 보류하고, `wiki-propose`로 라운드 규칙대로 옵션을 제시해 사람의 선택·이유를 `wiki-decide`로 기록한 뒤 적용한다 |
| 한 화면에 primary 행동이 여럿이거나 불필요 요소로 다음 행동이 모호한 옵션을 제시 | 거부. 인지 제약 규칙으로 옵션을 다시 깎은 뒤 제시한다 |
| 탐지 결과가 미상인데 스택을 임의 가정 | 기권(exit 4). 사용자에게 스택을 묻는다 |
| 확정 결정을 덮어써 정정 | 중단. 새 결정 + supersedes로 잇는다 |
| 절대경로·비밀값을 design-wiki에 기록 | 중단. 상대경로로 바꾸고 비밀값을 제거한다 |
| audit 무결성 실패를 무시하고 완료 선언 | 완료가 아니다. 변조를 원본에서 바로잡는다 |

## 종료 조건

- 성공: 요청한 단계의 `--write`가 끝났고, `wiki-audit` error가 0이며, 변경·경로·남은 warning을
  보고했다. 방향 확정 요청은 사람의 선택·이유·근거 와이어프레임이 결정에 기록됐고, 2라운드 흐름이면 확정
  레코드의 `narrows`가 1라운드 id와 사람의 pick을 가리킨다. 스캐폴딩 요청은
  선행 decided 방향 결정 id를 인용하고, 대상 라이브러리 경로에 파일이 생성됐고 결정 게이트와 충돌하지 않는다.
- 기권: 탐지 신뢰도 low(빈·미상 스택), 사용자가 선택·이유를 주지 않음, 근거·라이선스 부족, 비밀값
  의심. 그럴듯한 값을 지어내지 않는다.
- 에스컬레이션: 게이트 충돌을 사용자가 해소하지 않음, 기존 디자인 시스템 패키지가 탐지된 스택과
  비호환, audit 무결성 실패, 정본 덮어쓰기가 필요한 경우 → 사용자 결정을 요청한다.

## Commands

이 스킬 디렉토리를 절대경로로 해석해 호출한다(cwd 가정 금지). 공통: `--target PATH` 필수,
기본 stdout, 쓰기는 `--write`, 기계 출력은 `--json`.

```bash
<skill-dir>/scripts/design-manager.mjs <subcommand> --target /abs/project [options]
<skill-dir>/scripts/design-manager.mjs --help
```

| Subcommand | 하는 일 |
| --- | --- |
| `detect` | 패키지 매니저/모노레포/프레임워크/CSS 스택/UI 라이브러리 탐지 (`--allow-low-confidence`) |
| `wiki-init` | `design-wiki/` 초기화 (wiki.json, references.jsonl, decisions/) |
| `wiki-status` | 기록된 결정과 상태 요약 |
| `wiki-gate` | 제안 전 게이트: `--topic`/`--scope` 제약 조회 (제약 있으면 exit 3) |
| `ref-add` | references.jsonl 에 레퍼런스(링크 + 해석) append (`--asset`은 명시 라이선스만) |
| `wiki-propose` | 옵션 + 추천을 proposed 상태로 기록. 2라운드는 `--narrows ID --picked a [--picked c] [--narrow-note T]` (`--supersedes`) |
| `wiki-decide` | 사람의 선택 + 이유로 decided 확정 (`--actor human:LABEL`). 좁혀진 1라운드는 거부 |
| `wiki-view` | `design-wiki/index.html` + 결정별 나란히 비교 페이지 `decisions/<id>/compare.html` 생성 (상대 링크 전용) |
| `wiki-audit` | 정본/hash/불변식 무결성 검사 (우발적 수정 검출; 실패 시 exit 2) |
| scaffold | 탐지·결정에 맞춰 라이브러리 스캐폴딩 (`--form`/`--adapter`/`--path`/`--force`) |
| `tokens-sync` | DTCG 토큰을 `--ds-*` CSS 변수 + 어댑터 훅으로 materialize |

Exit codes: 0 ok · 1 usage · 2 validation/refusal/integrity · 3 gate constraint/conflict · 4 abstain.

## References

- [detection-contract.md](references/detection-contract.md) — 탐지 입력·출력 스키마·결정 규칙.
- [design-wiki-contract.md](references/design-wiki-contract.md) — 원장 레이아웃·decision 스키마·게이트·불변식.
- [collection-procedure.md](references/collection-procedure.md) — 브라우저 수집 절차·라이선스 경계.
- [reference-sources.md](references/reference-sources.md) — 무드보드·디자인 시스템·가이드라인 문서 수집 출발점 목록.
- [cognitive-constraint.md](references/cognitive-constraint.md) — 한 화면 인지 제약: 검사 가능한 6개 규칙·반례·검증 지표.
- [proposal-procedure.md](references/proposal-procedure.md) — 와이어프레임 옵션·선택·supersede 흐름.
- [library-adapters.md](references/library-adapters.md) — 라이브러리 형태·어댑터별 계약·토큰 materialize.
