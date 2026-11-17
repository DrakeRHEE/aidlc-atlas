# 엔티티 — U43 u43-space-status-glossary

> 입력:
> - `functional-design-questions.md`: Q1~Q3 모두 A
> - `inception/domain-design/components.md`: AnomalyDetector, BriefingScreens, Glossary의 GlossaryTerm, visual-kit, FactPackBuilder
> - `inception/contract-design/contract-summary.md`: C49, C50 근거 줄, C55 `termId`, C59 `dashboard.team-status`, C61 GlossaryPopover, C62
> - `inception/user-stories/stories.md`: US10.1, US11.1, US11.2
> - 지금 코드
>   - `src/shared/contracts/anomalies.ts`: `Anomaly`, `ANOMALY_KINDS`, `ANOMALY_SEVERITIES`
>   - `src/shared/contracts/briefings.ts`: `Fact`, `BriefingEvidence`
>   - `src/shared/contracts/status-group.ts`
>
> 기존 모양은 더하기만 한다(NFR5). 기술 중립 표기다.

```yaml
entities:
  - name: SpaceStatus
    description: 팀 상황 카드 한 장(C49 items의 한 줄). 스페이스마다 하나다. 특이점이 없는 스페이스도 들어간다.
    owned_by: AnomalyDetector
    attributes:
      - { name: spaceKey, type: text, required: true, unique: true }
      - { name: label, type: text, required: true, constraints: "스페이스 표시 이름(기존 디렉터리 값)" }
      - { name: counts.inProgress, type: integer, required: true, min: 0, constraints: "상태 묶음 in-progress(BR432.1)" }
      - { name: counts.completed, type: integer, required: true, min: 0, constraints: "상태 묶음 complete(BR432.1)" }
      - { name: counts.blocked, type: integer, required: true, min: 0, constraints: "BR431.1(Q1 A). counts.inProgress 이하" }
      - { name: top, type: "Anomaly | null", required: true, constraints: "그 스페이스 특이점의 첫째(BR433.1). 없으면 null" }
      - { name: stale, type: boolean, required: true, constraints: "그 스페이스의 프로젝트 출처 가운데 오래된 것이 있음(BR435.3)" }

  - name: GlossaryTerm (C62)
    description: 지표 용어 하나의 한 줄 풀이(ko·en). 코드 안의 값 표 하나다. 화면과 사실 묶음이 같은 표를 쓴다(AC11.1.2, AC11.2.1).
    owned_by: Glossary (`src/shared/glossary/`)
    attributes:
      - { name: termId, type: text, required: true, unique: true, constraints: "BR436.1의 여섯: human-turn, trace-rate, automation-rate, cost, leverage, assurance(Q2 A)" }
      - { name: ko, type: text, required: true, max: 80, constraints: "한 줄, 마침표로 끝남" }
      - { name: en, type: text, required: true, max: 120 }
    constraints:
      - "값만 둔다. 시계·파일·네트워크가 없다"
      - "화면은 지연 청크에서만 가져온다(BR436.3)"

  - name: Fact (C55, 더함)
    description: 사실 묶음의 사실 하나. U43은 선택 필드 `termId`를 더한다.
    owned_by: FactPackBuilder
    attributes:
      - { name: termId, type: text, required: false, constraints: "BR438.1 표의 출처일 때만. 용어집에 있는 id만(BR438.2)" }

  - name: BriefingEvidence (C50, 더함)
    description: 브리핑 문장의 근거 한 줄. U43은 선택 필드 `termId`를 더한다. 캐시 항목에는 저장하지 않는다. 응답을 만들 때 근거의 `source`로 매번 정한다(BR438.3).
    owned_by: BriefingService
    attributes:
      - { name: termId, type: text, required: false }

relationships:
  - { from: SpaceStatus, to: Anomaly, cardinality: "1 : 0..1", direction: "카드가 가장 심각한 특이점 하나를 가리킴" }
  - { from: GlossaryTerm, to: Fact, cardinality: "0..1 : n", direction: "출처가 용어에 걸리면 사실에 termId가 실림" }
  - { from: GlossaryTerm, to: BriefingEvidence, cardinality: "0..1 : n", direction: "근거 줄의 풀이" }
```

## 요약

| 엔티티 | 이 단위의 변화 | 근거 |
|---|---|---|
| SpaceStatus | 새로 만든다. 스페이스마다 수 셋, 가장 심각한 특이점, 오래됨 | BR431~BR435, C49, Q1 A·Q3 A |
| GlossaryTerm | 새로 만든다. 용어 여섯, ko·en 한 줄 | BR436, C62, Q2 A |
| Fact | 선택 필드 `termId`를 더한다. 묶음 판은 3이 된다 | BR438.1·438.2, C55 |
| BriefingEvidence | 선택 필드 `termId`를 더한다. 응답 때 정하고 저장하지 않는다 | BR438.3, C50 |
