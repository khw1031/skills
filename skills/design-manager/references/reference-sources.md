# reference-sources — 수집 출발점 사이트 목록

이 문서는 어디서 찾을지의 목록이다. 수집된 레퍼런스 자체는 대상 프로젝트의
`design-wiki/references.jsonl`(이 스킬)이 소유하며 여기에 쓰지 않는다. 목록은 출발점이며
자유 검색(WebSearch·`site:` 쿼리·사용자 첨부)과 병행한다. 링크는 정적 절차 자료이고,
접근 등급과 URL은 시간이 지나면 낡으므로 각 절의 "최종 검증" 날짜를 기준으로 갱신한다.

## TOC

- [접근 등급](#접근-등급)
- [A. 무드보드·영감·실제 제품 스크린샷](#a-무드보드영감실제-제품-스크린샷)
- [B. 디자인 시스템 컴포넌트 라이브러리](#b-디자인-시스템-컴포넌트-라이브러리)
- [C. 공개 디자인 시스템 가이드라인 문서](#c-공개-디자인-시스템-가이드라인-문서)
- [D. 실제 제품의 DESIGN.md 예시](#d-실제-제품의-designmd-예시)

## 접근 등급

- direct-browse: 로그인 없이 공개 페이지가 렌더된다. 사람처럼 여는 세션(collection-procedure의 Aside 절차)은 정당한 사용이다. 봇 차단(403)·레이트리밋(429)이 있어도 사이트 자체는 실재하며, 이 스킬은 명시 라이선스 없이는 에셋을 저장하지 않는다.
- keyless-api: 키·토큰·로그인 없이 문서화된 공개 JSON 엔드포인트. 반환 이미지의 라이선스는 별개다.
- link+interpret-only: ToS가 스크래핑·캐시·재호스팅·자동접근을 금지하고 콘텐츠가 유료 제품이거나, 티저 이상은 로그인이 필요한 경우. URL을 열어 해석만 남기고 DOM 추출 루프·스크린샷 저장을 하지 않는다.

## A. 무드보드·영감·실제 제품 스크린샷

최종 검증: 2026-09-02

| name | url | kind | tier | goodFor | note |
| --- | --- | --- | --- | --- | --- |
| Mobbin | https://mobbin.com | product-screens | link+interpret-only | 실제 출시 앱의 화면 흐름과 상태 전환을 카테고리·플로우별로 촘촘히 비교해 볼 수 있다 | ToS가 스크래핑·캐싱·재호스팅을 금지하므로 링크를 열어 눈으로만 참고한다 |
| Page Flows | https://pageflows.com | product-screens | link+interpret-only | 실제 앱의 회원가입·결제 같은 전체 플로우를 화면 단위 녹화로 순서대로 따라갈 수 있다 | 유료 구독 라이브러리이고 ToS가 브라우징 기반 참고 사용을 명시 허용하지 않아 링크만 열어 본다 |
| ScreensDesign | https://screensdesign.com | product-screens | direct-browse | iOS 앱의 온보딩·빈 상태·에러 화면 같은 세부 상태별 스크린샷을 무료로 훑어볼 수 있다 | 로그인 없이 홈페이지에서 바로 스크린샷을 열람할 수 있다 (모바일 중심) |
| App Store | https://www.apple.com/app-store | product-screens | direct-browse | 실제 스토어 스크린샷과 설명 문구로 카테고리별 온보딩·과금 유도 문구 관례를 확인할 수 있다 | 모바일 앱 중심이며 스크린샷 해상도가 기기별로 다르니 참고용으로만 본다 |
| Google Play | https://play.google.com/store/apps | product-screens | direct-browse | 안드로이드 앱의 스토어 스크린샷과 리뷰로 iOS와 다른 모바일 UI 관례 차이를 비교할 수 있다 | 모바일 앱 중심이며 지역·기기 설정에 따라 노출 앱이 달라질 수 있다 |
| Dribbble | https://dribbble.com | gallery | direct-browse | 아이콘·일러스트·마이크로 인터랙션 같은 비주얼 디테일과 색감 트렌드를 짧은 샷 단위로 훑어볼 수 있다 | 실제 서비스 전체 화면보다 조각난 비주얼 샷이 많아 플로우 참고에는 약하다 |
| Behance | https://www.behance.net | gallery | direct-browse | 브랜딩부터 앱까지 하나의 프로젝트를 케이스 스터디로 묶어 전체 톤앤매너를 볼 수 있다 | 웹 중심 포트폴리오 플랫폼이며 프로젝트별 완성도 편차가 크다 |
| SiteInspire | https://www.siteinspire.com | gallery | direct-browse | 스타일·업종·타입별로 태깅된 웹사이트를 필터링해 레이아웃 밀도와 타이포 조합을 비교할 수 있다 | 웹사이트 전체 페이지 위주이고 모바일 앱 화면은 다루지 않는다 (자동 요청은 레이트리밋됨) |
| Land-book | https://land-book.com | gallery | direct-browse | 랜딩페이지를 색상·업종·디바이스별로 필터링해 히어로 섹션 구성 패턴을 모아 볼 수 있다 | 웹 랜딩 중심이며 일부 기능은 유료 플랜 전용, 자동 요청은 봇 차단될 수 있다 |
| Lapa Ninja | https://www.lapa.ninja | gallery | direct-browse | SaaS·이커머스 등 업종별 랜딩페이지 전체 스크린샷을 카테고리로 모아 흐름을 빠르게 훑을 수 있다 | 웹 랜딩 전용이며 앱 화면은 다루지 않고, 자동 요청은 봇 차단될 수 있다 |
| One Page Love | https://onepagelove.com | gallery | direct-browse | 원페이지 웹사이트의 섹션 구성과 스크롤 스토리텔링 순서를 참고할 수 있다 | 웹 원페이지 사이트에 특화되어 멀티페이지 플로우 참고에는 맞지 않는다 |
| Refero | https://refero.design | gallery | direct-browse | 모바일과 웹 화면을 나란히 큐레이션해 컴포넌트 단위로 비교 검색할 수 있다 | 모바일·웹 화면을 함께 다루는 절충형 갤러리다 |
| CollectUI | https://collectui.com | gallery | direct-browse | 데일리 UI 챌린지 결과물로 한 컴포넌트를 여러 디자이너가 어떻게 다르게 푸는지 비교할 수 있다 | 개인 챌린지 제출물 모음이라 실제 출시 서비스보다 실험적인 시안이 많다 |
| Muzli | https://muz.li | gallery | direct-browse | 여러 디자인 매체의 최신 글과 트렌드를 한 피드로 모아 최근 관심사를 빠르게 훑을 수 있다 | 브라우저 확장 중심 서비스라 웹에서는 요약 피드만 제공된다 |
| Awwwards | https://www.awwwards.com | award | direct-browse | 심사위원 평점과 함께 최신 인터랙션·모션 트렌드를 선도하는 웹사이트를 확인할 수 있다 | 실험적 웹 에이전시 사이트가 많아 실제 서비스형 UI보다 쇼케이스 성격이 강하다 |
| The FWA | https://thefwa.com | award | direct-browse | 디지털 캠페인·인터랙티브 웹 실험작 중심으로 과감한 모션과 스크롤 연출을 참고할 수 있다 | 캠페인성 마이크로사이트가 많아 범용 서비스 UI 참고에는 적합하지 않다 |
| CSS Design Awards | https://www.cssdesignawards.com | award | direct-browse | 오늘의 웹사이트 수상작을 통해 UI·UX·이노베이션 세 기준으로 나뉜 평가 관점을 참고할 수 있다 | Awwwards와 유사한 성격의 웹 수상작 갤러리다 |
| Product Hunt | https://www.producthunt.com | community | direct-browse | 새로 출시된 서비스의 소개 이미지와 사용자 반응으로 어떤 화면이 실제로 주목받는지 볼 수 있다 | 제품 소개 위주라 상세 화면 스크린샷 제공 여부는 서비스마다 다르다 |
| Designer News | https://www.designernews.co | community | direct-browse | 디자이너 커뮤니티가 고른 링크로 요즘 화제가 되는 아티클과 도구를 따라갈 수 있다 | 뉴스레터 형태라 실시간 토론보다 큐레이션 링크 모음에 가깝다 |
| Notefolio | https://notefolio.net | kr | direct-browse | 국내 디자이너 포트폴리오로 한국 실무에서 통용되는 발표 구성과 톤앤매너를 볼 수 있다 | 완성작 포트폴리오 위주라 실제 서비스 화면보다 발표용 슬라이드가 많다 |
| GDWEB | https://www.gdweb.co.kr | kr | direct-browse | 국내 웹디자인 어워드 수상작으로 한국 시장에서 선호되는 레이아웃과 카피 톤을 확인할 수 있다 | 에이전시 포트폴리오 소개 성격이 강해 실제 트래픽 있는 서비스와는 다를 수 있다 |
| WWIT | https://wwit.design | kr | direct-browse | 국내 앱 서비스의 실제 화면을 카테고리별로 모아 한국형 온보딩·결제 UI 관례를 참고할 수 있다 | 한국 앱에 특화되어 해외 서비스 대비 표본 수가 적다 |
| Are.na | https://api.are.na/v2 | api | keyless-api | 큐레이션된 채널을 검색해 이미지·링크 뭉치를 무드보드 재료로 가져올 수 있다 | 인증 없는 GET으로 JSON이 반환됨을 확인했다 (반환 이미지 라이선스는 별개) |
| Wikimedia Commons | https://commons.wikimedia.org/w/api.php | api | keyless-api | 저작권 정리된 이미지 검색 결과를 API로 받아 라이선스 걱정 없이 무드보드에 쓸 수 있다 | 인증 없는 GET으로 JSON이 반환됨을 확인했다 |

## B. 디자인 시스템 컴포넌트 라이브러리

이 절의 모든 항목은 direct-browse다. 예외는 note에 명시한다. 최종 검증: 2026-09-02

| name | url | role | primitives | css | adapterFit | license | note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Base UI | https://base-ui.com | primitives | self | unstyled | any | MIT | 이 스킬의 기본 headless 프리미티브, 패키지 @base-ui-components/react |
| Radix Primitives | https://www.radix-ui.com/primitives | primitives | self | unstyled | any | MIT | 무스타일 프리미티브, 최신 배포는 통합 radix-ui 패키지 |
| Radix Themes | https://www.radix-ui.com/themes/docs | styled | radix | plain-css | css-variables-only | MIT | Radix Primitives 위의 사전 스타일드 킷, 테마를 CSS 변수로 제어 |
| React Aria Components | https://react-aria.adobe.com | primitives | self | unstyled | any | Apache-2.0 | 훅 기반 헤드리스, 렌더 프롭으로 스타일 자유 |
| Ark UI | https://ark-ui.com | primitives | self | unstyled | any | MIT | React/Vue/Solid/Svelte 프레임워크 애그노스틱 상태 머신 기반 |
| Headless UI | https://headlessui.com | primitives | self | unstyled | tailwind-v4 / tailwind-v3 | MIT | Tailwind CSS와 짝을 이루도록 설계된 헤드리스 컴포넌트 |
| shadcn/ui | https://ui.shadcn.com | copy-paste | base-ui / radix | tailwind | tailwind-v4 / tailwind-v3 | MIT | anatomy 기준으로만 참고, CLI 실행 금지, 2026년 7월부터 Base UI가 기본값 |
| MUI | https://mui.com/material-ui | styled | own | emotion | styled | MIT | 대규모 스타일드 킷, 디자인 원본은 C의 Material Design |
| Mantine | https://mantine.dev | styled | own | css-modules | css-modules | MIT | 컴포넌트 전체가 네이티브 CSS Modules로 스타일링됨 |
| Chakra UI | https://www.chakra-ui.com | styled | ark | panda | css-variables-only | MIT | v3에서 Ark UI 로직과 Panda 스타일 엔진으로 전면 재작성됨 |
| Ant Design | https://ant.design | styled | own | emotion | styled | MIT | 자체 @ant-design/cssinjs 런타임 사용(emotion과 유사한 방식) |
| Park UI | https://park-ui.com | copy-paste | ark | panda | css-variables-only | MIT | CLI(@park-ui/cli)로 소스를 복사하는 shadcn 유사 배포 방식 |
| daisyUI | https://daisyui.com | styled | own | tailwind | tailwind-v4 / tailwind-v3 | MIT | JS 번들 없이 클래스명만 제공하는 순수 Tailwind 플러그인 |
| Flowbite | https://flowbite.com | styled | own | tailwind | tailwind-v4 / tailwind-v3 | MIT | 코어(flowbite, flowbite-react)는 MIT, Pro 템플릿만 별도 유료 |
| Tremor | https://tremor.so | copy-paste | radix | tailwind | tailwind-v4 / tailwind-v3 | Apache-2.0 | 대시보드/차트 특화, 복사형과 npm 설치형을 모두 지원하는 하이브리드 |
| HeroUI | https://heroui.com | styled | react-aria | tailwind | tailwind-v4 | MIT | 구 NextUI, React Aria 위에 구축된 설치형 킷 |
| Grommet | https://v2.grommet.io | styled | own | styled-components | styled | Apache-2.0 | HPE 주도 오픈소스이나 외부에서도 범용 채택 |
| Reka UI (Vue) | https://reka-ui.com | primitives | radix | unstyled | any | MIT | 구 Radix Vue, 현재는 독립 구현체 |
| shadcn-vue (Vue) | https://www.shadcn-vue.com | copy-paste | radix | tailwind | tailwind-v4 / tailwind-v3 | MIT | Reka UI(구 Radix Vue) 기반 shadcn/ui의 Vue 포트 |
| Vuetify (Vue) | https://vuetifyjs.com | styled | own | sass | css-variables-only | MIT | Material Design 구현체, 디자인 원본은 C의 Material Design |

> gap: base-ui 프리미티브 위에 만든 범용 라이브러리는 아직 shadcn/ui 외에 검증된 것이 없음 (Base UI RC 단계, 2026-09-02).
> gap: vanilla-extract 기반 범용 라이브러리는 검증된 것이 없음 (2026-09-02).

## C. 공개 디자인 시스템 가이드라인 문서

이 절의 모든 항목은 direct-browse다. 최종 검증: 2026-09-02

| name | url | scope | codeLibrary | goodFor | note |
| --- | --- | --- | --- | --- | --- |
| Material Design 3 (Google) | https://m3.material.io | principles / foundations / components / motion / a11y | @material/web | 원칙부터 색·타이포·모션 토큰 파운데이션, 컴포넌트까지 계층을 명확히 분리한 목차 구조 | 서드파티 구현 MUI는 B에 있음 |
| Human Interface Guidelines (Apple) | https://developer.apple.com/design/human-interface-guidelines | principles / foundations / components / a11y | — | 플랫폼별(iOS/macOS 등)로 원칙과 컴포넌트를 분기해 배치하는 정보구조 | 공식 코드 라이브러리를 제공하지 않는 순수 가이드라인 사이트다 |
| Fluent 2 (Microsoft) | https://fluent2.microsoft.design | foundations / components / motion | @fluentui/react-components | Design/Develop/Components를 플랫폼별로 나눠 배치한 구조 | React 구현체를 조직이 직접 제공하는 브랜드 시스템이다 |
| Carbon (IBM) | https://carbondesignsystem.com | principles / foundations / components / content / a11y | @carbon/react | Guidelines·Foundations·Components·Patterns·Accessibility를 대칭적으로 나눈 목차 구조 | 엔터프라이즈 제품군 전체에 적용되는 조직 소유 시스템이다 |
| Polaris (Shopify) | https://shopify.dev/docs/apps/design | foundations / components / content / a11y | @shopify/polaris | 접근성·적응형 레이아웃·콘텐츠 보이스를 앱 설계 원칙과 나란히 두는 구성 | 구 polaris.shopify.com 단독 사이트가 폐지되어 shopify.dev로 통합됐다 |
| Atlassian Design System | https://atlassian.design | foundations / components / content / a11y | @atlaskit/tokens | 토큰·컬러·타이포·아이코노그래피 파운데이션과 컴포넌트를 한 랜딩에서 연결하는 구조 | Atlaskit 패키지군 중 토큰 패키지를 대표 코드 라이브러리로 표기했다 |
| Lightning Design System (Salesforce) | https://www.lightningdesignsystem.com | principles / foundations / components / a11y | @salesforce-ux/design-system | 디자인 토큰과 컴포넌트를 플랫폼 UI 요구사항에 맞춰 엄격히 규격화한 구조 | SLDS는 Salesforce 자체 CSS 프레임워크를 코드 라이브러리로 제공한다 |
| Spectrum (Adobe) | https://spectrum.adobe.com | foundations / components / content / a11y | @adobe/react-spectrum | 파운데이션·컴포넌트·패턴·접근성을 대등한 축으로 병렬 배치한 상위 내비게이션 | React 구현체는 조직이 직접 제공하는 react-spectrum이다 |
| Primer (GitHub) | https://primer.style | foundations / components / a11y | @primer/react | Product UI·Brand UI·Octicons·Accessibility를 목적별로 분리한 개발자 플랫폼형 목차 | 개발자 플랫폼(Primer-type) 시스템의 대표 사례다 |
| GOV.UK Design System | https://design-system.service.gov.uk | foundations / components / a11y | govuk-frontend | Styles·Components·Patterns·Accessibility를 사용자 과업 중심으로 나눈 정부 서비스형 구조 | govuk-frontend는 영국 정부 서비스 전용 구현 프레임워크다 |
| USWDS (US Gov) | https://designsystem.digital.gov | principles / foundations / components / a11y | @uswds/uswds | 원칙-토큰-컴포넌트-패턴-템플릿 순으로 원칙에서 산출물까지 단계적으로 배치한 목차 | 미국 연방정부 웹사이트 전용 구현 프레임워크를 제공한다 |
| Digital Agency Design System (일본 디지털청) | https://design.digital.go.jp/dads | foundations / components / a11y | @digital-go-jp/design-tokens | 디자인 언어·UI 컴포넌트·가이드라인(접근성 포함)을 한 위계로 묶고 문서 일괄 다운로드까지 제공하는 공공 시스템 구조 | 검증된 공개 아시아권(일본 정부) 디자인 시스템 문서다 |
| Cloudscape (AWS) | https://cloudscape.design | foundations / components / a11y | @cloudscape-design/components | Foundation·Components·Patterns를 실제 AWS 콘솔 제품군 요구에 맞춰 배치한 구조 | AWS 콘솔 제품군 전용으로 개발된 오픈소스 디자인 시스템이다 |

## D. 실제 제품의 DESIGN.md 예시

실제 제품 사이트에서 추출한 `DESIGN.md` 예시 모음이다. 프로젝트의 `DESIGN.md`(이 스킬이 읽기
전용 입력으로 받는 design-intent 문서)가 "무엇을 어떤 문장으로 담아야 하는지"의 모범이 된다.
여기 링크는 어디서 볼지의 포인터이며, 파일 내용을 이 스킬로 복제·저장하지 않는다. 모두
direct-browse. 최종 검증: 2026-09-02

| name | url | goodFor | note |
| --- | --- | --- | --- |
| design-bites (educlopez) | https://github.com/educlopez/design-bites | 수백 개 실제 제품 사이트에서 추출한 DESIGN.md를 한 저장소에 모아 회사별 규칙 문장 스타일을 비교할 수 있다 | 개별 예시의 상위 애그리게이터, `design-mds/<도메인>/DESIGN.md` 구조 |
| Vercel | https://github.com/educlopez/design-bites/blob/main/design-mds/vercel.com/DESIGN.md | 타이포·색·간격 토큰과 보이스를 짧은 명령형 규칙 문장으로 압축한 실무형 DESIGN.md 구성 | 사용자 추천 레퍼런스 |
| Apple | https://github.com/educlopez/design-bites/blob/main/design-mds/apple.com/DESIGN.md | 절제된 타이포·여백 위주 브랜드 톤을 규칙으로 옮긴 사례 | 브랜드 사이트 톤의 DESIGN.md 예시 |
| Stripe (BFCM) | https://github.com/educlopez/design-bites/blob/main/design-mds/bfcm.stripe.com/DESIGN.md | 캠페인성 랜딩의 색·모션·강조 규칙을 문서화한 사례 | 마케팅 랜딩형 DESIGN.md 예시 |
| Google AI Studio | https://github.com/educlopez/design-bites/blob/main/design-mds/aistudio.google.com/DESIGN.md | 정보 밀도가 높은 앱형 제품의 토큰·컴포넌트 규칙을 정리한 사례 | 앱형 제품 DESIGN.md 예시 |
| Attio | https://github.com/educlopez/design-bites/blob/main/design-mds/attio.com/DESIGN.md | SaaS 제품의 밀도·상태·타이포 규칙을 간결히 정리한 사례 | SaaS 제품 DESIGN.md 예시 |
