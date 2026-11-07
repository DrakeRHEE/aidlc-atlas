# 코드 요약 — U18 숫자 카드·대시보드 재배치

> 입력: `code-generation-plan.md`(Step 1~16), `functional-design/`(BR115~BR118), `nfr-requirements/`(NFR1.181~NFR9.183), `nfr-design/`. 전체 검증 결과는 아래 "검증" 절.

## 무엇을 만들었나

- **카드 한 규격(층 1)**: `MetricCard`에 선택 prop `unit`(값 옆 0.6em, 글자 자식만)을 더하고, 루트를 `.atlas-metric-box`(CSS 컨테이너)로 감쌌다. `testids.root`는 안쪽 `.atlas-metric`에 그대로라 기존 선택자가 깨지지 않는다. 값 줄은 28px 기본, `@container` 두 단계로 24px·20px(아래 도출 근거). 측정 훅·크기 관찰자·resize 리스너 없음(정적 검사 + spy 시험). `HeroMetricCard`는 U14부터 이미 MetricCard 합성이라, 죽은 `.atlas-hero__value` CSS 제거와 BR118.2 소유 주석만 더했다.
- **대시보드 재배치(층 2)**: 순서 = 제목 → 온보딩(조건 그대로, 지표 위) → hero → 수 요약 줄(`SummaryLine`, `dashboard-summary-line`) → (최근 결정 · 조직 표, 넓은 화면 2열) → 접힌 "자세한 숫자"(`DetailedNumbers`, `dashboard-detailed-numbers`). 첫 화면의 `Cards` 그리드 제거(BR115.2). 접힘 상태는 `useState(false)` 하나(controlled ExpandableSection) — URL·storage·cookie에 쓰지 않음. 머리 개수 = 카드 6 + 채워진 자리 수(빈 자리는 그리지 않음). `SLOT_OWNERS` 불변. 문구 `u3.dashboard.summary.*`·`u3.dashboard.detailed.header` ko·en.
- **카드 교체(층 3)**: 아래 교체 표. ESLint `no-restricted-syntax`로 `awsui-value-large` 리터럴을 `src/web/`에서 금지(visual 전용 블록 예외), 실제 설정을 읽는 `ESLint` 클래스 자체 시험.
- **시연·시험 이동(층 4)**: 장면 1 선택자 → `dashboard-summary-line`(값만). 기능 명세 4절 표대로 기존 시험 이동(아래 단언 수 표).
- **끝-끝(층 5)**: 합격선(1600×1000·900×900), 키보드(Enter·Space·`aria-expanded`·링크 도달), 장면 1 강조 보임, AC3.1.3 네 화면 측정 + 경계 폭 탐침, axe 라이트·다크 × 접힘·펼침 0건(등급 무관).

## 문턱값 도출 (performance-design 1절, 검토 M1)

- 실측: chromium(Open Sans bold 700, `tabular-nums`, 앱 실제 스타일시트)에서 최장 합격 값 `$1,234,567.89`(13자)의 폭 = **184.06px(28px) / 157.77px(24px) / 131.47px(20px)**. 설계의 0.62em/자 추정(W(28)≈250)보다 실제 자폭이 좁아 도출식대로 실측값을 썼다.
- 카드 가로 안쪽 여백 = 0(래퍼 → 값 줄 사이 여백 없음). 상수는 올림 + 1px 플랫폼 허용 오차: **W(28)=186, W(24)=159, W(20)=133**.
- CSS(`visual-kit.css`): `@container (max-width: 185px)` → 24px, `@container (max-width: 158px)` → 20px, 래퍼 `min-inline-size: 133px`(폭이 W(20) 아래로 갈 수 있는 모든 배치의 바닥 — 기본 적용).
- 끝-끝 탐침: 폭 400→28px, 185(W(28)−1)→24px, 158(W(24)−1)→20px, 133(W(20))→20px·잘림 없음. 모두 통과.
- 값 줄에 `font-weight: 700`을 CSS로 명시해 측정 기준과 렌더가 같게 했다.

## 교체 표 (BR118.3) — 자리 분류 포함

| 파일 | 바꾼 것 | 자리 분류 / min-inline-size | 안 바꾼 것 |
|---|---|---|---|
| `src/web/u5-cost/IntentCostSlot.tsx` | 마지막 `awsui-value-large` 직접 그림 제거. 이 슬롯은 SummaryTab(U11)의 MetricCard value 안에서 그려지므로, 안쪽 큰 숫자 변형을 걷어내 **바깥 MetricCard 틀 하나**로 그린다(MetricCard 중첩 없음 — 해석은 diary 참조) | 인텐트 요약 카드 영역(격자 칸, 폭 외부 결정). 바닥은 기본 133px | 값·요청·test id(`u5-slot-intent-detail*`) |
| `src/web/u6-governance/slots/GovernanceSlots.tsx` | `ProjectPlugins`·`ProjectVersions`의 key-label 카드 모양 → `MetricCard(label, value=body)` | 프로젝트 요약 격자 칸(폭 외부 결정). 바닥 기본 133px | 플러그인 칸 글자(U16 몫), 실패·대기·카탈로그 없음 분기, test id |
| `src/web/u9-traceability/TraceSummaryLine.tsx` | key-label 카드 모양 → MetricCard. 게이지 줄이 값 줄, `[추적 탭에서 보기]` 링크는 값 아래(children) | 줄 안 배치 → 기본 `min-inline-size: 133px`가 바닥 | 추적 숫자·상태 글자(U20 몫), 실패·없음 분기, test id |
| `src/web/u8-reports-analytics/TrendLine.tsx` | key-label 카드 모양 → MetricCard. 증감 글자(`u8-trend-text`)가 값 줄, 스파크라인·부분 주는 children | 줄 안(3열 text-grid) → 기본 133px 바닥 | 증감 값·화살표 뜻, test id. 실측: 보고 화면에서 넘침 0px, 높이 136px |
| `src/web/u4-decisions-time/slots/NumberSlots.tsx`, `src/web/u5-cost/slots/CostSlots.tsx` | **변경 없음** — 이미 MetricCard(U14). 지금 값들('경과 4.1h (대기 1.6h)', '$6.28*', '의사결정 21 (사람) · AI 리뷰 16')은 단위가 값 문자열에 섞인 합성 문구라, 분리하면 보이는 글자가 바뀐다(BR118.4 위반). "단위 있는 값"에 해당하는 곳 없음 | — | 전부 |
| `src/web/u5-cost/CostPage.tsx` | 대상 아님(key-label은 절 제목) | — | — |

- 13자보다 긴 문장형 값(추세 줄, 추적 요약 줄)은 NFR1.184의 잘림 없음 보장 범위 밖이지만, 실측(1280 뷰포트)에서 넘침 0px로 확인했다. 측정 시험의 (c) 단언은 명세 범위대로 13자 이하 값에 적용된다.

## 바뀐 기존 시험 — 파일별 전후 단언 수 (`expect(` 수, 줄이지 않음)

| 파일 | 전 | 후 | 바꾼 방법 |
|---|---|---|---|
| `tests/e2e/u14-polish-fixes/polish.spec.ts` | 42 | 42 | 준비 신호 4곳 `dashboard-card-orgs` → `dashboard-summary-line`(값만) |
| `tests/e2e/u13-cost-report-charts/charts.spec.ts` | 45 | 47 | 준비 신호 2곳(값만) + 접힌 비용 카드 링크 클릭 전 펼침(`expandDetailed`, aria 단언 +2) |
| `tests/e2e/u5-cost/cost.spec.ts` | 42 | 44 | 준비 신호 1곳(값만) + 비용 카드 링크 클릭·axe의 `/` 화면에서 펼침(aria 단언 +2) |
| `tests/e2e/u8-reports-analytics/reports.spec.ts` | 59 | 59 | 준비 신호 1곳(값만) |
| `tests/e2e/u6-governance/governance.spec.ts` | 52 | 52 | 준비 신호 1곳(값만) |
| `tests/e2e/u7-demo/demo.spec.ts` | 34 | 34 | 장면 1 선택자·준비 신호(값만). 강조 보임 단언은 장면 루프의 기존 `toBeVisible`이 그대로 수행 |
| `tests/u7-demo/web/highlight.test.tsx` | 17 | 18 | 장면 1 선택자(값만) + 강조 대상이 조직 수를 담는지 단언 추가 |
| `tests/e2e/u12-dashboard-hero/dashboard-hero.spec.ts` | 37 | 39 | 접힌 카드 3곳 읽기 전에 펼침(`expandDetailed` 도우미, aria-expanded 단언 +2) |
| `tests/e2e/u3-hierarchy-people/hierarchy.spec.ts` | 55 | 57 | 접힌 카드 읽기·클릭 전 펼침(+2), 탐색 1단계는 요약 줄의 `조직 탐색 →` 링크로(같은 목적지 /explore) |
| `tests/u12-dashboard-hero/web/dashboard-layout.test.tsx` | 17 | 17 | 배치 순서 단언을 "제목→온보딩→hero→요약 줄→조직 표→접힌 영역"으로 교체(비교 4회→5회) |
| `tests/u5-cost/web/slots.test.tsx` | 31 | 31 | 준비 신호를 요약 줄로, 카드 값 읽기는 유지 |
| `tests/u3-hierarchy-people/web/dashboard.test.tsx` | 17 | 19 | 첫 화면 카드 단언 → 요약 줄 값 + 펼친 카드 값(+1), 링크 클릭 전 펼침(aria 단언 +1) |

- 위 표 밖에서 `dashboard-card-*`를 쓰는 파일은 더 없었다(`grep -rln "dashboard-card-" tests/ src/`로 확인; perf 프로젝트의 시험은 `/explore` 기준이라 해당 없음 — NFR1.181의 "준비 신호 이동"은 위 e2e 5파일이 전부).
- 표에 없던 추가 이동 2건(명세 4절의 "코드 생성 중 더 나오면 같은 방법으로" 규칙): `u5-cost/cost.spec.ts`와 `u13-cost-report-charts/charts.spec.ts`가 첫 화면의 비용 자리 카드 링크(`u5-slot-dashboard-link`)를 눌렀는데, 그 카드가 접힌 영역으로 옮겨가 펼친 뒤 누르게 바꿨다(시간 측정은 펼친 뒤 시작 — 측정 뜻 불변). `cost.spec.ts`의 같은 카드 글자 읽기 시험(`toContainText`)은 DOM 내용 단언이라 그대로 통과한다.

## 커버리지·검증

- U18 단독 `npx vitest run tests/u18-metric-cards-dashboard --coverage`: **MetricCard.tsx 줄 100%**(경로 기준 95% 충족, 소유 단위 조건 성립 — owners 확장 불필요). 단독 실행의 전역 80% 오류는 범위 축소 실행의 알려진 산물(모든 단위 공통)로, 전체 실행에서 판정한다.
- U18 시험: web 21 + server 5 = **26개 통과**, 끝-끝 **6개 통과**(측정·탐침·axe 포함).
- 검토 Major 1 반영(검토 뒤 추가): 끝-끝에 "접힘 상태 첫 화면 유일성" 시험 1개 추가(BR115.2·AC2.1.2 — 접힌 카드 6 + 자리 칸 3이 보이지 않음, 보이는 `.atlas-metric`는 hero 안의 것뿐(0건 외부), 펼치면 보임). `npx playwright test tests/e2e/u18-metric-cards-dashboard` 6개 통과로 확인.
- 이동한 시험 묶음: `tests/u3-hierarchy-people tests/u5-cost tests/u7-demo tests/u12-dashboard-hero` = 386개 통과. 영향 e2e 8묶음: 아래 검증 절.
- PATH_TARGETS 24 → 25(`MetricCard.tsx` [u18-metric-cards-dashboard]); `tests/u10-visual-kit/server/vitest-config.test.ts` 기대값 24→25(값만 — U18이 경로 목표 1개를 더해 전체 개수가 늘었다).

## 진입 묶음 (NFR10.181)

- 전: **708,092B** gzip(한도 709,610B, 여유 1,518B) — 이 단위 시작 시 실측.
- 후: **708,633B** gzip — 순증가 **+541B**(남은 여유 977B). 목표였던 0B 이하에는 못 미쳤다: 새 부품 2개(SummaryLine·DetailedNumbers) + ko·en 문구 8쌍 + 단계 축소 CSS가, 직접 그리던 카드 마크업 제거(IntentCostSlot·GovernanceSlots·TraceSummaryLine·Dashboard Cards 그리드)로 다 상쇄되지 않았다. 강제 기준인 한도는 지켰고(한도·CI 배수 불변), 남은 단위(U16·U17·U19~U21)의 여유 계획에 이 숫자를 쓴다. 더 줄이려면 i18n 문구 축약이나 요약 줄 항목 조립 방식 변경이 후보다.
- 산출 CSS `@container` 유지: `dist/web/assets/index-*.css`에 `@container (width<=185px)`·`@container (width<=158px)` 둘 다 존재(빌드 후 확인).

## 서버 불변 (NFR2.181)

- `git diff --name-only`(미추적 포함)에 `src/server/` 경로 0건 — 바뀐 소스는 전부 `src/web/**`, `tests/**`, `vitest.config.ts`, `eslint.config.js`. 새 샘플 데이터 없음(demo/ 변경 없음, NFR4.181).

## 검증 (Step 15)

- `npm run verify` 전체 통과(exit 0): 린트·형식, 타입 검사(서버·웹·루트), 샘플 감사 기록 검사, Vitest **272파일 1,557개 통과**, 커버리지 **줄 96.62%**(기준 80%) + 경로별 95% **25곳** 전부 충족, 끝-끝 **100개 통과**(chromium), `check:bundle` 통과(위 수치).
- U18 단독 커버리지: `MetricCard.tsx` 줄 **100%**(소유 단위 기준 95% 충족 — owners 확장 불필요).

## 알려진 어긋남·리뷰 확인 요청

1. **NFR1.183 정적 검사 범위**: `visual/` 전체 resize 리스너 0 요구와 달리, U14의 `RelativeTime.tsx`가 툴팁 닫기용 리스너를 이미 정당하게 쓴다. 삭제 대신 그 한 파일로 고정(pin)하는 단언으로 좁혔다(새 사용은 실패). `ResizeObserver`는 0건 그대로.
2. **웹 spy 시험**: Cloudscape `Container`(hero 틀, U10부터)가 내부 resize 리스너 1개를 등록한다. MetricCard 단독 0개 단언 + hero는 1개 이하로 고정.
3. **장면 1 강조 이름**: `u7.scene.1.highlight` = "조직 수 카드"는 BR115.4("메시지 그대로")에 따라 유지했지만, 강조 대상이 이제 요약 줄이라 이름과 실물이 어긋난다. 문구 수정이 필요하면 U7 몫인지 판단 요청.
4. **unit prop 미적용**: NumberSlots·CostSlots에 분리 가능한 단위가 없어 두 파일은 바꾸지 않았다(위 교체 표). unit prop 자체는 U18 시험이 확인한다.
