# kstack 메뉴

kstack은 Claude Code·Codex용 pstack(poteto) 워크플로다. Codex에서는 `/kstack` 대신 `$kstack`을 쓴다.
대부분은 `/kstack <하고 싶은 일>` 하나면 된다(poteto-mode가 playbook을 고르고 필요한 스킬을 자동으로 부른다).

## 시작

| 명령 | 설명 |
| --- | --- |
| `/kstack setup` | 처음 한 번 실행해 역할별 모델과 reasoning 예산 설정 |
| `/kstack <작업>` | poteto-mode로 작업 수행(playbook 선택·필요 스킬 자동 호출) |
| `/kstack help <질문>` | poteto-help로 상황에 맞는 스킬·playbook·원칙 안내 |

아래 표의 `호출` 열에서 `자동`은 poteto-mode가 알아서 부르며 직접 지정도 가능한 스킬, `직접`은 사용자가 이름을 지정해야 실행되는 스킬이다.

## 설계·구현

| 스킬 | 핵심 | 사용 예 | 호출 |
| --- | --- | --- | --- |
| `architect` | 구현 전 타입·시그니처·모듈 구조를 먼저 설계 | `/kstack architect 알림 발송 모듈 구조 설계` | 자동 |
| `arena` | 여러 안을 병렬 생성해 기준안에 강점을 결합 | `/kstack arena 결제 모듈 설계안 3개 비교` | 자동 |
| `swarm` | 병렬 워커 여러 개를 돌려 결과를 하나로 취합 | `/kstack swarm 모든 API 엔드포인트 권한 점검` | 자동 |
| `interrogate` | 적대적 리뷰로 허점을 찾고 실행으로 입증 | `/kstack interrogate 토큰 갱신 로직 허점 점검` | 자동 |
| `tdd` | 실패하는 테스트·회귀 테스트부터 작성해 구현 | `/kstack tdd 쿠폰 중복 적용 버그 회귀 테스트` | 자동 |
| `statechart` | TLA+·Lean 4 검증 결과를 Mermaid로 시각화 | `/kstack statechart specs/lock.tla 모델 점검` | 직접 |
| `typescript-best-practices` | TypeScript(.ts·.tsx) 작성·수정 모범 사례 적용 | `/kstack typescript-best-practices src/api.ts 정리` | 직접 |

## 이해·리뷰

| 스킬 | 핵심 | 사용 예 | 호출 |
| --- | --- | --- | --- |
| `how` | 구조·실행 흐름과 코드 배치·레이어 위치를 설명 | `/kstack how 주문 상태 머신 실행 흐름` | 직접 |
| `why` | 설계 이유·트레이드오프·회귀 원인을 출처와 함께 설명 | `/kstack why 세션 만료를 15분으로 둔 이유` | 자동 |
| `teach` | how와 why를 엮어 코드나 변경을 쉽게 해설 | `/kstack teach 이번 동기화 엔진 개편 설명` | 직접 |
| `blast-radius` | diff 밖 파급 영향을 찾고 실행으로 안전성 입증 | `/kstack blast-radius 권한 스키마 변경 영향 범위` | 직접 |
| `no-comments` | 불필요한 주석을 찾아 정리하고 제약을 코드화 | `/kstack no-comments 이번 PR 변경 파일 주석 정리` | 자동 |

## 글

| 스킬 | 핵심 | 사용 예 | 호출 |
| --- | --- | --- | --- |
| `unslop` | 글에서 AI 특유의 상투적 표현을 걷어냄 | `/kstack unslop 릴리스 노트 초안 다듬기` | 자동 |
| `unslop-ko` | 한국어 글의 번역투·상투어·챗봇 잔재를 의미는 그대로 두고 걷어냄 | `/kstack unslop-ko 보도자료 초안 AI 티 빼기` | 자동 |
| `technical-writing` | 문서·RFC·PR 설명을 기술 문서 기준으로 작성·검토 | `/kstack technical-writing API 마이그레이션 가이드 검토` | 자동 |

## 검증·측정

| 스킬 | 핵심 | 사용 예 | 호출 |
| --- | --- | --- | --- |
| `benchmark-checklist` | 성능 측정의 병목·재현성·신뢰도를 보고 전 점검 | `/kstack benchmark-checklist 쿼리 최적화 벤치마크 검증` | 자동 |
| `create-verification-skill` | 사용자처럼 앱을 구동해 검증하는 프로젝트 스킬 생성 | `/kstack create-verification-skill 웹 앱 E2E 검증 스킬 생성` | 직접 |
| `maintain-verification-skill` | 검증 스킬과 기능 맵을 실제 실행으로 주기 점검 | `/kstack maintain-verification-skill 검증 스킬 최신화 점검` | 직접 |
| `create-formal-verification-skill` | 동시성·상태 머신 등 핵심 코드의 정형 검증 스킬 생성 | `/kstack create-formal-verification-skill 재시도 큐 불변식 검증` | 직접 |
| `maintain-formal-verification-skill` | 코드 변경 후 정형 검증 모델을 동기화하고 재실행 | `/kstack maintain-formal-verification-skill 리팩터링 후 모델 재검증` | 직접 |

## 큰 작업·진행 보고

| 스킬 | 핵심 | 사용 예 | 호출 |
| --- | --- | --- | --- |
| `figure-it-out` | 대규모 작업용 검증 가능한 playbook 설계·실행 | `/kstack figure-it-out 레거시 ORM을 Drizzle로 마이그레이션` | 자동 |
| `show-me-your-work` | 장기 작업의 의사 결정·근거·결과를 TSV로 기록 | `/kstack show-me-your-work 야간 배치 마이그레이션 결정 로그` | 자동 |
| `ketchup` | 마지막 메시지 이후 변경점과 결정 대기 항목 요약 | `/kstack ketchup 그동안 진행된 내용과 결정할 일 요약` | 자동 |
| `ketchup-video` | 진행 경과를 자막 슬라이드 영상과 결정 목록으로 요약 | `/kstack ketchup-video 오늘 작업 경과 영상 요약` | 직접 |

## 대화 보조

| 스킬 | 핵심 | 사용 예 | 호출 |
| --- | --- | --- | --- |
| `bro` | 직전 답변을 전문 용어 없이 쉬운 말로 다시 설명 | `/kstack bro` | 직접 |
| `in-your-own-words` | 사용자의 목표와 문제를 에이전트 말로 다시 정리 | `/kstack in-your-own-words 방금 요구 사항 다시 확인` | 직접 |
| `reframe` | 전문 용어와 인접 분야 개념으로 요구를 다시 표현 | `/kstack reframe 탭 간 상태 동기화 아이디어 정리` | 직접 |
| `sharpen` | 범위는 키우지 않고 과제 깊이를 높여 프롬프트 재작성 | `/kstack sharpen 검색 랭킹 개선 요청 다듬기` | 직접 |
| `recall` | 대화·상태·기록을 복원해 현재 작업 맥락을 브리핑 | `/kstack recall 결제 재시도 작업 진행 상황` | 직접 |

## 자기 개선

| 스킬 | 핵심 | 사용 예 | 호출 |
| --- | --- | --- | --- |
| `correct` | 반복 실수를 구조·타입·린트·테스트로 원천 차단 | `/kstack correct 타임존 누락 실수 재발 방지` | 직접 |
| `reflect` | 대화에서 배운 점을 뽑아 기존 스킬 수정안으로 반영 | `/kstack reflect 이번 세션 교훈 스킬에 반영` | 직접 |
| `automate-me` | 내 작업 방식과 취향을 개인 -mode 스킬로 제작·갱신 | `/kstack automate-me 내 리뷰 스타일로 -mode 스킬 생성` | 직접 |

## 설정·도움

| 스킬 | 핵심 | 사용 예 | 호출 |
| --- | --- | --- | --- |
| `setup-pstack` | 역할별 사용 모델과 reasoning 예산을 탐지·설정 | `/kstack setup` | 자동 |
| `poteto-mode` | 간결·검증 중심 기본 작업 모드(playbook 자동 선택) | `/kstack 결제 웹훅 중복 처리 버그 수정` | 자동 |
| `poteto-help` | 설정과 상황에 맞는 스킬·playbook·원칙 선택 안내 | `/kstack help 대규모 리팩터링에 맞는 스킬 추천` | 직접 |

## 원칙 (24)

poteto-mode가 읽고 인용하는 한 줄 규칙들이라 보통 직접 부르지 않으며, 직접 볼 때는 `/kstack principle <title>`을 쓴다.

| 원칙 | 핵심 |
| --- | --- |
| `principle-attack-the-premise` | 같은 전제로 2번 실패하면 전제부터 직접 검증 |
| `principle-boundary-discipline` | 검증은 시스템 경계에 두고 내부는 순수하게 유지 |
| `principle-build-the-lever` | 수작업 대신 재실행 가능한 도구·스크립트 제작 |
| `principle-encode-lessons-in-structure` | 반복 교훈은 문서 대신 린트·검사·스크립트로 강제 |
| `principle-exhaust-the-design-space` | 선례 없는 설계는 대안 2~3개를 나란히 비교 |
| `principle-experience-first` | 구현 편의보다 사용자 경험과 완성도를 우선 |
| `principle-explain-the-number` | 수치를 믿기 전에 병목과 실제 측정 대상을 규명 |
| `principle-fix-root-causes` | 증상을 가리지 말고 처음 어긋난 근본 원인을 수정 |
| `principle-foundational-thinking` | 로직 전에 핵심 타입과 자료 구조부터 바로잡음 |
| `principle-guard-the-context-window` | 대량 작업은 서브에이전트에 맡기고 요약만 유지 |
| `principle-laziness-protocol` | 과잉 추상화를 피하고 삭제와 최소 변경을 선택 |
| `principle-make-operations-idempotent` | 충돌·재시도에도 항상 같은 최종 상태로 수렴 |
| `principle-migrate-callers-then-delete-legacy-apis` | 호출부를 옮기고 호환층 없이 기존 API 삭제 |
| `principle-minimize-reader-load` | 불필요한 래퍼와 숨은 상태를 줄여 읽기 부담 축소 |
| `principle-model-the-domain` | 복잡한 상태·분기는 도메인 모델로 명시화 |
| `principle-never-block-on-the-human` | 되돌릴 수 있는 작업은 묻지 말고 바로 진행 |
| `principle-outcome-oriented-execution` | 임시 호환 코드보다 목표 구조 수렴에 집중 |
| `principle-prove-it-works` | 완료 전 실제 실행·값·diff로 동작을 직접 입증 |
| `principle-redesign-from-first-principles` | 새 요구를 덧붙이지 말고 근본 원리부터 재설계 |
| `principle-separate-before-serializing-shared-state` | 동시 쓰기는 공유를 먼저 없애고 불가피할 때만 직렬화 |
| `principle-sequence-verifiable-units` | 검증 가능한 작은 단위로 나눠 확인하며 순차 진행 |
| `principle-subtract-before-you-add` | 죽은 코드와 중복을 먼저 지운 뒤 새 코드 추가 |
| `principle-test-behavior-not-implementation` | 내부 구현이 아닌 사용자가 보는 동작을 테스트 |
| `principle-type-system-discipline` | 잘못된 상태를 타입으로 막고 경계에서 파싱 |

어떤 스킬이 맞는지 모르겠으면 `/kstack help <상황>`.
