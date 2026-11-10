# 엔티티 모델 — u22-value-kit

> 입력: `inception/domain-design/components.md`(visual-kit 변경 — 데이터 무지 경계), `inception/contract-design/contract-summary.md`(C43), `inception/requirements-analysis/requirements.md`(FR5·FR10), `inception/units-generation/unit-of-work.md`(U22 — kind: library), `inception/user-stories/stories.md`, `inception/units-generation/unit-of-work-story-map.md`, `inception/refined-mockups/mockups.md`.

```yaml
entities: []
# 이 단위는 영속 엔티티를 소유하지 않는다 — 표시 전용 부품(library)이며
# visual-kit의 데이터 무지 경계(BR83.2) 안에 있다. 저장되는 데이터 없음.
value_objects:
  # 영속되지 않는 값 모양 — 계약 C43이 원천이고 여기서는 참조만 한다.
  - name: Delta
    description: 서버가 판정해 내려주는 델타 값 (C40 Delta 모양 그대로 — 칩은 재판정하지 않음)
    attributes:
      - { name: state, type: enum, allowed: [up, down, none, new], required: true }
      - { name: pct, type: number, required: false, constraints: "state가 up/down일 때만, 퍼센트 값" }
      - { name: goodDirection, type: enum, allowed: [up, down], required: false, constraints: "없으면 중립색" }
      - { name: noteKey, type: string, required: false }
  - name: EmptyStateSpec
    description: 빈 상태 표시 입력
    attributes:
      - { name: title, type: string, required: true }
      - { name: description, type: string, required: true }
      - { name: action, type: object, required: false, constraints: "label + 동작" }
      - { name: positive, type: boolean, required: true, default: false }
```

## 요약

이 단위에 엔티티는 없다. 위 값 객체 두 개는 부품의 입력 모양이며 원천은 계약 C43(`contract-summary.md`)이다 — 여기 복사본은 설계 참조용이고, 모양이 바뀌면 계약이 먼저 바뀐다.

## Assumptions & Open Questions

- 없음.
