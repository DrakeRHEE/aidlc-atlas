# 엔터티 — U4 의사결정과 시간

> 입력: `inception/domain-design/components.md`(DecisionTimeline, WebUI), `inception/domain-design/decisions.md`(ADR-002), `inception/contract-design/contract-summary.md`(C5, C9, C11, C12, C13, C14), U2 `functional-design/entities.md`(AuditEntry, StageOutputFile), U3 `functional-design/entities.md`(CloneAttribution), 이 단계의 `functional-design-questions.md`(Q1~Q4).
>
> 아래 YAML이 기준이다. 저장하는 엔터티는 없다. 모두 스냅샷(C9)과 U3 사람 연결(C11)에서 요청 때 만든다.

```yaml
entities:
  - name: StageRun
    owner: DecisionTimeline
    description: 단계 한 번의 실행. Construction은 단계 × 단위마다 하나 (C5, Q2 A)
    attributes:
      - { name: stageRunId, type: string, required: true, unique: true, constraints: "intentKey + '#' + stage + ('@' + unit | '') + '#' + startedAt" }
      - { name: intentKey, type: string, required: true }
      - { name: stage, type: string, required: true }
      - { name: unit, type: string, required: false, description: "Construction 단위 실행이면 단위 이름 (C5에 더함)" }
      - { name: phase, type: string, required: false, description: "상태 파일 Stage Progress에서 (ideation, inception, construction, operation)" }
      - { name: startedAt, type: datetime, required: true }
      - { name: awaitingApprovalAt, type: datetime, required: false, description: "가장 최근 승인 대기 시작" }
      - { name: waitIntervals, type: "{ start, end | null }[]", required: true, description: "승인 대기 구간 모두(변경 요청 뒤 다시 대기 포함). C5에 더함" }
      - { name: completedAt, type: datetime, required: false }
      - { name: outcome, type: enum, required: true, allowed: [in-progress, awaiting-approval, revising, approved, skipped] }
      - { name: outputs, type: "{ path, kind: document | unit | code, name }[]", required: true }
      - { name: codeChanges, type: integer, required: false, description: "code-generation 단위 실행이면 source-manifest.json writes 항목 수(BR34.3), 없으면 null = 정보 없음 (C5에 더함)" }

  - name: DecisionEvent
    owner: DecisionTimeline
    description: 의사결정 이벤트 하나 (C5). 그래프 점·피드 줄·찾기 결과
    attributes:
      - { name: eventId, type: string, required: true, unique: true, description: "C9 recordId (합친 이벤트는 승인 쪽 recordId)" }
      - { name: intentKey, type: string, required: true }
      - { name: stage, type: string, required: true }
      - { name: unit, type: string, required: false }
      - { name: stageRunId, type: string, required: false }
      - { name: kind, type: enum, required: true, allowed: [question, answer, awaiting-approval, approved, changes-requested, review, finding-disposition, answer-record] , description: "answer-record는 QUESTION_ANSWERED 요약 줄(Q1 A, C5에 더함)" }
      - { name: subkind, type: enum, required: false, allowed: [question-reply, question-answered, summary-confirmation, plan-approval, gate, autonomous], description: "answer·approved의 출처 구분. autonomous = Autonomous: true인 단위 끝 승인(actorKind agent, 세지 않음) (C5에 더함)" }
      - { name: letter, type: enum, required: false, allowed: [A, R, a, D, RV], description: "그래프 점 글자. 점이 아닌 종류는 없음" }
      - { name: occurredAt, type: datetime, required: true }
      - { name: actorKind, type: enum, required: true, allowed: [human, ai-reviewer, agent] }
      - { name: cloneId, type: string, required: false }
      - { name: personKey, type: string, required: true, description: "사람: personId 또는 'unresolved:' + cloneId, AI: 'ai:' + 리뷰어 이름, 에이전트: 'agent'" }
      - { name: personId, type: string, required: false }
      - { name: personBasis, type: enum, required: false, allowed: [mapping, git, unresolved] }
      - { name: displayName, type: string, required: true, description: "레인 이름. 미확인은 '미확인', AI는 리뷰어 이름" }
      - { name: reviewer, type: string, required: false }
      - { name: questionText, type: string, required: false, description: "원문 그대로" }
      - { name: options, type: string[], required: true, description: "BR26.4로 분해, 원문 글자 유지" }
      - { name: answerText, type: string, required: false, description: "원문 그대로 (\\n은 줄바꿈 표시)" }
      - { name: feedback, type: string, required: false, description: "변경 요청의 Feedback 원문 (C5에 더함)" }
      - { name: verdict, type: enum, required: false, allowed: [READY, NOT-READY] }
      - { name: iteration, type: integer, required: false }
      - { name: findingDispositions, type: "{ findingId, status, severity, artifact, note }[]", required: true, description: "BR26.9. status는 기록 원문(실제: Accepted risk, Fix requested, Changed after review, Approved autonomously / 데모: accepted-risk 등), note는 데모 형식에만. C5의 enum + reason을 이 모양으로 바꿈(계약 변경)" }
      - { name: mergedReplyIds, type: string[], required: true, description: "이 승인에 합친 QUESTION_REPLIED의 recordId (BR26.2)" }
      - { name: relatedOutputs, type: string[], required: true }

  - name: Segment
    owner: TimeRules
    description: 그래프의 실선(work)·점선(wait) 구간 (C12)
    attributes:
      - { name: personKey, type: string, required: true }
      - { name: actorKind, type: enum, required: true, allowed: [human, ai-reviewer, agent] }
      - { name: stage, type: string, required: true }
      - { name: unit, type: string, required: false }
      - { name: start, type: datetime, required: true }
      - { name: end, type: datetime, required: true }
      - { name: type, type: enum, required: true, allowed: [work, wait] }

  - name: Lane
    owner: WebUI
    description: 그래프 레인 하나
    attributes:
      - { name: personKey, type: string, required: true }
      - { name: label, type: string, required: true, description: "이름 + 근거 (예: 'Kim Minji (매핑표)')" }
      - { name: kind, type: enum, required: true, allowed: [human, unresolved, ai, others] }
      - { name: colorIndex, type: integer, required: false, description: "사람만, 0~7. AI·기타는 회색" }
      - { name: decisionCount, type: integer, required: true }
      - { name: summary, type: string, required: true, description: "'경과 2.1h (대기 0.9h)'" }

  - name: Totals
    owner: DecisionTimeline
    description: 범위(조직·프로젝트·팀·인텐트)의 숫자. 서버가 C12 모듈로 계산 (C5에 더하는 /decisions/totals)
    attributes:
      - { name: elapsedHours, type: number, required: true, description: "완료 단계 실행 경과의 합 (BR28.4)" }
      - { name: waitHours, type: number, required: true }
      - { name: humanDecisions, type: integer, required: true, description: "BR33.2 (Q4)" }
      - { name: aiReviews, type: integer, required: true, description: "BR33.2 (Q4)" }
      - { name: participants, type: integer, required: true, description: "사람 personKey 수 (BR33.3)" }

  - name: OutputContent
    owner: DecisionTimeline
    description: 산출물 [열기]의 내용 (Q3 B)
    attributes:
      - { name: path, type: string, required: true, description: "stageOutputs에 있는 경로만" }
      - { name: text, type: string, required: true, description: "원문, 1MB 이하" }
      - { name: truncated, type: boolean, required: true }

  - name: DecisionQuery
    owner: DecisionTimeline
    description: 의사결정 찾기 조건 (C5 /decisions/search)
    attributes:
      - { name: q, type: string, required: false, constraints: "200자 이하" }
      - { name: personId, type: string, required: false }
      - { name: orgKey, type: string, required: false }
      - { name: projectKey, type: string, required: false }
      - { name: spaceKey, type: string, required: false }
      - { name: stage, type: string, required: false }
      - { name: kind, type: string, required: false }
      - { name: from, type: date, required: false }
      - { name: to, type: date, required: false }
      - { name: page, type: integer, required: false }
```

## 관계

```mermaid
erDiagram
  IntentRecord ||--o{ StageRun : "단계 실행"
  StageRun ||--o{ DecisionEvent : "이벤트"
  DecisionEvent }o--o| CloneAttribution : "결정자 (U3 C11)"
  StageRun ||--o{ Segment : "참여·대기 구간"
  Lane ||--o{ Segment : "레인의 선"
```

<!-- Text fallback: 인텐트 기록은 단계 실행 여러 개를 갖고, 단계 실행은 의사결정 이벤트 여러 개를 갖는다. 이벤트의 결정자는 U3의 클론 연결 결과로 정한다. 단계 실행에서 참여·대기 구간이 나오고, 구간은 레인에 그려진다. -->

## Assumptions & Open Questions

None.
