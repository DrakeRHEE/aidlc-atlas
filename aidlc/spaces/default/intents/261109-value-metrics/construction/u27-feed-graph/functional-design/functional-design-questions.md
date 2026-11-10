# 기능 설계 질문 — u27-feed-graph

> 입력: `inception/units-generation/unit-of-work.md`(U27)·`unit-of-work-story-map.md`(US8.1·8.2), `inception/user-stories/stories.md`(AC8.x), `inception/requirements-analysis/requirements.md`(FR8), `inception/domain-design/components.md`(web-u4-decisions-time), `inception/contract-design/contract-summary.md`(이 단위의 새 계약 없음 — 화면 내부 변경), `inception/refined-mockups/mockups.md` 6·7절 + `interaction-spec.md`(FeedGroupRow·GanttStageLabelTooltip), 기존 코드(`src/web/u4-decisions-time/feed/DecisionFeed.tsx`, `graph/{DecisionGraph.tsx,layout.ts}`).

## Questions

없음. 확정 근거: 상류가 FD로 넘긴 두 열린 항목이 목업 단계에서 이미 요청자 답으로 닫혔다 —

1. **묶기 단위**(UI 자료 열린 질문 3, AC8.2.1): 목업 Q5 A — **같은 종류 연속**(단계나 종류가 바뀌면 묶음이 끊겨 시간 순서 보존). 연속 판정은 **필터 적용 전 원본 시간순 목록**에서 하고 필터는 묶음 단위(목업 검토 R-08).
2. **라벨 방식**(AC8.1.2): 목업 Q6 A — **겹치면 숨기고 호버/포커스 툴팁**(페이즈 밴드 아님, 구조 변경 최소). 키보드는 라벨 영역 전체가 하나의 Tab 정지점 + 좌우 화살표(목업 검토 R-09).
3. **FR8.4**(레인 아바타·범례 고정): 범위 제외가 요구의 기본값이고, 채택하려면 FD가 따로 묻는다고 했다 — **채택하지 않는다**(묻지 않음). 요청 8이 라벨 정리·피드 접기만 명시했고, 이 단위의 합격 기준(AC8.2.4)이 제외 자체를 확인한다.

## Assumptions & Open Questions

- [assumption] **사람 필터·범위(사람 결정만/전체)의 묶음 단위 적용**: 목업 검토 R-08은 종류 필터만 예시했다. FD 확정 — 묶음은 원자이고, **묶음 안에 활성 필터를 통과하는 이벤트가 하나라도 있으면 묶음째 보이고, 펼치면 묶음의 전체 개별 줄이 나온다**. 안전 근거(FD 검토 R-01): 묶음 키에 사람(personKey)이 들어 있어 사람 필터의 원자 적용이 남의 결정을 보이게 하지 않고, 범위 필터는 묶음 대상 종류 안에서 isHumanDecision 결과가 종류마다 같아 묶음 안에서 늘 같은 결과를 낸다. 묶음을 쪼개 다시 묶으면 R-08이 막으려던 "필터가 시간 순서를 바꾸는" 일이 생긴다.
- [assumption] **묶음 키의 '단위'와 '사람'**: 목업 Q5 A는 "단계나 종류가 바뀌면 끊김"만 말했다. FD가 단위(같은 단계라도 단위가 다르면 다른 작업의 기록)와 사람(사람 필터 정합 — FD 검토 R-01)을 키에 더했다 — 접힘 줄이 "— 단계명"으로 단계를 못 박고 머리에 사람이 보이는 기존 줄 표기와 어긋나지 않게.
- [assumption] 보이는 라벨은 **자르지 않은 전체 이름**으로 그린다(겹침 숨김 규칙이 비교차를 보장하므로 기존 room 기반 '…' 잘림은 이 레이어에서 은퇴; 오른쪽 끝 넘침만 잘라낸다). 기존 `boundaryText` 잘림을 확인하던 시험 기대값은 새 규칙 확인으로 옮기고 단언 수는 줄이지 않는다(team.md).
