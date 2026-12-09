# library-adapters — 라이브러리 형태와 스타일 어댑터

design-manager가 대상 프로젝트에 디자인 시스템 라이브러리를 만들 때, 어떤 **형태**(form)로
두고 어떤 **스타일 어댑터**(styleAdapter)로 구현할지는 detection 결과가 결정한다. 이 문서는 그
매핑 규칙과 어댑터별 계약, 그리고 tailwind가 아닌 스택에서 shadcn 관례를 어떻게 옮기는지를
정의한다. 값·부품은 항상 `--ds-` prefix CSS 변수(`tokens.css`)를 단일 정본으로 소비한다.

## TOC

- [라이브러리 형태 결정 규칙](#라이브러리-형태-결정-규칙)
- [어댑터별 계약 표](#어댑터별-계약-표)
- [토큰 materialization (어댑터별)](#토큰-materialization-어댑터별)
- [shadcn on a non-tailwind stack](#shadcn-on-a-non-tailwind-stack)
- [불변식](#불변식)

## 라이브러리 형태 결정 규칙

형태 id는 `workspace-package | in-app-module | extend-existing` 세 가지다. detection이 형태와
기본 경로를 정하는 규칙은 [detection-contract.md](detection-contract.md)의 libraryForm 절이
정본이다. detection의 `recommendation.libraryForm`을 기본값으로 쓰되, 사용자가 wiki 결정으로 다른
형태를 확정했다면 그 결정이 우선한다(`scaffold`는 확정된 형태와 충돌하면 exit 3).

단일 레포에서 패키지화(`workspace-package`로 승격)는 기본값이 아니라 **wiki 옵션**으로 제안한다.
형태는 라이브러리의 물리적 위치·배포 경계만 정하며, 스타일 구현 방식은 아래 어댑터가 정한다.

## 어댑터별 계약 표

어댑터 id는 detection의 `css.primary`에서 매핑된다 — 그 매핑 규칙은
[detection-contract.md](detection-contract.md)의 styleAdapter 절이 정본이다. 아래 표는 각 어댑터가
어떻게 구현되는지의 계약이다.

| 어댑터 | entry file | 토큰 소비 | components.json | primitives | variant helper |
| --- | --- | --- | --- | --- | --- |
| `tailwind-v4` | `src/styles.css` (`@import "tailwindcss"`) | `@theme` 블록이 `--ds-*`를 유틸로 노출 | 사용 | Base UI | `cva` |
| `tailwind-v3` | `tailwind.config.*` + entry css | `tailwind.tokens.cjs`가 theme.extend로 주입 | 사용 | Base UI (없으면 Radix) | `cva` |
| `css-modules` | `Button.module.css` 등 | `.module.css`에서 `var(--ds-*)` 참조 | 미사용 | Base UI | `clsx` |
| `vanilla-extract` | `theme.css.ts` + `*.css.ts` | `tokens.css.ts`의 contract가 `--ds-*` 바인딩 | 미사용 | Base UI | `clsx` |
| `styled` | `styled.ts` / 컴포넌트 인라인 | 템플릿에서 `var(--ds-*)` 참조 | 미사용 | Base UI | `clsx` |
| `css-variables-only` | `tokens.css` + plain css | plain css가 `var(--ds-*)` 직접 참조 | 미사용 | Base UI | `clsx` |

공통: 모든 어댑터의 컴포넌트는 headless 동작을 `@base-ui-components/react`에서 가져오고,
겉모양은 어댑터 방식으로 입히되 **색·간격·radius 등 값은 반드시 `var(--ds-*)`로만** 참조한다
(하드코딩 값 금지). `components.json`은 tailwind 계열에서만 생성한다.

## 토큰 materialization (어댑터별)

`tokens-sync`는 DTCG `tokens.json`을 `--ds-<group>-<name>` CSS 변수로 flatten한 `tokens.css`
(`:root { ... }`)를 항상 만든다. 그 위에 어댑터별 hook을 추가한다.

- `tailwind-v4`: entry css에 `@theme { --color-action: var(--ds-color-action); ... }` 블록을 써서
  토큰을 tailwind 유틸/테마로 노출한다.
- `tailwind-v3`: `tailwind.tokens.cjs`를 생성해 `theme.extend`에서 `var(--ds-*)`를 참조하도록 하고
  config가 이를 require한다.
- `vanilla-extract`: `tokens.css.ts`에서 `createGlobalThemeContract`/바인딩으로 `--ds-*`를 노출한다.
- `css-modules` · `styled` · `css-variables-only`: 별도 hook 없이 `tokens.css`의 CSS 변수만 소비한다.

## shadcn on a non-tailwind stack

design-manager는 **shadcn CLI를 실행하지 않는다.** `npx shadcn add ...` 같은 명령은 tailwind
클래스가 박힌 소스를 내려받아 대상 스택을 tailwind로 강제하기 때문이다. tailwind가 아닌 스택
(css-modules·vanilla-extract·styled·css-variables-only)에서는 다음을 따른다.

- 동작(behavior)은 `@base-ui-components/react`의 headless primitive에서 그대로 가져온다.
- 겉모양은 **프로젝트 자신의 CSS 방식**으로 다시 입히되 `tokens.css`의 `var(--ds-*)`만 참조한다.
- shadcn 컴포넌트에서 옮기는 것은 **클래스가 아니라 anatomy**(부위 구성·상태·접근성 속성·variant
  축)다. 클래스 문자열을 복사하지 않는다.
- tailwind 계열이라면 shadcn 관례(`components.json`, `cva` variant, Base UI primitive)를 따르되,
  여전히 CLI 대신 이 스킬의 scaffold 에셋으로 부품을 생성해 토큰 소비를 강제한다.

## 불변식

1. 값의 단일 정본은 `tokens.css`의 `--ds-*` 변수다. 컴포넌트는 값을 하드코딩하지 않는다.
2. 형태(form)와 어댑터는 wiki 결정으로 확정될 수 있고, 확정되면 scaffold가 이를 어긴 요청을 거부한다.
3. `components.json`은 tailwind-v4·tailwind-v3에서만 만든다.
4. shadcn CLI는 어떤 스택에서도 실행하지 않는다.
