# 엔터티 — U5 비용

> 입력: `inception/domain-design/components.md`(CostLedger, WebUI), `inception/contract-design/contract-summary.md`(C6, C9, C11, C13, C14), `inception/requirements-analysis/requirements.md`(FR8.1~FR8.5, NFR8), `inception/user-stories/stories.md`(US3.3, US3.4, US2.1·US2.4·US2.5의 비용 칸), U2 `functional-design/entities.md`(AuditEntry), U3 `functional-design/entities.md`(IntentSummary, statusGroup), 이 단계의 `functional-design-questions.md`(Q1 C, Q2 A, Q3 A, Q4 A).
>
> 아래 YAML이 기준이다. 저장하는 엔터티는 없다. 모두 스냅샷(C9)의 STAGE_COMPLETED 항목과 U3 계층(C11)에서 요청 때 만든다. 금액은 모두 **센트 정수**로 다루고, 응답에서만 `"4.76"` 같은 소수 둘째 자리 글자로 바꾼다(C6, FR8.5).

```yaml
entities:
  - name: StageCost
    owner: CostLedger
    description: 한 클론(사람·컴퓨터)이 한 인텐트의 한 단계에 쓴 비용(그 컴퓨터의 단계 누적값). 그 클론의 그 단계 마지막 STAGE_COMPLETED 하나에서 만든다 (BR36.2)
    attributes:
      - { name: intentKey, type: string, required: true }
      - { name: cloneId, type: string, required: true, description: "감사 기록 파일 이름(C14)" }
      - { name: stage, type: string, required: true }
      - { name: completedAt, type: datetime, required: true, description: "그 STAGE_COMPLETED의 Timestamp(UTC). 기간 나누기 기준 (BR38.1, Q2 A)" }
      - { name: costCents, type: integer, required: false, min: 0, description: "Cost USD × 100. 'null'(가격 모름)이면 null" }
      - { name: priceKnown, type: enum, required: true, allowed: [known, partial, unknown], description: "known = 금액만, partial = 금액 + 가격 모르는 모델, unknown = Cost USD null (BR36.4, Q4 A)" }
      - { name: byModel, type: "ModelShare[]", required: true, description: "By Model 분해. 없으면 빈 목록" }
      - { name: byAgent, type: "AgentShare[]", required: true, description: "By Agent 분해. 없으면 빈 목록" }
      - { name: tokens, type: "{ in, out, cacheRead, cacheWrite }", required: false, description: "Tokens In·Out, Cache Read·Write. 화면 보조 정보" }
      - { name: recordId, type: string, required: true, description: "C9 recordId (같은 단계 완료가 여러 번이면 마지막 것)" }
    constraints:
      - "(intentKey, cloneId, stage)마다 하나. 기록 도구의 단계 버킷은 단계 이름 단위라 Unit 필드는 열쇠가 아니다"

  - name: ModelShare
    owner: CostLedger
    description: 비용의 모델별 몫
    attributes:
      - { name: model, type: string, required: true, description: "기록의 모델 이름 그대로 (예: opus-5-5)" }
      - { name: cents, type: integer, required: false, min: 0, description: "아는 금액의 합. 모든 단계에서 가격 모름이면 null" }
      - { name: partlyUnpriced, type: boolean, required: true, default: false, description: "어느 단계에서든 이 모델이 null이었음 ('가격 일부 모름', BR36.6)" }

  - name: AgentShare
    owner: CostLedger
    description: 비용의 에이전트별 몫. 기록은 금액이 0인 에이전트를 남기지 않는다
    attributes:
      - { name: agent, type: string, required: true, description: "기록 그대로. 'main'은 화면에서 '주 대화'로 보인다 (BR41.3)" }
      - { name: cents, type: integer, required: true, min: 0 }

  - name: IntentCost
    owner: CostLedger
    description: 한 인텐트의 비용(고른 기간 안). 계층 합산의 가장 작은 단위
    attributes:
      - { name: intentKey, type: string, required: true, unique: true }
      - { name: status, type: enum, required: true, allowed: [has-cost, no-cost-in-period, no-info], description: "has-cost = 고른 기간 안에 StageCost가 하나 이상, no-cost-in-period = 전체 기간에는 있지만 고른 기간에는 없음(cents 0), no-info = 전체 기간에 없음 (BR37.1)" }
      - { name: noInfoReason, type: enum, required: false, allowed: [unknown-harness, other-harness, no-completed-stage, no-cost-record], description: "status = no-info일 때만 (BR37.2, Q1 C)" }
      - { name: cents, type: integer, required: false, min: 0, description: "status = no-info면 null(화면 '정보 없음', AC3.3.2)" }
      - { name: inProgress, type: boolean, required: true, description: "U3 statusGroup = in-flight (BR38.3, Q3 A)" }
      - { name: hasUnpriced, type: boolean, required: true, description: "가격 모르는 모델이 섞인 단계가 있음 (BR36.4)" }
      - { name: harness, type: string, required: true, description: "C2 IntentSummary.harness" }
      - { name: byModel, type: "ModelShare[]", required: true }
      - { name: byAgent, type: "AgentShare[]", required: true }
      - { name: stages, type: "{ stage, cents, completedAt }[]", required: true, description: "인텐트 수준 보기에서만 응답에 넣는다" }

  - name: CostSummary
    owner: CostLedger
    description: 고른 범위(조직·프로젝트·팀·인텐트 또는 전체)와 기간의 비용 합계 (C6)
    attributes:
      - { name: level, type: enum, required: true, allowed: [org, project, space, intent] }
      - { name: key, type: string, required: false, description: "없으면 그 수준 전체(C6). level = org이고 key가 없으면 앱 전체" }
      - { name: period, type: "{ from: date | null, to: date | null }", required: true, description: "이 컴퓨터 시간대의 날짜, 둘 다 포함 (NFR8)" }
      - { name: totalCents, type: integer, required: true, min: 0, description: "has-cost 인텐트 cents의 합" }
      - { name: isEstimate, type: boolean, required: true, default: true }
      - { name: includedIntentCount, type: integer, required: true, description: "범위 안 has-cost 인텐트 수(no-cost-in-period·no-info 제외). 기간을 고르지 않으면 비용 기록이 있는 인텐트 수" }
      - { name: excludedIntentCount, type: integer, required: true, description: "범위 안 no-info 인텐트 수 (FR8.2, FR8.3)" }
      - { name: excludedByReason, type: "{ unknown-harness, other-harness, no-completed-stage, no-cost-record }", required: true, description: "Q1 C" }
      - { name: inProgressIntentCount, type: integer, required: true, description: "합계에 들어간 진행 중 인텐트 수" }
      - { name: hasUnpriced, type: boolean, required: true }
      - { name: byModel, type: "ShareRow[]", required: true }
      - { name: byAgent, type: "ShareRow[]", required: true }
      - { name: modelRoundingDiffCents, type: integer, required: true, description: "totalCents − 모델별 cents 합 (BR39.2)" }
      - { name: agentRoundingDiffCents, type: integer, required: true, description: "totalCents − 에이전트별 cents 합 (BR39.2)" }
      - { name: rows, type: "CostRow[]", required: true, description: "한 단계 아래 묶음 (BR40.1). level = intent이고 key가 없으면 빈 목록" }
      - { name: hasCostEver, type: boolean, required: true, description: "범위 안에 전체 기간 StageCost가 있는 인텐트가 있음 — 빈 화면 문구를 가른다 (BR41.5)" }
      - { name: ranking, type: "RankRow[]", required: true, description: "범위 안 인텐트 비용 순위 (BR40.2)" }

  - name: ShareRow
    owner: CostLedger
    description: 비중 막대 한 줄
    attributes:
      - { name: name, type: string, required: true }
      - { name: cents, type: integer, required: false, description: "null = 가격 모름(모델만)" }
      - { name: percent, type: number, required: false, min: 0, max: 100, description: "소수 첫째 자리. 가격 모름 줄은 null (BR39.3)" }
      - { name: partlyUnpriced, type: boolean, required: true, default: false }

  - name: CostRow
    owner: CostLedger
    description: 합계 표의 한 줄 (조직·프로젝트·팀·인텐트·단계)
    attributes:
      - { name: key, type: string, required: true }
      - { name: label, type: string, required: true, description: "U3 표시 이름(같은 이름이면 U3 구분 글자 포함)" }
      - { name: kind, type: enum, required: true, allowed: [org, project, space, intent, stage] }
      - { name: cents, type: integer, required: false, description: "줄 안 인텐트가 모두 no-info일 때만 null = '정보 없음'. 기록은 있으나 기간에 없으면 0" }
      - { name: excludedIntentCount, type: integer, required: true }
      - { name: inProgress, type: boolean, required: false, description: "kind = intent일 때" }
      - { name: hasUnpriced, type: boolean, required: true }

  - name: RankRow
    owner: CostLedger
    description: 인텐트 비용 순위 한 줄
    attributes:
      - { name: rank, type: integer, required: true, min: 1 }
      - { name: intentKey, type: string, required: true }
      - { name: label, type: string, required: true }
      - { name: context, type: string, required: true, description: "프로젝트 · 팀 이름" }
      - { name: cents, type: integer, required: true, min: 0 }
      - { name: inProgress, type: boolean, required: true }
      - { name: hasUnpriced, type: boolean, required: true }
```

## 엔터티 요약

| 엔터티 | 무엇 | 만드는 곳 |
|---|---|---|
| StageCost | (클론, 단계)마다 마지막 단계 완료의 비용 | STAGE_COMPLETED(C9 fields) |
| ModelShare / AgentShare | 단계 비용의 모델별·에이전트별 몫 | By Model, By Agent |
| IntentCost | 인텐트 하나의 기간 안 비용, 상태 셋(비용 있음 / 기간에 없음 / 정보 없음)과 정보 없음의 이유 | StageCost + C2 인텐트 정보 |
| CostSummary | 범위 × 기간 합계, 제외 건수, 비중, 반올림 차이, 아래 묶음, 순위 | IntentCost + U3 계층(C11) |
| ShareRow / CostRow / RankRow | 화면의 막대·표·순위 줄 | CostSummary 안 |

관계: Intent 1 — 0..n StageCost(클론 × 단계), StageCost 1 — 0..n ModelShare·AgentShare, CostSummary 1 — n CostRow·RankRow·ShareRow.

## Assumptions & Open Questions

None.
