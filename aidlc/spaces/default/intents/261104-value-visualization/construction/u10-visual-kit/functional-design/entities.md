# 엔티티 — U10 공통 시각 부품

> 입력: `inception/units-generation/unit-of-work.md`(U10), `inception/domain-design/components.md`(VisualKit의 SemanticColor, TimeRules), `inception/contract-design/contract-summary.md`(C24 시간 규칙, C25 VisualKit, C26 숫자 자리), `inception/refined-mockups/design-system-mapping.md`(2절 색 범위·토큰·대비), 이 단계의 `functional-design-questions.md`(Q1 A: 토큰 값을 옮겨 적고 설치본과 일치 시험). U10은 저장하는 데이터가 없다 — 아래는 모두 메모리 안 값이고, 화면 부품과 순수 함수가 주고받는 모양이다.

```yaml
entities:
  - name: SemanticColor
    description: 뜻 하나(페이즈·상태·판정·종류·한 줄 값·중립)와 그 색·기호·글자
    attributes:
      - { name: meaning, type: enum, required: true, unique: true, allowed: "C25 SemanticMeaning 값 전부(phase.* 5, trace.* 9, verdict.* 5, kind.* 6, series.value, neutral)" }
      - { name: range, type: enum, required: true, allowed: [phase, status, kind, series, model-agent, neutral] }
      - { name: graphicVar, type: text, required: true, constraints: "우리 CSS 변수 이름 --atlas-g-<meaning>" }
      - { name: textVar, type: text, required: true, constraints: "--atlas-t-<meaning>. 종류 배지는 배지 글자색" }
      - { name: glyph, type: text, required: false, constraints: "한 글자 기호(●, ◐, ✕, ⏸, ∅, ⊘, ⋯, ?, ⚠, ✓, ■, •, ◆, ⬡, ○). 없어도 되는 뜻은 series.value와 neutral뿐(functional-spec.md 1.6)" }
      - { name: labelKey, type: text, required: true, constraints: "문구 카탈로그 키, ko·en 모두 있음" }
    constraints:
      - 한 meaning에 한 줄. range 하나는 한 가지 뜻에만 쓴다(design-system-mapping.md 2절)
    relationships:
      - { to: ThemeColorValue, cardinality: "1 → 2(graphic) + 2(text)", direction: SemanticColor → ThemeColorValue }

  - name: ThemeColorValue
    description: 한 CSS 변수의 라이트·다크 값과 그 값을 옮겨 온 Cloudscape 토큰
    attributes:
      - { name: cssVar, type: text, required: true, unique: true }
      - { name: sourceToken, type: text, required: true, constraints: "Cloudscape 토큰 이름(예 colorChartsPaletteCategorical2). 배지 글자 고정값은 'fixed'" }
      - { name: light, type: color, required: true, constraints: "#rrggbb" }
      - { name: dark, type: color, required: true, constraints: "#rrggbb" }
    constraints:
      - sourceToken이 'fixed'가 아니면 light·dark는 설치본 Cloudscape의 그 토큰 값과 같다(일치 시험)
      - 글자 변수는 바탕(라이트 #ffffff, 다크 #161d26)과 4.5:1 이상, 그래픽 변수는 3:1 이상(대비 시험)

  - name: ModelAgentColor
    description: 모델·에이전트 이름에 순서대로 주는 색
    attributes:
      - { name: index, type: integer, required: true, min: 0 }
      - { name: cssVar, type: text, required: true }
    constraints:
      - "index 0~3 → 범주색 7~10, 4~8 → 범주색 16~20, 9 이상 → neutral(\"기타\")"

  - name: WeekWindow
    description: 서버 시간대 월요일 0시 시작 주 하나(C24 weekStartsOf의 한 항목)
    attributes:
      - { name: weekStart, type: date, required: true, constraints: "YYYY-MM-DD, 서버 시간대의 월요일. 결과 목록은 오래된 주부터 오름차순" }
      - { name: startMs, type: integer, required: true }
      - { name: partial, type: boolean, required: true, constraints: "마지막 주이고 endInstant(끝 미포함) < 다음 월요일 0시일 때만 true(BR81.2)" }

  - name: WallClockCell
    description: 한 시각이 들어가는 요일·시 칸(C24 wallClockCell 결과)
    attributes:
      - { name: weekday, type: integer, required: true, min: 0, max: 6, constraints: "0 = 월요일" }
      - { name: hour, type: integer, required: true, min: 0, max: 23 }

  - name: Interval
    description: 시간 구간(기존 time-rules 튜플 그대로, 이번에 index.ts에서 내보냄)
    attributes:
      - { name: start, type: integer, required: true, constraints: "UTC ms, 튜플 첫 값" }
      - { name: end, type: integer, required: true, constraints: "UTC ms, end > start" }

  - name: NumberSlotId
    description: U3 숫자 자리 표(SLOT_OWNERS)에 더하는 자리 id
    attributes:
      - { name: id, type: enum, required: true, unique: true, allowed: [dashboard.hero, intent.detail.trace, intent.detail.traceSummary] }
      - { name: owner, type: text, required: true, allowed: [u8-reports-analytics, u9-traceability] }
```

## 요약

- **SemanticColor / ThemeColorValue / ModelAgentColor**: 공통 의미 색. 값은 설치본 Cloudscape 토큰에서 옮겨 적은 라이트·다크 쌍이고(Q1 A), 우리 CSS 변수 `--atlas-…`로 낸다. 화면은 변수 이름만 쓴다.
- **WeekWindow / WallClockCell / Interval**: 시간 규칙 추가 함수(C24)가 주고받는 모양. 히어로·보고(U12·U13)와 간트(U11)가 쓴다.
- **NumberSlotId**: U9·U12가 채울 새 자리 셋(C26).
