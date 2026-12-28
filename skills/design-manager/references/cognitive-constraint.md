# cognitive-constraint — 한 화면 인지 제약 규칙

원칙: 사용자가 보는 한 화면 안에는 반드시 필요한 요소만 두어, 무엇을 해야 할지 직관적으로 고를 수
있게 한다. 이 원칙은 두 축이다 — **무엇을 뺄 것인가**(밀도)와 **남긴 것을 어떻게 즉시 이해시킬
것인가**(인지). 요소를 줄이는 것만으로는 부족하고, 남긴 요소가 스스로 "이것이 다음 행동"임을
말해야 한다(ISO 9241-110의 task suitability + self-descriptiveness).

만드는 화면과 와이어프레임 옵션은 아래 규칙을 통과해야 한다. 희생한 규칙은 상황 기록의 까닭이나 옵션의
트레이드오프에 적는다. 새 스키마 필드는 만들지 않는다.

## 규칙

| # | 규칙 | 검사 | 근거 |
| --- | --- | --- | --- |
| 1 | 화면당 primary 행동은 하나 | 강조(filled) CTA·FAB가 1개인가. 나머지는 secondary(아웃라인)·tertiary(텍스트) | Material 3: filled 버튼은 "페이지당 하나", FAB 복수 금지 |
| 2 | 드물게 쓰는 요소는 1차 화면에서 뺀다 — 삭제가 아니라 이동 | 뺀 요소가 점진적 공개·디폴트·다음 단계 중 어디로 갔는지 답할 수 있는가 | Tesler(복잡성은 이동만 가능), NN/g progressive disclosure |
| 3 | 남긴 요소는 기억 없이 인식 가능 | 아이콘에 라벨이 있는가, 클릭 가능 요소에 시그니파이어가 있는가 | NN/g #6 recognition over recall, Norman(시그니파이어) |
| 4 | 정보 단서를 지우지 않는다 | 숨긴 내비·아이콘 단독·목적지 불명 링크가 없는가 | NN/g 햄버거 메뉴 연구, mystery meat navigation |
| 5 | 전문가·고밀도 화면은 예외 | 밀도가 과업 자체인 화면(대시보드·모니터링)인가. 숨길 대상을 사용 데이터·과업 분석으로 정했는가 | NN/g progressive disclosure의 경고 |
| 6 | 검증은 지표로 | 5초 테스트(무엇을 할지 바로 아는가)·첫 클릭·첫 행동까지 시간·과업 성공률 | NN/g usability metrics |

## 적용 시점

- 한 안을 고를 때: 규칙 1~5로 자체 검사하고, 어긴 안은 만들지 않고 고친다.
- 여러 안을 낼 때: 각 옵션을 같은 규칙으로 검사해 어긴 옵션은 제시하지 않고, 옵션별로 어느 규칙을 만족·희생했는지 트레이드오프에 적는다(예: 밀도를 택해 규칙 2를 일부 희생).
- 만든 뒤: 규칙 6의 지표로 확인한다.

## 근거의 강도 — 인용 시 단서

- 견고: 인지부하 이론(불필요 요소 = 외재적 부하), Hick의 법칙(선택지가 늘면 결정 시간 증가),
  NN/g #8·#6, ISO 9241-110, Material·GOV.UK의 수치화 규칙("버튼 하나", "질문 하나").
- 단서 필요: Miller 7±2 — "메뉴는 7개"는 오독이다(회상·절대판단 실험이지 화면 인식 과제가 아님).
  선택의 역설·잼 실험 — 재현성 논쟁, 조절변수 의존. 결정 피로 — 자아고갈 모델의 재현성 논쟁.
  이 셋은 시사점으로만 쓴다.

## 반례 — 원칙을 어기는 미니멀리즘

- 햄버거 메뉴·숨긴 내비: 발견가능성·과업 시간 악화. "안다"(인지도)와 "찾아 쓴다"(발견가능성)는 다르다.
- 과분할: 체크아웃 이탈의 원인은 단계 수가 아니라 총 필드 수다(Baymard). 단계만 쪼개면 해결되지 않는다.
- 플랫 디자인: 장식 제거가 "클릭 가능" 시그니파이어까지 지우면 오판을 낳는다.
- 전문가 도구의 무조건 축소: 파워 유저의 스캔 속도를 떨어뜨린다.

핵심: 이 원칙은 "불필요한 것만 빼라"이지 "필요한 복잡성·단서까지 숨겨라"가 아니다.

## 출처

- NN/g 10 Usability Heuristics(#6·#8): https://www.nngroup.com/articles/ten-usability-heuristics/
- NN/g Minimize Cognitive Load: https://www.nngroup.com/articles/minimize-cognitive-load/
- NN/g Progressive Disclosure: https://www.nngroup.com/articles/progressive-disclosure/
- NN/g Hamburger Menus Hurt UX Metrics: https://www.nngroup.com/articles/hamburger-menus/
- NN/g Usability Metrics: https://www.nngroup.com/articles/usability-metrics/
- NN/g Chunking(Miller 7 오독 지적): https://www.nngroup.com/articles/chunking/
- Material 3 Buttons / FAB: https://m3.material.io/components/buttons/guidelines · https://m3.material.io/components/floating-action-button/guidelines
- GOV.UK Question pages(one thing per page): https://design-system.service.gov.uk/patterns/question-pages/
- Laws of UX — Hick / Tesler: https://lawsofux.com/hicks-law/ · https://lawsofux.com/articles/2024/teslers-law/
- Baymard Checkout UX: https://baymard.com/learn/checkout-flow-ux-optimization
- Hick(1952) 원문: https://journals.sagepub.com/doi/10.1080/17470215208416600
- Iyengar & Lepper(2000): https://pubmed.ncbi.nlm.nih.gov/11138768/
