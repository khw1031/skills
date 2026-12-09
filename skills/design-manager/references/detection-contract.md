# Detection Contract

대상 JS/TS 프로젝트의 스택을 로컬 정적 분석만으로 감지하는 detector의 계약이다. 입력으로
무엇을 읽는지, 출력 JSON이 어떤 필드를 갖는지, 그리고 감지 결과를 권고로 바꾸는 결정 규칙을
빠짐없이 규정한다. detector는 네트워크·설치·실행 없이 파일만 읽으며, 판단이 불확실하면
추측하지 않고 사용자에게 묻는다.

## Table of Contents

- [원칙](#원칙)
- [Inputs read](#inputs-read)
  - [설정·매니페스트 파일](#설정매니페스트-파일)
  - [Dependency signals](#dependency-signals)
  - [Bounded file scan](#bounded-file-scan)
- [Output schema](#output-schema)
  - [top-level 필드](#top-level-필드)
  - [monorepo](#monorepo)
  - [framework](#framework)
  - [css](#css)
  - [uiLibrary](#uilibrary)
  - [designInputs](#designinputs)
  - [recommendation](#recommendation)
  - [confidence·unknowns](#confidenceunknowns)
- [Decision rules](#decision-rules)
  - [libraryForm](#libraryform)
  - [styleAdapter](#styleadapter)
  - [kind ui heuristic](#kind-ui-heuristic)
  - [confidence gate와 CLI exit](#confidence-gate와-cli-exit)

## 원칙

- 모든 입력은 로컬이고 optional이다. 없는 파일은 결측으로 처리하고 오류로 만들지 않는다.
- detector는 코드를 실행하지 않는다. 설정 파일도 파싱만 하고 require/import 하지 않는다.
- 출력에는 절대경로가 없어야 한다. 모든 경로는 대상 루트 기준 상대경로다 (relPath guard).
- 불확실하면 추측 대신 낮은 confidence를 내고, 게이트가 사용자 확인을 요구한다.

## Inputs read

### 설정·매니페스트 파일

detector는 대상 루트에서 다음을 읽는다. 전부 존재하지 않을 수 있으며 결측은 신호의 부재로만
해석한다.

- root package.json — `workspaces` 필드(배열 또는 `{packages:[]}`), `packageManager` 필드,
  `dependencies`·`devDependencies`.
- pnpm-workspace.yaml — `packages:` 리스트를 파싱해 워크스페이스 glob을 얻는다.
- turbo.json, nx.json, lerna.json — orchestrator 판별 신호.
- lockfile — pnpm-lock.yaml, yarn.lock, package-lock.json, bun.lock 또는 bun.lockb.
  packageManager 필드가 없을 때 packageManager를 보강한다.
- tsconfig.json — 존재하면 language를 `ts`로 본다.
- tailwind.config.js, tailwind.config.cjs, tailwind.config.mjs, tailwind.config.ts —
  Tailwind 설정 경로(configPath) 후보.
- postcss.config.* — PostCSS 플러그인 신호(특히 @tailwindcss/postcss).
- components.json — shadcn 설정. `style`, `tailwind.css`(entry CSS 경로)를 읽는다.
- 각 워크스페이스 패키지의 package.json — 패키지별 name·deps·exports.

경로별 우선순위가 필요하면 tailwind 설정은 `.ts` → `.mjs` → `.cjs` → `.js` 순으로 첫 존재를
configPath로 채택한다.

### Dependency signals

root와 각 워크스페이스 package.json의 deps·devDeps 합집합에서 아래 존재 여부를 본다.

CSS·스타일링:

- tailwindcss — 여기에 @tailwindcss/postcss 또는 @tailwindcss/vite가 함께 있으면 major 4로
  본다. 둘 다 없으면 major 3으로 본다.
- @vanilla-extract/css, styled-components, @emotion/* (@emotion/react 등), @pandacss/dev,
  @stitches/react, @linaria/*, sass.
- class-variance-authority, tailwind-merge, clsx — Tailwind 유틸 생태계 보조 신호.

UI 라이브러리·primitive:

- @base-ui-components/react, @radix-ui/* — shadcn primitive 판별.

프레임워크:

- next, vite, @remix-run/*, astro, nuxt, svelte.

한 신호가 여러 곳에서 잡히면 존재로 한 번만 센다. 버전은 package.json에 적힌 범위 문자열을
그대로 참고하되, tailwind major 판정은 위 postcss/vite 플러그인 동반 여부를 우선한다.

### Bounded file scan

의존성만으로 갈리지 않는 CSS 방식은 파일 개수로 보강한다. 스캔은 depth ≤ 6로 제한하고
node_modules, .git, dist, .next 디렉토리는 건너뛴다. 아래 확장자별 개수를 센다.

- *.module.css, *.module.scss — CSS Modules.
- *.css.ts — vanilla-extract.
- *.scss — Sass.
- *.css — plain CSS.
- *.styled.ts — styled 관용 파일.

또한 DESIGN.md와 design/tokens* (design/tokens.json, design/tokens/ 등)의 존재를
designInputs 신호로 기록한다.

## Output schema

detector는 결과를 stdout에 JSON으로 낸다. `--write`가 주어지면 대상의
design-wiki/detection.json 에도 같은 JSON을 쓴다. 아래는 모든 필드의 의미다.

### top-level 필드

```json
{
  "schemaVersion": 1,
  "detectedAt": "2026-09-02T00:00:00Z",
  "packageManager": "pnpm",
  "language": "ts"
}
```

- schemaVersion — 계약 버전. 현재 항상 `1`.
- detectedAt — 감지 시각 ISO-8601.
- packageManager — `pnpm` | `npm` | `yarn` | `bun` | `unknown`. packageManager 필드 →
  lockfile 순으로 판별하고 근거가 없으면 unknown.
- language — `ts` | `js`. tsconfig.json 존재 시 ts.

### monorepo

```json
{
  "isMonorepo": true,
  "tool": "pnpm-workspaces",
  "orchestrator": "turbo",
  "packages": [{ "name": "@acme/ui", "path": "packages/ui", "kind": "ui" }]
}
```

- isMonorepo — 워크스페이스 신호가 하나라도 있으면 true.
- tool — `pnpm-workspaces` | `npm-workspaces` | `yarn-workspaces` | `none`.
  pnpm-workspace.yaml → npm/yarn의 root `workspaces` 필드 순으로 판별.
- orchestrator — `turbo` | `nx` | `lerna` | `null`. 각 설정 파일 존재로 판별.
- packages — 워크스페이스 glob을 전개해 얻은 패키지 목록. 각 항목은 name, path(상대경로),
  kind: `app` | `lib` | `ui` | `unknown`.

### framework

```json
{ "name": "next", "version": "15.1.0" }
```

- name — `next` | `vite-react` | `remix` | `astro` | `nuxt` | `sveltekit` | `unknown`.
  next/nuxt/astro는 동명 의존성, vite+react 조합은 vite-react, @remix-run/*는 remix,
  svelte(+vite)는 sveltekit로 매핑한다.
- version — 감지된 의존성 버전 문자열. 없으면 생략 가능.

### css

```json
{
  "primary": "tailwind",
  "tailwind": { "present": true, "major": 4, "configPath": "tailwind.config.ts", "entryCss": "app/globals.css" },
  "evidence": [{ "kind": "dep", "value": "tailwindcss" }, { "kind": "dep", "value": "@tailwindcss/postcss" }]
}
```

- primary — 프로젝트의 주 스타일링 방식. enum: `tailwind`, `css-modules`,
  `vanilla-extract`, `styled-components`, `emotion`, `panda`, `sass`, `plain-css`,
  `unknown`. 의존성 신호가 우선하고, 갈릴 때 bounded scan 개수로 최다 방식을 택한다.
  아무 신호도 없으면 unknown.
- tailwind — Tailwind 세부. present, major(`3` | `4` | `null`), configPath, entryCss
  (components.json의 `tailwind.css` 또는 스캔으로 찾은 진입 CSS).
- evidence — 판정 근거 배열. 각 항목 kind: `dep` | `file` | `count`, value는 신호 이름이나
  개수 요약.

### uiLibrary

```json
{
  "shadcn": { "present": true, "configPath": "components.json", "style": "new-york", "primitives": "base-ui" },
  "headless": ["@radix-ui/react-dialog"],
  "styled": ["class-variance-authority", "tailwind-merge"],
  "existingDesignSystemPackage": { "name": "@acme/ui", "path": "packages/ui" }
}
```

- shadcn — components.json 존재로 present 판정. style은 그 파일의 `style` 값. primitives는
  @base-ui-components/react가 있으면 `base-ui`, @radix-ui/*면 `radix`, 아니면 `unknown`.
- headless — 감지된 headless primitive 의존성 목록.
- styled — cva·tailwind-merge·clsx 등 스타일 유틸 목록.
- existingDesignSystemPackage — kind ui로 판정된 기존 패키지({name, path}) 또는 없으면
  `null`.

### designInputs

```json
["DESIGN.md"]
```

- 발견한 디자인 입력 파일·경로 목록. DESIGN.md, design/tokens* 등. 없으면 빈 배열.

### recommendation

```json
{
  "libraryForm": "workspace-package",
  "libraryPath": "packages/ui",
  "styleAdapter": "tailwind-v4",
  "reasons": ["monorepo without existing design system package"]
}
```

- libraryForm — `workspace-package` | `in-app-module` | `extend-existing`.
- libraryPath — 라이브러리를 둘 상대경로.
- styleAdapter — `tailwind-v4` | `tailwind-v3` | `css-modules` | `vanilla-extract` |
  `styled` | `css-variables-only`.
- reasons — 위 선택의 근거 문자열 배열.

### confidence·unknowns

- confidence — `high` | `medium` | `low`. 주 신호가 명확하면 high, 일부 결측·모순이면
  medium, css.primary가 unknown이거나 package.json이 없으면 low.
- unknowns — 확정하지 못한 항목 이름 배열. 예: `["framework", "tailwind.major"]`.

## Decision rules

### libraryForm

- isMonorepo이고 existingDesignSystemPackage가 있으면 → libraryForm은 `extend-existing`,
  libraryPath는 그 패키지 path.
- isMonorepo이고 existing이 없으면 → `workspace-package`를 packages/ui에 둔다. 그 경로가
  이미 다른 패키지에 점유돼 있으면 packages/design-system로 둔다.
- monorepo가 아니면 → `in-app-module`을 src/design-system에 둔다. 패키지화는 이후 위키
  옵션으로만 제안하고 기본값으로 삼지 않는다.

### styleAdapter

styleAdapter는 css.primary를 아래로 매핑한다.

- tailwind + major → major 4면 `tailwind-v4`, major 3이면 `tailwind-v3`.
- css-modules → `css-modules`.
- vanilla-extract → `vanilla-extract`.
- styled-components 또는 emotion → `styled`.
- sass, plain-css, 또는 unknown → `css-variables-only`.

panda·stitches·linaria 등 위 매핑에 직접 대응이 없는 값은 `css-variables-only`로 낮춰
잡되 unknowns에 스타일 방식을 남긴다.

### kind ui heuristic

패키지의 kind를 `ui`로 판정하는 조건은 다음 중 하나다.

- 패키지 name이 정규식 `/(^|\/)(ui|design-system|components)$/` 에 매치.
- package.json의 `exports`가 `"./components"` 진입점을 노출.

그 외 앱 성격(프레임워크 의존성 보유)은 `app`, 라이브러리성은 `lib`, 판단 불가는
`unknown`.

### confidence gate와 CLI exit

- confidence가 low면 CLI는 exit code 4로 종료한다. 단 `--allow-low-confidence`가 주어지면
  종료하지 않고, 이 경우 skill이 사용자에게 되물으며 절대 추측으로 값을 채우지 않는다.
- 모든 출력 경로는 상대경로여야 한다. 절대경로가 하나라도 섞이면 relPath guard 위반이다.
