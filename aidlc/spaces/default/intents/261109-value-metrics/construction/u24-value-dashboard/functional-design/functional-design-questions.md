# 기능 설계 질문 — u24-value-dashboard

> 입력: `inception/units-generation/unit-of-work.md`(U24)·`unit-of-work-story-map.md`(13행), `inception/user-stories/stories.md`(AC1.2·1.3·2.1·2.2·3.1·3.3·4.1·4.2·7.1·7.2·10.2·10.3·12.1), `inception/requirements-analysis/requirements.md`(FR1~4·7·10·12), `inception/domain-design/components.md`(ValueInsightsScreens·ADR-002·003)·`inception/contract-design/contract-summary.md`(C40·C41·C42·C43), `inception/refined-mockups/mockups.md` 0.4·1·2·5·11·12절 + `interaction-spec.md`, 기존 코드(`src/web/app-shell/registry.ts`, `src/web/u3-hierarchy-people/{Dashboard,DetailedNumbers,slots}.tsx`, `src/web/u4-decisions-time/SummaryTab.tsx`, `src/web/u2-ingestion/SettingsPage.tsx`, `src/shared/contracts/value-insights.ts` — U23이 실제로 구현한 모양).

## Questions

없음. 확정 근거: 상류가 FD로 넘긴 열린 항목들이 전부 목업 질문 답·계약·U23 구현으로 이미 좁혀졌다 —

1. **리드 문장 기간**(AC3.1.4): 목업 Q4 A — **"최근 8주" 고정**(히어로와 동일, U23 lead도 같은 창).
2. **절감 카드 위치**(AC2.2.3): 목업 Q2 A — **대시보드 오른쪽 열**. 설정의 링크 목적지도 대시보드.
3. **전 조각 공백의 리드 문장**(AC3.2.5): FD 확정 — **생략**(문장 블록 자체를 그리지 않음). 근거: 전 조각 공백은 사실상 기록이 없는 상태라 기존 온보딩 카드가 이미 안내를 맡고, 대시보드 맨 위의 빈 안내 문구는 주장 자리에 반(反)주장을 놓는 셈이다. 생략은 NFR6(던지지 않음)과 FR3.2a(억지 문장 금지)를 모두 지킨다.
4. **절감 0 이하(non-positive)의 표시**(AC2.2.4): FD 확정 — **금액 대신 안내 문구**("아직 절감으로 잡히지 않습니다 — 기록이 쌓이면 다시 계산됩니다" 류, [추정] 배지 유지) + **근거 펼침은 유지**(숨기지 않음 — 음수를 긍정으로 꾸미지도, 데이터를 감추지도 않음). 서버 state=non-positive(U23 구현)가 그대로 분기 신호다.
5. **AC1.3.1의 방식**: 목업 1절 확정 — 히어로 "사람 차례" 카드의 보조 문구 교체는 **U25 몫**(web-u8). U24는 요약 탭 지렛대 줄과 대시보드 배치만.
6. **자리 계약**: C42 그대로 — `dashboard.lead`(block)·`dashboard.right-column`(card-list, 보증 10·절감 20)·`intent-summary.extra-line`(line, intentKey 전달). 스키마 확장은 registry.ts(U24 수행 — 검토 R-03).

## Assumptions & Open Questions

- [assumption] `dashboard.right-column`(card-list)은 registry에 **목록 자리 등록**을 최소 확장으로 더해 구현한다(C42의 order 규칙 그대로 — 등록 항목 {order, component} 목록, 낮은 값 먼저). 기존 `slots`(단일 부품) 체계는 불변. 정확한 타입·수집 함수는 코드 계획이 확정한다.
- [assumption] U29(시험 수 조각)는 아직 뽑히지 않았으므로 scale.testMetrics는 응답에 없고, U24는 그 필드가 **있으면** 조각을 덧붙이는 분기만 설계해 둔다(C42 — 자리 신설 없음, 기존 줄 끝 텍스트 조각).
