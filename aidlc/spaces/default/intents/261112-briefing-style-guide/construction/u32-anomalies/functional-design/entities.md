# 엔티티 — U32 u32-anomalies

> 입력: `functional-design-questions.md`(Q1~Q4 모두 A), `inception/contract-design/contract-summary.md`(C48 특이점 조회, C60 결정 필요 행, C63 단위 문), `inception/domain-design/components.md`(AnomalyDetector), 지금 코드(U4 `StageRun`·`WaitInterval`·`DecisionEvent`, U5 `IntentCostCents`, U9 `TraceListRow`, record-reader `SpaceRecord`).

```yaml
entities:
  - name: AnomalyInput
    description: 판정 함수가 받는 한 범위(조직 전체)의 재료. 서버 문에서 모아 만든 순수 값이다. 시계·파일·네트워크가 없다
    attributes:
      - { name: asOf, type: instant, required: true, constraints: "기준 시각(BR323.1). 실제 모드 = 스냅샷 readAt, 샘플 모드 = demo-guide.json anomalyAsOf" }
      - { name: intents, type: list<IntentFacts>, required: true }
      - { name: spaces, type: list<SpaceFacts>, required: true }
      - { name: readState, type: enum, allowed: [complete, partial, unreadable], required: true, constraints: "스냅샷 출처 읽기 결과에서" }
  - name: IntentFacts
    description: 진행 중 인텐트 하나의 재료(BR322.1 — 완료·보관 인텐트는 들어오지 않음)
    attributes:
      - { name: intentKey, type: string, required: true, unique: true }
      - { name: spaceKey, type: string, required: true, references: SpaceFacts.spaceKey }
      - { name: label, type: string, required: true }
      - { name: runs, type: list<RunFacts>, required: true }
      - { name: changeRequests, type: list<StageCount>, required: true, constraints: "단계(단위)별 R 수" }
      - { name: unnamedApprovals, type: integer, required: true, min: 0, constraints: "사람 승인(A) 중 personBasis = unresolved 수. 자율 승인 제외" }
      - { name: openFindings, type: list<FindingFacts>, required: true }
      - { name: costCents, type: integer, required: false, constraints: "없음(null) = 비용 정보 없음(문의 cents null). 0과 다르다" }
      - { name: costHasUnpriced, type: boolean, required: true, default: false, constraints: "문의 hasUnpriced. true면 비용 판정 제외(BR321.4)" }
      - { name: brokenTraceLinks, type: integer, required: false, constraints: "없음 = 추적 기록 없음(traceState none·not-yet). brokenCount 0과 다르다" }
  - name: RunFacts
    description: 단계(또는 단위) 실행 하나
    attributes:
      - { name: stage, type: string, required: true }
      - { name: unit, type: string, required: false }
      - { name: startedAt, type: instant, required: false, constraints: "없으면 체류 판정에서 뺀다" }
      - { name: completedAt, type: instant, required: false, constraints: "없음 = 열린 실행" }
      - { name: awaitingApproval, type: boolean, required: true, constraints: "열린 승인 대기(체크리스트 ? 또는 outcome awaiting-approval)" }
      - { name: awaitingSince, type: instant, required: false, constraints: "승인 대기가 시작된 시각" }
      - { name: closedWaits, type: list<Interval>, required: true, constraints: "결정으로 닫힌 사람 대기" }
  - name: FindingFacts
    attributes:
      - { name: stage, type: string, required: true }
      - { name: unit, type: string, required: false }
      - { name: findingId, type: string, required: true, constraints: "식별은 (intentKey, stage, unit, findingId) — BR321.7" }
      - { name: severity, type: string, required: false, constraints: "Critical·Major·Minor 또는 없음. 가장 늦은 처분의 값" }
  - name: SpaceFacts
    attributes:
      - { name: spaceKey, type: string, required: true, unique: true }
      - { name: label, type: string, required: true }
      - { name: decisionRows, type: list<DecisionRow>, required: true, constraints: "C60. 읽지 못했으면 빈 목록 + readState partial" }
  - name: DecisionRow
    description: deferred-backlog 표에서 항목 칸이 "결정 필요"로 시작하는 행(C60)
    attributes:
      - { name: rowKey, type: string, required: true, unique: true, constraints: "sourceId:경로#정리한 제목(같은 제목이면 ~2, ~3) — BR329.1. 줄 번호는 넣지 않는다" }
      - { name: title, type: string, required: true, max: 120, constraints: "강조 표시를 지우고 '결정 필요 —' 뒤 글자" }
      - { name: location, type: string, required: true, constraints: "출처 안 상대 경로#줄" }
  - name: Anomaly
    description: 판정 결과 한 줄(C48 Anomaly)
    attributes:
      - { name: anomalyId, type: string, required: true, unique: true, constraints: "BR323.2" }
      - { name: kind, type: enum, required: true, allowed: [stage-dwell, human-wait, repeated-change-request, cost-spike, trace-break, unnamed-approval, open-finding, decision-pending] }
      - { name: severity, type: enum, required: true, allowed: [high, medium, low] }
      - { name: target, type: AnomalyTarget, required: true }
      - { name: evidence, type: list<Evidence>, required: true, min: 1 }
      - { name: detailPath, type: string, required: true }
      - { name: origin, type: Origin, required: false, constraints: "decision-pending만" }
      - { name: stale, type: boolean, required: true, default: false }
  - name: AnomalyTarget
    attributes:
      - { name: kind, type: enum, allowed: [space, intent, stage, person], required: true }
      - { name: key, type: string, required: true, constraints: "인텐트 = intentKey, 단계 = intentKey#stage(@unit), 스페이스 = spaceKey — BR329.1" }
      - { name: label, type: string, required: true }
      - { name: intentKey, type: string, required: false, constraints: "stage 대상일 때" }
  - name: Evidence
    attributes:
      - { name: name, type: string, required: true, constraints: "메시지 키 조각" }
      - { name: value, type: number, required: true }
      - { name: unit, type: enum, allowed: [hours, days, cents, count, pct, ratio, multiplier], required: true }
      - { name: threshold, type: number, required: false }
  - name: AnomalyList
    description: 한 범위의 응답(C48 data)
    attributes:
      - { name: scope, type: ScopeRef, required: true }
      - { name: items, type: list<Anomaly>, required: true }
      - { name: total, type: integer, required: true, min: 0 }
      - { name: counts, type: object, required: false, constraints: "{ high, medium, low } — C48에 더하는 선택 필드(BR326.1)" }
      - { name: readState, type: enum, allowed: [complete, partial, unreadable], required: true, constraints: "범위별 결정표 BR322.3" }
relationships:
  - { from: AnomalyInput, to: IntentFacts, cardinality: "1..*", direction: owns }
  - { from: AnomalyInput, to: SpaceFacts, cardinality: "1..*", direction: owns }
  - { from: IntentFacts, to: SpaceFacts, cardinality: "*..1", direction: belongs-to }
  - { from: IntentFacts, to: RunFacts, cardinality: "1..*", direction: owns }
  - { from: SpaceFacts, to: DecisionRow, cardinality: "1..*", direction: owns }
  - { from: AnomalyList, to: Anomaly, cardinality: "1..*", direction: owns }
```

## 요약

- 판정의 입력은 `AnomalyInput` 하나이고, 출력은 조직 전체 `Anomaly` 목록 하나다. 스페이스·인텐트 범위는 그 목록에서 거른 것이다(BR322.2). 그래서 범위끼리 합이 늘 맞는다.
- `costCents`·`brokenTraceLinks`의 "없음"은 0과 다르다. 비용 정보가 없거나 추적 기록이 없는 인텐트는 그 종류의 판정에서 빠진다.
- 사람 이름은 엔티티에 없다. 판정 결과에도 사람 대상 종류가 없다(질문 파일 가정).
