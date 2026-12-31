<!--
  decision.README.template.md — human-readable rendering of one design-wiki decision.
  Rendered by `design-manager wiki-decide`. Substitution slots (each a
  double-brace token in the body below): question, options, chosen, reason,
  actor, decidedAt, supersedes, narrows.
  This README is a derived view; decision.json is the machine-readable source of truth.
-->
# 결정: {{question}}

- 선택(chosen): {{chosen}}
- 이유(reason): {{reason}}
- 결정자(actor): {{actor}}
- 결정 시각(decidedAt): {{decidedAt}}
- 대체(supersedes): {{supersedes}}
- 좁히기 전 제안(narrows): {{narrows}}

## 제시한 옵션 (options)

{{options}}

---

이 문서는 사람이 읽기 위한 파생 뷰다. 기계가 읽는 정본은 같은 디렉토리의 `decision.json`이다.
확정된 결정은 수정하지 않는다 — 정정은 새 결정으로 남기고 `supersedes`로 잇는다.
