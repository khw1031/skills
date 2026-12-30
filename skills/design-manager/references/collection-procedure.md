# collection-procedure

레퍼런스를 **공개 접근**만으로 수집하는 절차. Aside 브라우저로 사람처럼 접근하되, 결과는
`references.jsonl`에 **링크 + 해석**으로만 남기는 것이 기본이다.

## TOC

- [원칙](#원칙)
- [Aside REPL 절차](#aside-repl-절차)
- [무엇을 해석으로 남기나](#무엇을-해석으로-남기나)
- [저장 정책](#저장-정책)
- [ref-add](#ref-add)

## 원칙

- 공개 접근 자료만. 로그인 우회·타인 세션 재사용·접근통제 회피 금지.
- 화면을 만들기 전에 견줄 화면을 여는 것은 늘 하지만 수집이 아니다. 고른 근거로 남길 것만 이 절차로 기록한다.
- 비밀값·세션 쿠키를 스킬 파일이나 wiki에 남기지 않는다.
- 수집물을 자동 저장하지 않는다. 스크린샷은 **세션 내 육안 검토용**이며, 파일로 저장하는 것은
  `--asset` + 명시적 라이선스가 있을 때만.
- 수집의 출력은 `references.jsonl`의 링크 + 해석뿐이다. 해석("무엇을 가져오고 버리는가")은 안을
  고르는 근거이지 사용자의 결정이 아니다. 수집을 마치면 가장 나은 안 하나를 골라 만든다
  ([proposal-procedure.md](proposal-procedure.md)).

## Aside REPL 절차

검증된 전역만 사용한다: `openTab`, `snapshot(page)`, `page.screenshot`. 이 목록에 없는
페이지 메서드(예: 콘텐츠 직접 주입 API)는 이 REPL에 존재하지 않으니 쓰지 않는다. 스크린샷
경로는 리맵될 수 있으므로 반환 경로를 신뢰한다.

시작 출발점은 [reference-sources.md](reference-sources.md)의 큐레이션 목록이며, 자유 검색과 병행한다.

1. `openTab`으로 갤러리/브랜드/스토어 검색 URL을 연다.
2. `snapshot(page)`로 카드의 이미지·제목·링크를 DOM에서 추출한다(여러 검색·사이트를 한 세션에서
   반복). 결정적이고 빠르다.
3. 필요하면 `page.screenshot`으로 컨택트시트를 찍어 **에이전트가 육안으로** on-topic만 고른다.
4. 채택분만 `ref-add`로 기록한다.

## 무엇을 해석으로 남기나

각 레퍼런스의 `interpretation`에는 "이 레퍼런스에서 **무엇을 가져오고 무엇을 버리는가**"를
쓴다(밀도·타이포·색·모션·레이아웃 관례 등). 베끼지 않고 풀어 쓴다.

## 저장 정책

- 기본 `license: "metadata-only"`, `asset: null`.
- ToS가 스크래핑·캐시·재호스팅을 막는 출처는 저장 금지 — 링크·해석만.
- `--asset`은 라이선스가 `metadata-only`도 `unknown`도 아닐 때만 자산을 `references/assets/`에
  저장한다. 그 외에는 exit 2로 거부한다.

## ref-add

```bash
<skill-dir>/scripts/design-manager.mjs ref-add --target /abs/project \
  --url https://example.com/admin --title "고밀도 운영 화면" \
  --interpretation "밀도만 가져오고 색은 버림" --license metadata-only --write
```

`--write` 없이는 추가될 줄만 stdout에 출력한다. `--asset PATH`는 라이선스 조건을 만족할 때만.
