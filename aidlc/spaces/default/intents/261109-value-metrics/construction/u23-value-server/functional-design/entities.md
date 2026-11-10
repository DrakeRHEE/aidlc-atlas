# 엔티티 모델 — u23-value-server

> 입력: `inception/domain-design/components.md`(BaselineStore의 Baseline 엔티티 — 이 단위가 소유), `inception/contract-design/contract-summary.md`(C41 — 기준선 API 모양), `inception/requirements-analysis/requirements.md`(FR2·FR12, NFR5), `inception/user-stories/stories.md`(AC2.1.x·AC2.3.x), `inception/units-generation/unit-of-work.md`(U23), `inception/units-generation/unit-of-work-story-map.md`, `inception/refined-mockups/mockups.md` 2절.

```yaml
entities:
  - name: Baseline
    description: 조직 기준선 — 절감 추정의 유일한 사용자 입력이자 이 인텐트에서 유일하게 영속되는 데이터. 데이터 모드(실제/샘플)마다 한 건.
    attributes:
      - { name: mode, type: enum, allowed: [real, demo], required: true, unique: true, constraints: "구역 파일이 모드마다 하나라 식별자 역할" }
      - { name: hourlyRate, type: decimal, required: true, min: "0 초과", constraints: "엔지니어 시간당 환산 단가. 통화의 주 단위(달러·원) 값" }
      - { name: currency, type: enum, allowed: [USD, KRW], required: true, constraints: "목록에서만 — 자유 입력 금지(AC2.1.3)" }
      - { name: hoursPerTopFr, type: decimal, required: true, min: "0 초과", constraints: "상위 FR 하나당 전통 개발 소요 시간(추정)" }
      - { name: updatedAt, type: timestamp, required: true, constraints: "ISO. 파생 지표 캐시 키의 한 성분(ADR-001)" }
    constraints:
      - "mode마다 정확히 한 건 — 구역 파일 baseline(실제)·baseline-demo(샘플)로 물리 분리"
      - "세 입력 값이 모두 있어야 저장된다(부분 저장 없음) — 절감 수식이 셋 다 필요(FR2.1)"
      - "저장 위치는 앱 데이터 폴더뿐 — 기록 출처 폴더에는 쓰지 않는다(NFR5)"
      - "샘플 모드의 값은 지어낸 값이다(NFR4·FR12.2)"
    relationships:
      - "Baseline 1 — 0..1 모드: 각 데이터 모드가 자기 기준선 한 건을 갖거나 아직 없다(미입력 상태)"

value_objects:
  - name: LeverageFacts
    description: 지렛대 지표의 입력·출력 묶음 (계산 결과 — 영속되지 않음)
    attributes:
      - { name: humanHours, type: decimal }
      - { name: totalHours, type: decimal }
      - { name: multiplier, type: decimal, constraints: "totalHours / humanHours" }
      - { name: available, type: boolean, constraints: "humanHours가 0 또는 분모 불성립이면 false" }
  - name: ScaleFacts
    description: 결과물 규모 묶음 (전부 기존 서버 값의 재조합)
    attributes:
      - { name: completedIntents, type: integer }
      - { name: completedUnits, type: integer }
      - { name: topFr, type: object, constraints: "{met, total}" }
      - { name: subFr, type: object, constraints: "{met, total}" }
      - { name: nfrMet, type: integer }
      - { name: testMetrics, type: object, constraints: "선택 — U29 채택 시에만 {tests, coveragePct} 함께" }
  - name: SavingsEstimate
    description: 절감 추정 결과 (상태 + 금액 + 근거 항목)
    attributes:
      - { name: state, type: enum, allowed: [unset, estimated, currency-mismatch, non-positive] }
      - { name: amountCents, type: integer, constraints: "state=estimated일 때만" }
      - { name: currency, type: enum, allowed: [USD, KRW] }
      - { name: basis, type: array, constraints: "{labelKey, raw, unit} 항목들 — 계산 근거 펼침용" }
  - name: LeadFragment
    description: 리드 문장의 한 조각 (성립 여부 + 원 값)
    attributes:
      - { name: key, type: enum, allowed: [people, completed, involvement, cost, decisions] }
      - { name: available, type: boolean }
      - { name: raw, type: decimal }
      - { name: note, type: enum, allowed: [full-trace, partial-trace, cost-caveat], constraints: "선택" }
  - name: AssuranceItem
    description: 거버넌스 보증 4값의 한 항목
    attributes:
      - { name: key, type: enum, allowed: [decision-trace, named-approver, finding-disposition, chain-link] }
      - { name: available, type: boolean, constraints: "분모 0이면 false(AC4.1.3)" }
      - { name: pct, type: decimal, constraints: "0~100 백분율 값 — Delta.pct와 같은 단위(BR215.6)" }
      - { name: numerator, type: integer }
      - { name: denominator, type: integer }
```

## 요약

영속 엔티티는 **Baseline 하나**뿐이다 — 데이터 모드마다 한 건, 세 값이 모두 있어야 저장되며 앱 데이터 폴더의 구역 파일에만 쓴다. 나머지 다섯 값 객체(LeverageFacts·ScaleFacts·SavingsEstimate·LeadFragment·AssuranceItem)는 매 요청 때 스냅샷과 기준선에서 계산되는 결과 모양이고, 그 모양의 원천은 계약 C40(`contract-summary.md`)이다.

## Assumptions & Open Questions

- 없음. (수식의 확정 근거는 이 단위의 `functional-design-questions.md`, 규칙은 `rules.md`.)
