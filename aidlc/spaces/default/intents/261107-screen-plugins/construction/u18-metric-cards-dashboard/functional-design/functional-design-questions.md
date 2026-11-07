# 기능 설계 질문 — U18 숫자 카드·대시보드 재배치

> 입력: `inception/units-generation/unit-of-work.md`(U18), `unit-of-work-story-map.md`(US2.1~US2.3, US3.1), `inception/user-stories/stories.md`(AC2.1.1~AC3.1.3), `inception/refined-mockups/mockups.md`(0절 카드 규격, 2절 대시보드 Q2 A), `inception/requirements-analysis/requirements.md`(FR2·FR3), 지금 코드 `src/web/u3-hierarchy-people/{Dashboard.tsx, slots.tsx}`, `src/web/app-shell/visual/MetricCard`.
>
> 묻지 않고 정해 두는 것(앞 단계에서 정함):
> - 대시보드 순서: 제목 → (온보딩 카드, 조건 그대로) → 핵심 지표 4장 → 수 요약 한 줄 → 조직 표·최근 결정 → 맨 아래 접힌 "자세한 숫자" (시안 Q2 A, 온보딩은 핵심 지표 위).
> - 접힌 영역의 내용 9개(AC2.3.1의 "지난 카드 등록 기준" 확정): 지난 카드 6개(`dashboard-card-{orgs,projects,spaces,intents,in-flight,unassigned}`, test id 유지) + 숫자 자리 칸 3개(비용 합계 `dashboard.card.cost`, 경과 `dashboard.card.elapsed`, 의사결정·AI 리뷰 `dashboard.card.decisions`). 숫자마다 해당 화면 링크.
> - 카드 규격: 라벨 → 큰 숫자(tabular-nums, 단위 작게) → 보조. 줄바꿈 없음, 28→24→20px, 높이 96~144px(시안 0절).
> - 카드 직접 그리던 곳 교체: `IntentCostSlot`, `GovernanceSlots`, `TraceSummaryLine`, `TrendLine`, `NumberSlots` 일부(카드 그리기 부분만, 다른 단위 몫 글자는 그대로).

## Question 1
접힌 "자세한 숫자" 영역의 펼침 상태를 기억할까요?

A. 기억하지 않는다. 대시보드를 열 때마다 접혀 있다. 주소나 브라우저 저장에 남기지 않아 단순하고, 첫 화면 합격선(스크롤 없이 지표 + 요약 줄)이 늘 지켜진다 (추천)
B. 브라우저 저장(localStorage)에 기억해, 펼쳐 둔 사람은 다음에도 펼쳐진 채로 본다
X. Other (please specify)

[Answer]: A
