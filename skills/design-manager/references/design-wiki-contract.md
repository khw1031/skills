# design-wiki-contract — 결정 원장 계약

design-wiki는 대상 프로젝트 안에서 **디자인 방향 결정**을 사람이 검토·추적할 수 있는 형태로
보관하는 공간이다. 각 결정은 제시된 옵션(HTML 와이어프레임 근거), 선택, 이유, 출처를 함께
기록하며, 이후의 모든 제안은 먼저 이 원장을 조회해 기존 결정에 의해 gate된다. 이 문서는 그
파일 레이아웃, 스키마, exit code, append-only·supersession 규칙, gate 의미를 정의한다.

## TOC

- [위치](#위치)
- [레이아웃](#레이아웃)
- [decision.json 스키마](#decisionjson-스키마)
- [topic taxonomy](#topic-taxonomy)
- [references.jsonl](#referencesjsonl)
- [tokens.json (DTCG)](#tokensjson-dtcg)
- [append-only와 supersession](#append-only와-supersession)
- [wiki-gate 의미](#wiki-gate-의미)

## 위치

위치는 대상 프로젝트 루트의 `design-wiki/`이며, monorepo에서는 workspace 루트에 둔다.
사람이 검토·PR 리뷰할 수 있어야 하므로 dotdir가 아니라 일반 디렉토리다. 이것은 대상 프로젝트의
데이터이며 스킬 저장소에는 아무것도 쓰지 않는다. frontmatter `metadata.operating-targets`에
선언된다. 원장 안에는 비밀값·개인정보·절대경로를 기록하지 않는다.

## 레이아웃

```
design-wiki/
  wiki.json                      # 파생 index (쓰기마다 재생성)
  detection.json                 # 마지막 detect --write 스냅샷 (파생, 재생성 가능)
  references.jsonl               # append-only 수집 레퍼런스 (link + interpretation)
  tokens.json                    # 라이브러리가 materialize하는 DTCG 토큰
  decisions/
    001-library-form/
      decision.json              # 기계가독 결정 레코드
      README.md                  # 사람이 읽는 산문: 질문·옵션·선택·이유
      options/
        a.html … f.html          # 자기완결 wireframe (inline CSS, 외부 URL 없음)
      compare.html               # wiki-view 출력: 모든 옵션 나란히 비교 (파생)
  index.html                     # wiki-view 출력 (파생, 상대 링크만)
```

`wiki.json`·`detection.json`·`index.html`·`decisions/*/compare.html`은 파생물로 언제든 재생성된다. `references.jsonl`은
append-only다. `decisions/`의 결정 레코드는 아래 규칙에 따라 immutable하다.

## decision.json 스키마

schemaVersion 1. top-level 필드:

| field | 타입 | 설명 |
| --- | --- | --- |
| `schemaVersion` | number | 1 |
| `id` | string | `"NNN-<topic>"` 형식 (예: `001-library-form`) |
| `seq` | number | 원장 내 증가 순번 |
| `topic` | string | kebab key (topic taxonomy 참조) |
| `scope` | string[] | dotted-path 목록 (예: `library.form`, `tokens.color`) |
| `question` | string | 사람에게 물은 결정 질문 |
| `status` | enum | `proposed` \| `decided` \| `superseded` |
| `options` | object[] | 제시한 옵션들 (아래 표) |
| `recommendation` | object | `{ option, reasons[] }` — 에이전트 추천 |
| `chosen` | string\|null | 사람이 고른 option id, 미결이면 null |
| `reason` | string\|null | 사람이 밝힌/확인한 이유 |
| `reasonStatus` | enum\|null | `human-stated` \| `human-confirmed` \| null |
| `actor` | string\|null | `human:<label>` — 결정 주체 |
| `proposedAt` | string | ISO 시각 |
| `decidedAt` | string\|null | ISO 시각, decide 시 설정 |
| `supersedes` | string\|null | 이 레코드가 대체하는 이전 결정 id |
| `supersededBy` | string\|null | 이 레코드를 대체한 이후 결정 id |
| `narrows` | object\|null | 2라운드 레코드만: `{ decision, picked[], note }` — 좁힌 1라운드 id, 거기서 사람이 고른·섞은 option id, 사람이 말한 섞는 방법(없으면 null). 이 필드가 없는 이전 레코드는 null과 같다 |
| `provenance` | object | `{ designInputs[], references[] }` |
| `recordSha256` | string | 아래 규칙으로 계산한 무결성 해시 |

`options[]` 각 원소:

| field | 설명 |
| --- | --- |
| `id` | 소문자 kebab 토큰 — 보통 `a`…`f`, 열거형 주제는 값 자체(예 `in-app-module`) 가능. 중복 불가 |
| `title` | 옵션 제목 |
| `wireframe` | 상대 경로 `options/a.html` |
| `wireframeSha256` | 해당 wireframe 파일의 sha256 |
| `summary` | 옵션 요약 |
| `agentAssessment` | 에이전트의 트레이드오프 평가 |
| `references` | 근거 ref id 목록 (references.jsonl의 id) |

`provenance`: `designInputs`(참고한 기존 입력, 예 `DESIGN.md`), `references`(gate를 만족시키기
위해 인용한 기존 결정 id 또는 ref id).

## topic taxonomy

문서화된 시작 taxonomy이며 강제는 아니다(새 topic은 kebab로 추가 가능):
`library-form`, `style-adapter`, `color-mode`, `type-scale`, `spacing-density`,
`radius-elevation`, `component-primitives`, `layout-shell`, `motion`.

## references.jsonl

append-only. 한 줄당 JSON 하나:

```json
{"id":"ref-001","url":"https://example.com/x","title":"...","interpretation":"가져올 것/버릴 것","tags":[],"license":"metadata-only","asset":null,"capturedAt":"<ISO>"}
```

- 기본은 **link + interpretation만** 저장한다. `license`가 `metadata-only`이거나 `unknown`이면
  `asset`은 반드시 null이다.
- `asset`은 `--asset`이 주어지고 `license`가 `metadata-only`·`unknown`이 아닌 경우에만
  `references/assets/<file>` 경로를 가질 수 있다(출처별 사용자 승인).

## tokens.json (DTCG)

W3C DTCG 형식: 중첩 group, leaf에 `$type`/`$value`(선택적 `$description`). `tokens-sync`가 이를
`--ds-<group>-<name>` CSS 변수로 flatten한다. 방향을 바꾸는 토큰 변경(예 `color-mode`)은 먼저
wiki 결정을 거친다. `tokens.json` 자체는 결정 레코드가 아니라 materialization 입력이다.

## append-only와 supersession

- `references.jsonl`은 append-only다. 이미 쓴 줄을 수정·삭제하지 않는다.
- `decided` 상태의 `decision.json`은 immutable하다. **단 하나의 예외**: 더 새로운 레코드가
  `supersedes=<id>`로 결정될 때, 대상 레코드에 `supersededBy`를 설정하고 `status`를 `superseded`로
  바꾸는 것만 허용된다.
- 2라운드는 1라운드를 수정하지 않는다. 1라운드 레코드는 `proposed`로 남고, 2라운드 레코드의
  `narrows.decision`이 그것을 가리킨다. 비교 페이지와 index는 이 관계를 역으로 계산해 표시한다.
- `recordSha256`은 이 필드를 빈 값으로 둔 채 나머지 immutable 필드에 대해 sha256을 계산해 decide
  시점에 채운다. `wiki-audit`는 immutable 필드에 대해 `recordSha256`을 재계산해 무결성을
  검사한다(우발적 수정 검출; 불일치 시 exit 2). wireframe 파일의 해시가 `options[].wireframeSha256`과
  다르면 마찬가지로 exit 2.

## wiki-gate 의미

`wiki-gate --topic T [--scope S ...]`는 `decided` 레코드 중 `topic == T`이거나 어떤 `scope`가
주어진 `S` 중 하나와 prefix를 공유하는 것을 반환한다.

- 제약 없음 → **exit 0**.
- 제약 있음 → **exit 3** (JSON + 각 제약의 한 줄 요약).
- 모든 제안 단계는 먼저 gate를 실행해야 한다. 결과가 있으면 (a) 그 결정에 **부합**하고
  `provenance.references`에 해당 id를 인용하거나, (b) 명시적으로 **supersede**한다.
- `decided` 활성 레코드가 있는 topic에 `--supersedes` 없이 `wiki-propose`하면 exit 3.
- `wiki-decide` 거부(exit 2): `--reason` 누락, `actor`가 `human:*`가 아님, 옵션 2개 미만,
  wireframe sha 불일치, 다른 레코드가 `narrows`로 좁힌 1라운드 레코드(최종 라운드를 decide한다).
- `wiki-propose` 거부: 옵션 2개 미만·id가 kebab이 아님·id 중복(exit 2). `--narrows` 대상이 없음·`proposed`가
  아님·topic이 다름·`--picked`가 대상 옵션이 아님(exit 2), `--narrows` 없이 `--picked`·`--narrow-note`만
  줌 또는 `--narrows`에 `--picked`가 없음(exit 1). CLI 하한은 2개이고 4~6개 규칙은
  [proposal-procedure.md](proposal-procedure.md)의 라운드 규칙이 정한다.
- 1라운드 레코드는 decided가 아니므로 그 자체로는 gate 제약이 되지 않는다. 두 라운드 사이의 gate 결과는
  기존 decided 레코드만 정한다(새 topic이면 exit 0, `--supersedes`로 기존 결정을 바꾸는 중이면 그 결정 때문에
  exit 3). 2라운드가 decide되면 그것이 새 제약이 된다.

`wiki.json`은 파생 index다: `{ schemaVersion, project, createdAt, decisions[{id,topic,status,chosen,decidedAt}] }`. 쓰기마다 재생성한다.
