# 화면 부품 — U18 숫자 카드·대시보드 재배치

> 입력: 이 단계의 `functional-spec.md`, `rules.md`(BR115~BR118), `inception/refined-mockups/{mockups.md 0절·2절, interaction-spec.md MetricCard, design-system-mapping.md 3절}`, `inception/contract-design/contract-summary.md`(C37), 지금 코드 `src/web/app-shell/visual/{MetricCard.tsx, HeroMetricCard.tsx, visual.css}`, `src/web/u3-hierarchy-people/{Dashboard.tsx, slots.tsx}`.

## MetricCard (고침, VisualKit)

| 항목 | 내용 |
|---|---|
| props(기존 유지) | `label`, `value`, `secondary?`, `href?`, `onFollow?`, `testids?` |
| props(추가, C37) | `unit?: string` — 큰 숫자 옆에 0.6em 크기로 붙음 |
| 구조 | 라벨 줄(링크 선택) → 값 줄(`atlas-number`, tabular-nums, `white-space: nowrap`) → 보조 줄 |
| 맞춤 | 값 줄이 칸 폭을 넘으면 글자 크기를 28 → 24 → 20px로 단계 축소. 그래도 넘치면 보조를 다음 줄로. 높이 96~144px, `overflow` 자름 없음(BR118.1) |
| 상태 | 값 없음은 부르는 쪽이 "—"를 넘긴다(지금 방식). 로딩은 공용 Skeleton(card) 그대로 |
| 접근성 | 라벨·값·보조가 한 영역에서 읽히고, 링크는 라벨에만. 색만으로 뜻 없음 |

## HeroMetricCard (고침, VisualKit)

- 라벨·값·보조 세 줄을 MetricCard와 같은 틀·크기로 그린다(BR118.2). 스파크라인(8주)과 뜻 줄은 그 아래다.
- 일곱 상태(로딩, 값 없음, 부분 등)는 지금 그대로다.
- 사람 차례 카드의 보조는 "대기 68.6 h · 경과 271.0 h" 꼴이다(U8이 채우는 값, 모양만 이 규격).

## DashboardPage (고침, web-u3)

| 블록 | 내용 |
|---|---|
| 순서 | 제목 → Onboarding(조건 그대로) → `NumberSlot dashboard.hero` → SummaryLine → (최근 결정 · 조직 표) → DetailedNumbers(BR115.1) |
| 지운 것 | 첫 화면의 `Cards` 그리드(카드 6 + 채워진 자리 칸). 접힌 영역으로 옮김(BR115.2) |

## SummaryLine (새, web-u3)

| 항목 | 내용 |
|---|---|
| 내용 | `조직 n · 프로젝트 n · 팀 n · 인텐트 n · 진행 중 n · 미분류 n` + `조직 탐색 →` 링크(`/explore`) |
| 데이터 | 지금 `DashboardCounts` 그대로(요청 추가 없음) |
| 모양 | 글자 한 줄(카드 아님), 숫자는 tabular-nums. 900px에서 줄바꿈 허용(단어 단위) |
| test id | `dashboard-summary-line` |
| 문구 | ko·en 둘 다(`u3.dashboard.summary.*`) |

## DetailedNumbers (새, web-u3)

| 항목 | 내용 |
|---|---|
| 틀 | Cloudscape `ExpandableSection`, 머리 `자세한 숫자 (<개수>)` |
| 내용 | 지난 카드 6개(`cardsOf` 그대로, test id·href 유지) + 채워진 자리 칸(`dashboard.card.cost`·`dashboard.card.elapsed`·`dashboard.card.decisions`), 4열 그리드(900px에서 2열) |
| 각주 | 비용 카드 아래 `* 추정 단가 기준`(지금 비용 각주 문구 재사용) |
| 상태 | 늘 접힘으로 시작(BR116.2), 머리는 버튼이고 `aria-expanded` |
| test id | `dashboard-detailed-numbers` |

## 화면별 카드 목록 (BR118.3 — 지금 상태와 바꾸는 부분)

| 파일 | 지금 상태 | 이번에 하는 일 | 안 바꾸는 것 |
|---|---|---|---|
| `src/web/u5-cost/IntentCostSlot.tsx` | `awsui-value-large` 직접 그림(남은 유일한 큰 숫자 직접 그림) | MetricCard로 교체 | 값·요청 |
| `src/web/u6-governance/slots/GovernanceSlots.tsx` | `awsui-key-label` 직접 카드 모양 | 카드 모양 부분 → MetricCard | 플러그인 칸 글자(U16 몫) |
| `src/web/u9-traceability/TraceSummaryLine.tsx` | `awsui-key-label` 직접 카드 모양 | 카드 모양 부분 → MetricCard | 추적 숫자·상태 글자(U20 몫) |
| `src/web/u8-reports-analytics/TrendLine.tsx` | `awsui-key-label` 직접 카드 모양 | 카드 모양 부분 → MetricCard | 증감 값·화살표 뜻 |
| `src/web/u4-decisions-time/slots/NumberSlots.tsx` | 이미 MetricCard(U14) | 단위가 있는 값에 `unit` prop만 | 값·문구 |
| `src/web/u5-cost/slots/CostSlots.tsx` | 이미 MetricCard(U14) | `unit` prop만(해당 시) | 값·요청 |
| `src/web/u5-cost/CostPage.tsx` | `awsui-key-label`은 **절 제목(h2)** | 대상 아님(숫자 카드가 아님) | — |
| 프로젝트·팀 상세 카드 | MetricCard 자리(NumberSlots·CostSlots)로 이미 그려짐 | 규격이 저절로 적용 | — |

- AC3.1.3 측정 시험이 도는 화면: 대시보드(접힌 영역 포함), 인텐트 요약, 비용, 보고.
- "공용 카드 하나만" 강제(직접 그리기 금지)는 NFR 단계에서 린트 규칙 또는 검사 시험으로 정한다.

## Assumptions & Open Questions

- 글자 크기 단계 축소는 CSS 전용이다(카드 폭 컨테이너 쿼리, 28→24→20px). 측정 훅·리사이즈 관찰자는 쓰지 않는다(BR118.1, NFR10). `ExpandableSection`이 진입 묶음 한도 안에 드는지는 코드 생성의 확인 항목이다.
