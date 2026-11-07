# 논리 구성 — U18 숫자 카드·대시보드 재배치

> 입력: 이 단위의 `nfr-requirements/`, `functional-design/frontend-components.md`, `inception/domain-design/components.md`(VisualKit·HierarchyScreens), C37.
>
> 화면 전용 단위라 "논리 구성"은 바뀌는 화면 부품과 실패 격리의 지도다. 새 서버 구성 요소·배포 단위는 없다.

## 부품 지도

| 부품 | 파일 | 이 단위가 하는 일 | 실패 격리 |
|---|---|---|---|
| VisualKit MetricCard | `src/web/app-shell/visual/MetricCard.tsx`, `visual-kit.css` | `unit` prop 추가(C37), 래퍼 `.atlas-metric-box` 컨테이너, 단계 축소 CSS. **`testids.root`는 지금처럼 안쪽 `.atlas-metric`에 남는다** — 래퍼는 test id가 없어 기존 시험 선택자가 깨지지 않는다(검토 m5) | 값 없음은 부르는 쪽이 "—" 전달(기존 규칙) |
| VisualKit HeroMetricCard | `src/web/app-shell/visual/HeroMetricCard.tsx` | 라벨·값·보조를 MetricCard 합성으로 교체(BR118.2), 일곱 상태 동작 유지 | 일곱 상태(로딩·값 없음·부분)는 기존 그대로 |
| DashboardPage | `src/web/u3-hierarchy-people/Dashboard.tsx` | 배치 순서 교체(BR115.1), Cards 그리드 제거 | `/dashboard` 실패 → 기존 오류 알림 + 다시 시도(불변) |
| SummaryLine (새) | `src/web/u3-hierarchy-people/SummaryLine.tsx` | 수 요약 한 줄 + `조직 탐색 →`(BR117.1), `u3.dashboard.summary.*` ko·en | 입력은 이미 받은 `DashboardCounts`뿐 — 자체 실패 모드 없음 |
| DetailedNumbers (새) | `src/web/u3-hierarchy-people/DetailedNumbers.tsx` | 접힌 영역(BR116): 카드 6 + 자리 칸 3, `useState` 접힘 기본, 머리 개수 | 자리 칸 하나 실패 → 그 칸만 빠지고 머리 개수 감소(기존 자리 규칙), 나머지 카드 정상 — NFR9.182가 단언 |
| 카드 교체 4곳 | `u5-cost/IntentCostSlot.tsx`, `u6-governance/slots/GovernanceSlots.tsx`, `u9-traceability/TraceSummaryLine.tsx`, `u8-reports-analytics/TrendLine.tsx` | 카드 그리기 부분만 MetricCard로(BR118.3). **자리 분류(검토 m5)**: IntentCostSlot(인텐트 요약 카드 영역)·GovernanceSlots(거버넌스 자리 격자)는 폭이 밖에서 정해지는 자리, TraceSummaryLine·TrendLine은 줄 안 배치라 래퍼에 `min-inline-size: W(20)` 바닥을 깐다. 분류는 코드 생성에서 실제 배치로 확인해 코드 요약 표에 적는다 | 각 파일의 실패 상태 분기(기존) 유지 |
| unit prop 적용 | `u4-decisions-time/slots/NumberSlots.tsx`, `u5-cost/slots/CostSlots.tsx` | 단위 있는 값에 `unit` 전달만 | 실패 분기 불변 |
| 시연 장면 1 | `src/web/u7-demo/scenes.ts` | 선택자만 `dashboard-summary-line`(BR115.4) | — |
| ESLint 규칙 | `eslint.config.js`(기존 src/web 블록) | value-large 금지 + visual 예외(NFR9.181) | 자체 시험이 작동 확인 |

## 공유 자원과 파급 범위

- **`visual-kit.css`**: 모든 화면이 공유 — 단계 축소 규칙은 `.atlas-metric` 범위로 한정해 다른 부품에 새지 않게 한다.
- **`Dashboard.tsx`**: U21(좁은 화면 다듬기)이 이어서 고친다 — U18이 남긴 배치가 U21의 기준(계약 없음, 파일 이어 고치기).
- **i18n 사전(`messages.ts`)**: 키 추가만(`u3.dashboard.summary.*`, `u3.dashboard.detailed.*`), 기존 키 불변 — 진입 묶음 gzip에 포함(NFR10.181).
- **시험 이동 파급**: 기능 명세 4절 표의 파일들(U3·U5·U6·U7·U8·U12·U13·U14 시험) — 값·위치만 바꾸고 단언 수 유지, 전후 수를 코드 요약 표에 기록(NFR7.181).

## 시험 구성 (NFR9.182·183)

- `tests/u18-metric-cards-dashboard/web/` — MetricCard·HeroMetricCard 구조, 배치 순서, 요약 줄, 접힌 영역, 교체 4곳, storage 불변, 정적 검사(측정 훅 부재), 린트 자체 시험.
- `tests/e2e/u18-metric-cards-dashboard/` — 합격선(1600×1000·900×900), 키보드, 장면 1, AC3.1.3 측정(NFR1.184), axe 라이트·다크 × 접힘·펼침.
- `vitest.config.ts`: 프로젝트 목록에 web 폴더 추가, `PATH_TARGETS`에 `src/web/app-shell/visual/MetricCard.tsx` [u18-metric-cards-dashboard] 추가(24→25).

## Assumptions & Open Questions

- [assumption] SummaryLine·DetailedNumbers를 별도 파일로 두는 것은 Dashboard.tsx 비대화를 막고 시험 대상을 좁히기 위함이다. 자리 칸 소유(`SLOT_OWNERS`)는 바뀌지 않는다.
