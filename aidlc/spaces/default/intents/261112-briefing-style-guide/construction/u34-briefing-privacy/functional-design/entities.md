# 엔티티 — U34 u34-briefing-privacy

> 입력: `functional-design-questions.md`(Q1~Q5 모두 A), `inception/domain-design/components.md`(FactPackBuilder의 FactPack·Fact·PseudonymMap, BriefingService), `decisions.md`(ADR-006 가명표는 서버 메모리에만, ADR-008 오래됨), `inception/contract-design/contract-summary.md`(C50 BriefingView, C51 `pseudonymCount`, C55 FactPack·Fact), `inception/user-stories/stories.md`(US2.2~US2.4), 지금 코드 `src/shared/contracts/briefings.ts`(U33 C55), `src/server/u11-briefing/briefing/{fact-pack,materials}.ts`, U3 `PeopleIndex`, U4 `DecisionEvent`(`personKey`·`displayName`·`actorKind`), U31 `SourceFreshness`.
>
> U33이 만든 FactPack·Fact는 그대로 두고, 이 단위는 필드와 값을 더하기만 한다(NFR5). 사실 묶음의 뜻이 바뀌므로 `schemaVersion`을 1에서 2로 올린다(BR341.3). 기술 중립 표기다.

```yaml
entities:
  - name: FactPack
    description: 범위 하나의 사실 묶음. Bedrock에 보내는 것과 같다(C55). U33 모양에 오래됨 두 필드가 실제 값을 갖는다.
    owned_by: FactPackBuilder
    attributes:
      - { name: schemaVersion, type: integer, required: true, allowed: [2], note: "U34에서 1 → 2 (BR341.3)" }
      - { name: scope.kind, type: enum, required: true, allowed: [space, intent] }
      - { name: scope.label, type: text, required: true, max: 120 code points, constraints: "BR342 정리, BR346 가명 치환을 거친 이름 글" }
      - { name: asOf, type: instant, required: true, constraints: "기준 시각을 UTC 정시로 내림. 오래됨이면 마지막 정상 읽기 시각과 지금 중 이른 쪽 (BR349.2)" }
      - { name: stale, type: boolean, required: true, default: false, constraints: "범위의 프로젝트에 오래된 출처가 있으면 참 (BR349.1)" }
      - { name: staleAsOf, type: instant, required: false, constraints: "stale일 때만. 그 출처의 lastGoodAt 그대로(내리지 않음). 여럿이면 가장 이른 값" }
      - { name: facts, type: list<Fact>, required: true, max: "intent 80, space 150 (U33 FACT_LIMITS)" }
    constraints:
      - "해시는 { schemaVersion, scope, stale, staleAsOf, facts, people }의 키 정렬 JSON의 SHA-256. U33 BR331.5에 people 칸 하나를 더했다(BR345.1, 검토 R-02). people은 번호 순서 personKey 목록의 SHA-256이고, 해시를 낼 때만 쓴다. 보내는 묶음에는 없다. asOf는 그대로 빠진다"
      - "문자열은 BR341.1 표의 자리에만 있다. 표 밖 문자열 0건"
      - "실명·이메일·기록 원문 0건 (BR341.2, BR346)"

  - name: Fact
    description: 사실 하나(C55). U34는 대상 종류 person과 출처 하나를 더한다.
    owned_by: FactPackBuilder
    attributes:
      - { name: id, type: text, required: true, unique: "묶음 안", constraints: "f-<n>, 정렬 뒤 1부터" }
      - { name: kind, type: enum, required: true, allowed: [intent-status, stage-progress, elapsed, wait, cost, decisions, governance, trace, value, anomaly] }
      - { name: subject.kind, type: enum, required: true, allowed: [space, intent, stage, person], note: "person은 U34가 처음 만든다. 정렬 순서는 space, intent, stage, person" }
      - { name: subject.label, type: text, required: true, constraints: "person이면 가명 '사람 N'만. 그 밖은 BR342 정리 + BR346 치환을 거친 이름 글" }
      - { name: value, type: "number | boolean | enum text", required: true, constraints: "문자열이면 열거 값 정규식 ^[a-z][a-z0-9-]{0,39}$ (U33 그대로)" }
      - { name: unit, type: enum, required: true }
      - { name: source, type: enum, required: true, constraints: "U33 출처 표 + u4.events.humanDecisionsByPerson (BR344.2)" }
      - { name: stale, type: boolean, required: true, constraints: "묶음이 stale이면 모든 사실이 참 (BR349.1)" }

  - name: PseudonymMap
    description: 사실 묶음 하나의 가명표. 가명 번호와 그 사람을 잇는다. 서버 메모리에만 있다(ADR-006).
    owned_by: FactPackBuilder (만듦), BriefingService (보관·사용)
    identifier: packHash
    attributes:
      - { name: packHash, type: text, required: true, unique: true, references: FactPack }
      - { name: entries, type: "list<PseudonymEntry>", required: true, constraints: "번호 1부터 빈틈 없이, 순서는 BR345.1" }
    constraints:
      - "디스크·로그·Bedrock 요청·화면 응답 어디에도 그대로 쓰지 않는다. 화면 응답에는 되돌린 글자만 간다"
      - "BriefingService의 보관 상한 400개, 가장 오래 안 쓴 것부터 버린다. 만들기와 찾기를 모두 씀으로 센다 (BR345.2)"
      - "같은 packHash면 번호와 personKey의 대응이 같다 (해시의 people 칸, BR345.1)"

  - name: PseudonymEntry
    description: 가명표의 한 줄.
    owned_by: FactPackBuilder
    attributes:
      - { name: number, type: integer, required: true, min: 1 }
      - { name: label, type: text, required: true, constraints: "'사람 ' + number (두 언어 같음, Q3 A)" }
      - { name: personKey, type: text, required: true, constraints: "U4 personKey 또는 U3 personId. 서버 메모리에만" }
      - { name: displayName, type: text, required: true, constraints: "되돌릴 때 보일 이름. 만들 때의 U4 lane 이름 또는 U3 표시 이름 (BR347.1)" }

  - name: PersonDecisionInput
    description: 사람 사실의 재료. 서비스가 U4 결정 이벤트에서 센다. 사실 묶음 입력 형에 더해지는 값이다.
    owned_by: BriefingService (모음) → FactPackBuilder (받음)
    attributes:
      - { name: personKey, type: text, required: true }
      - { name: displayName, type: text, required: true }
      - { name: humanDecisions, type: integer, required: true, min: 1 }
    constraints:
      - "사람 결정(isHumanDecision)만 센다. AI 리뷰어·에이전트는 사람이 아니다 (BR344.1)"

  - name: KnownIdentity
    description: 라벨 속 이름을 찾을 때 쓰는 아는 사람의 글자 하나(표시 이름, 이메일, Git 작성자 이름·이메일).
    owned_by: BriefingService (U3 PeopleIndex에서 모음) → FactPackBuilder (받음)
    attributes:
      - { name: text, type: text, required: true, constraints: "NFKC 뒤 한글 등은 2글자 이상, 라틴 글자만이면 3글자 이상이고 낱말 경계에서만 잡음 (BR346.2)" }
      - { name: personKey, type: text, required: true }
      - { name: displayName, type: text, required: true }

  - name: BriefingView (C50, 더함)
    description: 화면에 보내는 브리핑. U34는 필드 하나를 더한다.
    owned_by: BriefingService
    attributes:
      - { name: pseudonymsKept, type: boolean, required: false, constraints: "가명표가 없어 '사람 N'을 그대로 둔 브리핑일 때만 true (BR347.3, Q5 A). 없으면 거짓으로 읽는다" }

relationships:
  - { from: FactPack, to: Fact, cardinality: "1 : 0..150", direction: "묶음이 사실을 가짐" }
  - { from: FactPack, to: PseudonymMap, cardinality: "1 : 1", direction: "묶음 하나에 가명표 하나 (packHash로 이음)" }
  - { from: PseudonymMap, to: PseudonymEntry, cardinality: "1 : 0..n", direction: "가명표가 줄을 가짐" }
  - { from: "Fact (subject.kind person)", to: PseudonymEntry, cardinality: "n : 1", direction: "사람 사실의 라벨이 가명 줄 하나를 가리킴" }
  - { from: PersonDecisionInput, to: PseudonymEntry, cardinality: "1 : 1", direction: "사람 사실의 사람마다 가명 하나" }
  - { from: KnownIdentity, to: PseudonymEntry, cardinality: "n : 0..1", direction: "라벨에서 찾은 사람도 가명 하나를 받음 (BR346)" }
```

## 요약

| 엔티티 | 바뀌는 것 | 근거 |
|---|---|---|
| FactPack | `schemaVersion` 2, `stale`·`staleAsOf`가 실제 값, 오래됨이면 `asOf`가 마지막 정상 시각 쪽 | BR341.3, BR349 |
| Fact | 대상 종류 `person`(라벨은 "사람 N"만), 출처 `u4.events.humanDecisionsByPerson`, `stale` 실제 값 | BR344, BR349 |
| PseudonymMap / PseudonymEntry | 새로 만든다. packHash마다 하나, 서버 메모리에만, 최대 400개. 해시가 대응을 담는다 | BR345, ADR-006 |
| PersonDecisionInput / KnownIdentity | 사실 묶음 입력에 더하는 값. 묶음 밖으로 나가지 않는다 | BR344, BR346 |
| BriefingView | `pseudonymsKept` 하나를 더한다 | BR347.3 |
