# 기능 설계 질문 — u23-value-server

> 입력: `inception/units-generation/unit-of-work.md`(U23)·`unit-of-work-story-map.md`(US1.1·1.2, US2.1~2.3, US3.1~3.3, US4.1, US5.2, US12.1), `inception/user-stories/stories.md`(AC), `inception/requirements-analysis/requirements.md`(FR1~FR4·FR12, NFR), `inception/domain-design/components.md`(ValueMetricsEngine·BaselineStore)·`decisions.md`(ADR-001·003), `inception/contract-design/contract-summary.md`(C40·C41·C44·C47), `inception/refined-mockups/mockups.md`, 기존 코드(`src/server/u8-reports-analytics/value-metrics/`, `src/shared/contracts/value-metrics.ts`).
>
> 이 단위가 FD에서 확정해야 하는 열린 항목은 상류가 "수식은 FD"로 넘긴 4건이다. 요청자 설명·참고 자료·기존 코드가 답을 이미 좁혀 두었으므로 새로 물을 것이 아니라 **근거와 함께 확정해 rules.md에 적는다**(아래 가정 참조).

## Questions

없음. 확정 근거:

1. **지렛대 수식**(가치 Q1): 가치 자료 3.1이 `전체 경과 / 사람 차례`와 표현 예("사람 23h 투입으로 561h 분량 진행 — 지렛대 ×24")를 제시했고, 목업이 "사람 N h → M h · ×배수"로 자리까지 고정했다. 기존 히어로 `human-share`(waitMs/elapsedMs)의 역수이므로 **배수 = elapsedHours / humanHours**, 사람 시간은 기존 `humanWaitIntervals` 그대로.
2. **절감 수식**(스토리 검토 R-1): 가치 자료 3.2가 `(결과물 규모 × 기준선 소요 − 실제 사람 시간) × 단가`를 제시했고, 계약 Q7 A가 규모 단위를 "상위 FR"로 못 박았다 — **절감 = (상위 FR 달성 수 × 기준선 FR당 시간 − 사람 시간) × 시간당 단가**.
3. **보증 ②③ 수식**(FR4.3): 요구가 "GATE_APPROVED 이벤트 중 실명 승인자 비율"·"finding dispositions 중 처리 기록 비율"로 이미 분모·분자를 적었다 — 기존 U4 색인 필드로 그대로 집계.
4. **리드 문장 기간**(가치 Q3): 목업 Q4 A로 "최근 8주 고정" 확정 — 기존 `HERO_WEEK_COUNT`(8) 재사용.

## Assumptions & Open Questions

- [assumption] 지렛대의 "사람 시간"은 기존 히어로 `human-share`의 분자(사람 대기 시간, `humanWaitIntervals`)와 **같은 값**을 쓴다 — 같은 화면에서 두 숫자가 어긋나지 않게(FR1.4 "기존 지표는 그대로 두고 파생만 더함").
- [assumption] 절감의 "사람 시간"도 같은 값(지렛대와 동일 원천)이며, 기간은 리드 문장·히어로와 같은 최근 8주다 — 범위가 다르면 숫자가 서로 어긋난다.
- [assumption] 보증 ④ 사슬 연결률은 U9의 기존 집계를 그대로 읽고, 이 단위에서 새로 계산하지 않는다(ADR-006 — 추적 상태의 단일 원천은 U9).
