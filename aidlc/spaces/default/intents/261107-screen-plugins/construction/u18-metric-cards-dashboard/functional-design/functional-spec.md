# 기능 명세 — U18 숫자 카드·대시보드 재배치

> 입력: 이 단계의 `rules.md`(BR115~BR118), `functional-design-questions.md`(Q1 A), `inception/user-stories/stories.md`(US2.1~US2.3, US3.1), `inception/refined-mockups/mockups.md`(0절·2절)·`mockups.html`(2절), `inception/contract-design/contract-summary.md`(C37), `inception/units-generation/unit-of-work.md`(U18).
>
> 이 단위는 화면만 바꾼다(서버·API 변경 없음). 맡는 스토리: **US2.1, US2.2, US2.3, US3.1**. 이 문서가 화면 흐름의 원본이고, 부품 상세는 `frontend-components.md`에 있다.

## 1. 대시보드 화면 흐름 (BR115~BR117)

```
제목 "대시보드"
(온보딩 안내 카드 — 조건 그대로, 지표 위)
[사람 차례] [비용(추정)] [사람 결정 추적률] [자동화율]   ← dashboard.hero (U8, 그대로)
조직 n · 프로젝트 n · 팀 n · 인텐트 n · 진행 중 n · 미분류 n   [조직 탐색 →]
┌ 최근 사람 결정 ┐  ┌ 조직 표 ┐
▸ 자세한 숫자 (9)
```

1. `/dashboard` 응답을 기다리는 동안은 지금 스켈레톤 그대로다.
2. 기록이 전혀 없으면 지금처럼 온보딩 카드만 보인다.
3. 펼친 "자세한 숫자"에는 지난 카드 6개와 자리 칸 3개(비용 합계 + `*` 각주, 경과, 의사결정·AI 리뷰)가 같은 값·같은 test id로 보인다. 숫자마다 링크가 있다.
4. 접힘 상태는 기억하지 않는다(Q1 A). 화면을 다시 열면 접혀 있다.

### 상태 전이 (자세한 숫자)

| 상태 | 들어오는 길 | 나가는 길 |
|---|---|---|
| collapsed(기본) | 화면 열기 | 머리 클릭·Enter·Space → expanded |
| expanded | 머리 토글 | 머리 토글 → collapsed. 화면을 떠나면 버려짐 |

## 2. 카드 한 규격 (BR118)

- 모든 숫자 카드는 VisualKit `MetricCard` 틀로 그린다: 라벨 → 큰 숫자(+단위) → 보조.
- 큰 숫자 줄은 단어 중간에서 줄바꿈하지 않는다. 안 들어가면 28 → 24 → 20px로 줄이고, 그래도 넘치면 보조가 다음 줄로 간다. 카드 높이는 96~144px이고 내용을 자르지 않는다.
- `HeroMetricCard`는 같은 틀 위에 스파크라인·뜻 줄을 더한다. 일곱 상태(값 없음·로딩 등)는 지금 그대로다.
- 카드를 `Box`로 직접 그리던 곳을 교체한다(BR118.3). 바꾸는 것은 **카드 그리기 부분뿐**이다. 숫자의 뜻, 플러그인 칸 글자(U16 몫), 추적 상태 글자(U20 몫)는 건드리지 않는다.

## 3. 오류와 경계 상황

| 상황 | 결과 |
|---|---|
| `/dashboard` 실패 | 지금 오류 알림 + 다시 시도(바뀌지 않음) |
| 자리 칸을 채우는 단위 없음 | 그 칸은 그리지 않고 머리 개수가 줄어든다(지금 자리 규칙) |
| 긴 값(비용 $1,234,567.89) | 글자 크기 단계 축소 → 보조 다음 줄, 잘림 없음 |
| 200% 확대·900×900 | 카드 단위 줄바꿈(2×2), 가로 넘침 없음 |
| 데이터 적음(조직 1·인텐트 3) | 카드 높이가 규격을 넘지 않고 온보딩 조건 그대로(AC2.2.2) |

## 4. 바뀌는 시험 (BR118.4 — 모두 값·위치만 바꾸고 단언 수 유지, 이유는 코드 요약에)

접힌 내용은 DOM에 남으므로(`ExpandableSection`은 `inert`만 걸음), 첫 화면 단언은 **보이는(visible)** 요소 기준으로 바꾼다. AC2.1.2(비용·의사결정이 첫 화면에 한 번)도 보이는 요소 기준이다.

| 시험 | 지금 쓰임 | 바꾸는 방법 |
|---|---|---|
| `tests/e2e/u14-polish-fixes/polish.spec.ts`(4곳), `u13-cost-report-charts/charts.spec.ts`, `u5-cost/cost.spec.ts`, `u8-reports-analytics/reports.spec.ts`, `u6-governance/governance.spec.ts` | `dashboard-card-orgs` visible을 화면 준비 신호로 씀 | 준비 신호를 `dashboard-summary-line` visible로 바꿈 |
| `tests/e2e/u7-demo/demo.spec.ts`, `tests/u7-demo/web/highlight.test.tsx` | 장면 1 선택자 | `dashboard-summary-line`으로 바꾸고(BR115.4), 강조 요소가 보이는지 단언 추가 |
| `tests/e2e/u12-dashboard-hero/dashboard-hero.spec.ts`, `tests/e2e/u3-hierarchy-people/hierarchy.spec.ts` | `dashboard-card-*-value` 읽기·`-link` 클릭(첫 화면) | "자세한 숫자"를 펼친 뒤 같은 값·같은 링크를 확인 |
| `tests/u12-dashboard-hero/web/dashboard-layout.test.tsx` | hero가 카드 6개보다 앞 배치 단언 | hero → 요약 줄 → 접힌 영역 순서 단언으로 교체 |
| `tests/u5-cost/web/slots.test.tsx` | `dashboard-card-orgs-value` 읽기 | 펼친 상태로 렌더해 같은 값 확인 |
| `tests/u3-hierarchy-people/web/dashboard.test.tsx` | 첫 화면 카드 6개 | 요약 줄 값 + 펼친 영역 카드 값으로 이동 |

위 표에 없는 파일에서 `dashboard-card-*`를 쓰는 곳이 코드 생성 중 더 나오면 같은 세 방법 중 하나로 옮기고 코드 요약 표에 더한다.

## Assumptions & Open Questions

- 첫 검토(NOT-READY, Major 3·Minor 2) 반영: 시연 장면 1은 가정 대신 규칙으로 정했다(BR115.4 — 강조 대상을 첫 화면의 `dashboard-summary-line`으로 바꿈; `querySelector`는 접힌 `inert` 요소도 찾으므로 "못 찾으면"은 발동하지 않는 조건이었다). 바뀌는 시험을 표로 확정했다(4절). 카드 교체 목록을 실제 코드 상태로 바로잡았다(frontend-components.md — NumberSlots·CostSlots는 이미 MetricCard, 직접 그리는 곳은 IntentCostSlot 하나 + key-label 카드 모양 셋, CostPage의 key-label은 절 제목이라 제외). 합격선은 온보딩 없는 샘플 모드 기준(BR115.5), 글자 크기 맞춤은 CSS 전용(BR118.1), `ExpandableSection` 묶음 영향은 코드 생성 확인 항목.
- [assumption] AC3.1.3의 측정 시험은 대시보드(접힌 영역 포함)·인텐트 요약·비용·보고 화면을 돈다. 프로젝트·팀 상세의 카드는 이미 MetricCard 자리(NumberSlots·CostSlots)라 같은 규격이 저절로 적용되고, 측정은 위 네 화면으로 충분하다. 공용 카드 하나만 쓰도록 막는 린트·검사 규칙은 NFR 단계(U18의 NFR Requirements)에서 정한다.
