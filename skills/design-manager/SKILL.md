---
name: design-manager
description: >
  Read before making or changing any UI screen (web, app, game). The default is
  one best option, not a round of drafts: read what is settled (design-wiki
  decisions and rules.md, DESIGN.md, the shared design system the project points
  to), reuse a record that fits the situation as is, otherwise build the single
  best option on the real product screen from proven public systems, note why,
  and move on. Several options (3-4, one round) only for a new product's first
  direction or when the user asks. User corrections become rules. Also detects
  the CSS stack, collects public references (link + interpretation only), and
  scaffolds a design-system library (shadcn conventions, Base UI). Triggers -
  "화면 만들어줘", "화면 고쳐줘", "디자인 가이드 잡아줘", "디자인 시스템 패키지
  만들어줘", "design-wiki", "UI 작업인데 가이드가 불명확". NOT for - moodboard-only
  collection, prose design-intent documents, reusable global reference catalogs,
  or one-off graphics.
metadata:
  operating-targets: design-wiki/, packages/ui, packages/design-system, src/design-system
argument-hint: "[detect|wiki-init|wiki-status|wiki-gate|ref-add|wiki-propose|wiki-decide|wiki-view|wiki-audit|scaffold|tokens-sync] --target PATH"
---

# design-manager

모든 화면 작업의 진입점이다. 정해진 것을 먼저 읽고, 상황에 맞는 기록이 있으면 그대로 쓰고, 없으면 가장
나은 안 하나를 실제 제품 화면으로 만든다. 만든 화면은 실제 서비스의 좋은 화면과 견줘 통과한 것만 보인다.
고르라고 묻느라 멈추지 않는다. 여러 안은 아래 두 경우에만 낸다. 사용자가 고친 것은 규칙으로 남긴다.

이 스킬은 스택 탐지, design-wiki(사용자의 결정·규칙·상황 기록), 대상 코드베이스의 실제 라이브러리
패키지를 소유한다. 산문형 디자인 의도 문서(`DESIGN.md`), 공용 디자인 시스템, 재사용 전역 레퍼런스
카탈로그는 소유하지 않는다 — 존재하면 입력으로 읽되 쓰지 않는다.

## When to use / NOT

- When: 화면을 만들거나 고칠 때 모두, 디자인 가이드가 불명확·미구축일 때, 디자인 시스템 패키지 생성·유지,
  새 제품의 첫 방향 정하기, design-wiki 기록/조회.
- NOT: 무드보드 수집만, 산문형 디자인 의도 문서 관리, 전역 재사용 카탈로그, 단발 그래픽·로고.

## Safety boundary

- 수집은 공개 접근 자료만. 로그인 우회·타인 세션 재사용·접근통제 회피 금지. 자격증명을 출력하지
  않는다. 스크린샷은 세션 내 확인용이며(견주기도 같다), 에셋 저장은 `--asset` + 명시적 라이선스(`metadata-only`·
  `unknown` 아님)일 때만. 기본은 링크 + 해석만 — ToS가 캐시·재호스팅을 막으면 저장하지 않는다.
- `--write` 없이는 어떤 파일도 쓰지 않는다(dry-run/stdout). 항상 dry-run으로 먼저 보여준다.
- **결정 불변식:** 사용자가 확정한(decided) 결정은 에이전트가 뒤집지 않는다. 에이전트가 고른 안은 사용자의
  결정으로 적지 않는다 — `wiki-decide`는 사람이 골랐을 때만 쓴다.
- 에이전트가 고른 안은 되돌릴 수 있는 곳(브랜치, 워크트리)에 만든다. 합치기와 배포의 승인은 그 프로젝트의
  규칙을 따른다.
- 확정된(decided) 결정 기록은 수정하지 않는다. 정정은 새 결정 + `supersedes`로 잇는다.
- design-wiki 산출물에 절대경로·비밀값·개인정보를 기록하지 않는다(경로는 상대경로만).

## Ownership in the target project

- 소유(쓰기): `design-wiki/`(결정 원장·`rules.md`·`patterns/`·레퍼런스·토큰·와이어프레임·index), 그리고 해석된 라이브러리
  경로(`packages/ui`·`packages/design-system`·`src/design-system`).
- 읽기 전용(있으면 입력): `DESIGN.md`, `design/tokens`, 프로젝트가 가리키는 공용 디자인 시스템.
- 정적 절차 자료: 수집 출발점 사이트 목록(`references/reference-sources.md`). 수집된 레퍼런스 자체는 `design-wiki/references.jsonl`이 소유한다.
- design-wiki 위치는 대상 프로젝트(모노레포면 워크스페이스) 루트의 `design-wiki/`.

## Workflow

요청 범위에서만 `--write`한다. dry-run은 쓰기 전에 출력을 확인하는 단계이지 승인을 기다리는 단계가 아니다.

1. Detect — 패키지 매니저·모노레포·프레임워크·CSS 스택·UI 라이브러리를 탐지한다. `detect`. 신뢰도가
   낮으면(빈 프로젝트·미상 스택) 추측하지 말고 사용자에게 묻는다.
   상세: [detection-contract.md](references/detection-contract.md).
2. Read — 정해진 것을 읽는다: `wiki-gate`(확정 결정), `design-wiki/rules.md`, `DESIGN.md`, 그 프로젝트가
   가리키는 공용 디자인 시스템. 제품의 것과 공용의 것이 다르면 제품의 것을 따른다. 공용 시스템에 디자인하는
   순서나 견주는 절차가 있으면 그것을 따른다. 아래의 견주기(4의 화면 열기, 5의 만드는 차례, 6)는 없을 때의 기본이다.
   상세: [design-wiki-contract.md](references/design-wiki-contract.md).
3. Match — 지금 상황에 맞는 기록을 `design-wiki/patterns/`와 공용 시스템에서 찾는다. 맞는 것이 있으면
   시안 없이 그대로 쓴다. 4에서는 견줄 화면만 열고 5로 간다.
4. Pick — 같은 일을 하는 실제 서비스의 좋은 화면을 셋 이상 연다(늘 한다). 맞는 기록이 없으면 검증된 공개
   시스템에 기대어 가장 나은 안 하나를 고르고, 까닭과 버린 대안을 상황 기록으로 짧게 남긴다. 레퍼런스를
   `ref-add`로 기록하는 것은 고른 근거로 남길 때만이다([collection-procedure.md](references/collection-procedure.md)).
   안은 [cognitive-constraint.md](references/cognitive-constraint.md)의 규칙을 통과해야 한다.
   상세: [proposal-procedure.md](references/proposal-procedure.md).
5. Build — 실제 제품 화면으로 만든다. 가장 중요한 화면 하나를 먼저 끝까지 만들고, 6을 통과한 뒤 나머지를
   만든다. 라이브러리가 필요하면 탐지와 확정 결정에 맞춰 `scaffold`하고, 토큰은 `tokens-sync`로 `--ds-*` CSS
   변수 + 어댑터 훅에 반영한다. 상세: [library-adapters.md](references/library-adapters.md).
6. Compare — 만든 화면을 4에서 연 화면과 같은 폭으로 나란히 놓고, 못한 점을 글로 적고 고친다. 사소한 것만 남을
   때까지 되풀이하고, 통과하기 전에는 사용자에게 보이지 않는다. 통과하면 묻지 않고 다음 일로 간다.
   상세: [proposal-procedure.md](references/proposal-procedure.md#견주기).
7. Learn — 사용자가 화면을 고치라고 하거나 버리면 `design-wiki/rules.md`에 한 줄(날짜, 규칙, 사용자의 말,
   맞는 범위)로 적고 화면을 고친다. 적힌 것은 다시 묻지 않고 다음 화면에서 지킨다.
8. View / Audit — 브라우징 뷰를 생성하고 원장 무결성을 검사한다. `wiki-view`, `wiki-status`, `wiki-audit`.

**여러 안(두 경우에만, 한 라운드).** 새 제품의 첫 방향(정해진 방향이 없고 제품이 처음)이거나 사용자가
여러 개를 달라고 했으면, 4에서 서로 다른 안 3~4개를 `wiki-propose`로 기록하고 `wiki-view --write`가 만든 비교
페이지(`decisions/<id>/compare.html`)를 추천과 함께 준다. 사용자가 고르면 바로 `wiki-decide`로 확정하고 5로
간다. `--narrows`는 사용자가 더 좁혀 달라고 할 때만 쓴다.

## Gates

- 탐지 신뢰도가 low면 스캐폴딩하지 않고 사용자에게 확인한다(추측 금지).
- 화면을 만들기 전에 `wiki-gate`를 실행했고, 확정 결정과 `rules.md`를 지켰다.
- 맞는 상황 기록이 있으면 그대로 썼다. 없으면 안 하나를 만들고 고른 까닭과 버린 대안을 남겼다.
- 만든 화면은 맞는 기록대로 만든 것까지 모두 견주기를 통과한 뒤에 사용자에게 보였다.
- 여러 안을 냈다면 위 두 경우 중 하나였고, 비교 페이지의 경로를 사용자에게 줬다.
- `wiki-decide`한 결정에는 옵션 2개 이상, 사람의 선택, 사람의 이유가 있다.
- 만든 화면과 제시한 옵션이 인지 제약 규칙을 통과했다(화면당 primary 하나·필수 요소만·인식 기반·정보 단서 유지).
- 확정 결정을 수정하지 않았다. 정정은 새 결정으로 이었다.
- `wiki-audit`가 error 0으로 통과한다. 모든 쓰기는 dry-run 출력을 확인한 뒤 `--write`했다.

## 실패 명세

| 신호 (false-success 포함) | 조치 |
| --- | --- |
| 두 경우가 아닌데 시안을 여러 개 내거나, 고르라고 묻고 만들기를 멈춤 | 중단. 가장 나은 안 하나를 되돌릴 수 있는 곳에 만들고 다음으로 간다 |
| `wiki-gate`나 `rules.md`를 읽지 않고 화면을 만듦 | 먼저 읽고 어긋난 곳을 고친다 |
| 맞는 기록이 있는데 새 안을 만듦 | 새 안을 버리고 기록대로 만든다 |
| 견주지 않았거나 못한 점이 남은 화면을 사용자에게 보임 | 완료가 아니다. 나란히 놓고 못한 점을 적고 고친 뒤 보인다 |
| 에이전트가 고른 안을 `wiki-decide`로 확정하거나, 지어낸 이유를 사람의 이유로 기록 | 거부. 에이전트의 선택은 상황 기록에 남기고, 결정에는 사람의 선택과 확인된 이유만 적는다 |
| 사용자가 고친 것을 화면에만 반영하고 `rules.md`에 적지 않음 | 완료가 아니다. 한 줄로 적는다 |
| 에이전트가 고른 안을 승인 없이 합치거나 배포 | 중단. 그 프로젝트의 승인 규칙을 따른다 |
| 여러 안이 축 위치가 겹치는 변형(색만 바꾼 시안 등)이거나 없는 선택지로 개수만 채움 | 거부. 실제로 다른 안만 남긴다 |
| 와이어프레임이 외부 URL(CDN·http(s))을 참조 | 거부. 자체 포함 인라인 CSS로 다시 만든다 |
| 브라우저 NL 에이전트의 exit 0을 근거로 착각 | 근거로 쓰지 않는다. DOM/스크린샷으로 직접 검증한다 |
| ToS가 막는 사이트의 스크린샷·에셋을 저장 | 저장하지 않고 링크 + 해석만 남긴다 |
| 한 화면에 primary 행동이 여럿이거나 불필요 요소로 다음 행동이 모호함 | 인지 제약 규칙으로 다시 깎는다 |
| 탐지 결과가 미상인데 스택을 임의 가정 | 기권(exit 4). 사용자에게 스택을 묻는다 |
| 확정 결정을 덮어써 정정 | 중단. 새 결정 + supersedes로 잇는다 |
| 절대경로·비밀값을 design-wiki에 기록 | 중단. 상대경로로 바꾸고 비밀값을 제거한다 |
| audit 무결성 실패를 무시하고 완료 선언 | 완료가 아니다. 변조를 원본에서 바로잡는다 |

## 종료 조건

- 성공: 요청한 화면이나 라이브러리가 실제 제품 코드에 만들어졌고, 확정 결정과 `rules.md`에 어긋나지 않으며,
  만든 화면이 견주기를 통과했고, `wiki-audit` error가 0이다. 쓴 기록이나 고른 까닭, 변경 경로, 남은 warning을
  보고했다. 여러 안을 낸 요청은 사람의 선택·이유·근거 와이어프레임이 결정에 기록됐다.
- 기권: 탐지 신뢰도 low(빈·미상 스택), 근거·라이선스 부족, 비밀값 의심. 그럴듯한 값을 지어내지 않는다.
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
| `wiki-gate` | 화면을 만들기 전 게이트: `--topic`/`--scope` 제약 조회 (제약 있으면 exit 3). `rules.md`가 있으면 읽으라고 알린다 |
| `ref-add` | references.jsonl 에 레퍼런스(링크 + 해석) append (`--asset`은 명시 라이선스만) |
| `wiki-propose` | 여러 안을 낼 때 옵션 + 추천을 proposed 상태로 기록 (`--supersedes`). 사용자가 더 좁혀 달라고 하면 `--narrows ID --picked a [--picked c] [--narrow-note T]` |
| `wiki-decide` | 사람의 선택 + 이유로 decided 확정 (`--actor human:LABEL`). `--narrows`로 좁혀진 레코드는 거부 |
| `wiki-view` | `design-wiki/index.html` + 결정별 나란히 비교 페이지 `decisions/<id>/compare.html` 생성 (상대 링크 전용) |
| `wiki-audit` | 정본/hash/불변식 무결성 검사 (우발적 수정 검출; 실패 시 exit 2) |
| scaffold | 탐지·결정에 맞춰 라이브러리 스캐폴딩 (`--form`/`--adapter`/`--path`/`--force`) |
| `tokens-sync` | DTCG 토큰을 `--ds-*` CSS 변수 + 어댑터 훅으로 materialize |

Exit codes: 0 ok · 1 usage · 2 validation/refusal/integrity · 3 gate constraint/conflict · 4 abstain.

## References

- [detection-contract.md](references/detection-contract.md) — 탐지 입력·출력 스키마·결정 규칙.
- [design-wiki-contract.md](references/design-wiki-contract.md) — 원장 레이아웃·decision 스키마·규칙과 상황 기록의 양식·게이트·불변식.
- [collection-procedure.md](references/collection-procedure.md) — 브라우저 수집 절차·라이선스 경계.
- [reference-sources.md](references/reference-sources.md) — 무드보드·디자인 시스템·가이드라인 문서 수집 출발점 목록.
- [cognitive-constraint.md](references/cognitive-constraint.md) — 한 화면 인지 제약: 검사 가능한 6개 규칙·반례·검증 지표.
- [proposal-procedure.md](references/proposal-procedure.md) — 한 안의 절차, 견주기, 여러 안 한 라운드, 선택·supersede 흐름.
- [library-adapters.md](references/library-adapters.md) — 라이브러리 형태·어댑터별 계약·토큰 materialize.
