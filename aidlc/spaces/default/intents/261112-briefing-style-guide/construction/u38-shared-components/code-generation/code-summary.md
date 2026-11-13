# 코드 요약 — u38-shared-components

> 입력: `code-generation-plan.md`(요청자 승인), `unit-test-instructions.md`, 기능 설계(`rules.md` BR381~BR387, `functional-spec.md` 3·4·8절, `frontend-components.md`), NFR 설계(`security-design.md` 2·4절, `performance-design.md`, `logical-components.md`), 인프라 설계 `cicd-pipeline.md` 2절, `inception/contract-design/contract-summary.md`(C61).
> 방법은 test-after다. 층마다(순수 로직 → 색·배지 → 페이지 틀 → 히어로·스파크라인 → 표 → 토글 → e2e) 먼저 구현하고, 같은 작업 단위 안에서 그 층의 시험을 쓰고 돌렸다. 다만 진입 측정 2(문구 전)를 재려고, 문구를 뺀 부품·화면 코드를 먼저 모두 넣은 뒤 측정 2를 재고 문구를 넣었다(편차 1).

## 1. 만든 것

| 층 | 파일 | 내용 |
|---|---|---|
| 순수 로직 | `visual/delta-format.ts`, 새 `visual/table-cells.ts`, 새 `visual/gauge-text.ts` | 부호 없는 표기("12%", "2.3"), 크게 규칙(`BIG_CHANGE_PCT = 1000`, 반올림한 절댓값 기준, `stateKey` bigUp/bigDown, `exactText` "+5285%", %p 제외). `EMPTY_CELL = '—'`, `cellText`, `isEmptyCell`, `isNumberValue`. `gaugeText` "n/m · p%", `gaugePercent`(round), `gaugeAria`(분모 0이면 null) |
| 색 | `visual/semantic-colors.css`, `visual/theme-values.ts`, `visual/colors.ts` | 판 22개 + 판 글자 11개를 `:root`·`body.awsui-dark-mode` 두 블록에 같은 순서로(맨 뒤). `TINT_MEANINGS`·`TINT_COLORS`·`TINT_TEXT_COLORS`·`TINT_THEME_VALUES`(시험 전용 파일). `colors.ts`에 `TINT_TEXT_OWN`(11개), `semanticColor(m).tint`·`.tintText`, `hasFillText` |
| 배지·칩 | `DecisionKindBadge`, `StatusBadge`(`weight`), 새 `TintedBadge`, `DeltaChip`, `visual-kit.css` | R·D만 채움, 나머지 엷음(테두리 없음, `trace.cannot-judge`만 1px 점선). `weight="filled"`는 채움 글자 색이 있는 의미만, 없으면 엷음. 칩은 엷음, 크게면 상태 말이 보이고 Popover에 정확한 값 줄 → 메모 줄 |
| 페이지 틀 | `ShellLayout.tsx`(`CONTENT_MAX_WIDTH = 1440` 기본값), 새 `PageHeader.tsx`, 15개 화면 | 대시보드 `DASHBOARD_MAX_WIDTH` 삭제. 화면 15곳이 `PageHeader`(h1·설명·행동). 설정 이동 경로 `대시보드 › 설정`. 조직 탐색에 페이지 h1, 표 머리 h2, 트리 제목 h2 태그(모양 h3). 프로젝트 상세·인텐트 상세 h1을 컨테이너 밖으로. 인텐트 목록·추적·문서는 `PageHeader` → `full-page` 표(머리 h2). 추적 쌓기 `size="l"` |
| 히어로·스파크라인 | `HeroMetricCard`, `MetricCard`(`hero`), `Sparkline`, `visual-kit.css` | 히어로 틀 `.atlas-metric--hero`(136px 고정 flex 열, 라벨 small 굵게, 보조 한 줄 말줄임, 스파크라인 맨 아래). 의미 줄은 시각 숨김 + `aria-describedby`. 불러오는 중·오류도 같은 틀. 스파크라인 두 겹(선 viewBox 겹 + viewBox 없는 점 겹, `cx="%"`·`cy="px"`), `data-last`, `tabIndex=0`과 2px 포커스 테두리, `max-width` 삭제, `focusable` 속성(편차 4) |
| 표 | 새 `visual/NumberCell.tsx`(`NumberCell`·`NumberHeader`·`EmptyCell`·`cellNode`·`numberCell`·`numberColumn`), 새 `visual/GaugeCell.tsx`, 4절 표의 사용처 | 숫자 열 오른쪽 정렬·`tabular-nums`, 빈 칸 "—" + 시각 숨김 "값 없음", 추적 목록 한 줄에 한 번 이유(`rowReason`), 도입 전 배지 엷은 `trace.deferred`, NFR Met은 한 줄 `GaugeCell`(이름 있는 meter), 첫 열 고정(인텐트 목록·조직 탐색 1, 추적·비용 순위 2), 조직 탐색 `wrapLines` + 다른 열 최소 폭 |
| 배지 사용처 | `PeoplePage`(출처·봇), `SettingsPage`(샘플), `SelfRepoBadge`, `Evidence.tsx` | Cloudscape 채움 `Badge` → `TintedBadge`(중립). 출처 문구 괄호 삭제 |
| 토글 | 새 `visual/TableViewToggle.tsx` | `Button variant="inline-link"`, 글자 전환(aria-pressed 없음), `nativeButtonAttributes`의 `aria-controls`, 바뀐 뒤 `aria-live="polite"` 한 줄. 화면에는 걸지 않음(U39~U42) |
| 문구 | `visual/messages.ts`와 u1·u2·u3·u4·u6 `messages.ts` | 새 설명 8쌍, `u2.crumb.dashboard`, `u3.intents.listHeader`("목록"), `u6.documents.listHeader`(편차 3), 크게 둘·정확한 값·"값 없음"·토글 넷 |
| 설정 | `vitest.config.ts` | include 두 줄, PATH_TARGETS 55 → 57(`table-cells.ts`, `gauge-text.ts`, 소유 u38) |

새 의존 없음(`package.json` 그대로). ESLint 경계 메시지 47개 그대로. U37 정적 스타일 시험 0건, 허용 목록 빈 배열 그대로.

## 2. 결정과 편차

1. **진입 측정 2를 재는 순서.** 계획은 "Step 4·10 뒤"였다. 설명 8쌍은 Step 6 문구라, 문구를 뺀 상태를 재려고 Step 4·6·8·10·12의 코드(문구 키만 참조)를 먼저 넣고 측정 2를 잰 뒤 문구를 넣었다. 각 층의 시험은 그 층의 구현 뒤에 같은 작업 단위 안에서 썼다.
2. **인텐트 상세의 머리.** `PageHeader`를 `IntentDetailPage`가 아니라 u1 `IntentDetailHeader` 안(`intent-detail-header` 감싸개 안, 키-값 컨테이너 위·밖)에 그렸다(`pageDescription` 속성). 기존 e2e 넷과 단위 시험 하나가 이 testid로 인텐트 이름을 읽기 때문이다. 조직 탐색 분할 패널의 머리는 그대로다(속성 없음).
3. **문서 표 머리 문구 하나를 더했다.** 문서 화면의 `full-page` 표에 h2 머리가 필요한데 기존 문구가 없어 `u6.documents.listHeader`("문서 목록"/"Document list")를 더했다. 추적 표 머리는 기존 `u9.list.table`을 썼다.
4. **스파크라인 `focusable` 속성.** 보고 추세 줄(U13 `TrendLine`)은 스파크라인을 자기 이름 있는 `role="img"` 안의 `aria-hidden` 감싸개에 넣는다. 거기서 `tabIndex=0`이면 axe `aria-hidden-focus`(serious)다. 그래서 `focusable={false}`를 받으면 포커스를 받지 않게 했고, `TrendLine`만 넘긴다. 히어로 카드는 그대로 포커스를 받는다.
5. **조직 탐색 트리 제목.** 페이지 h1이 생기면서 트리 제목 h3가 heading-order(moderate) 위반이 됐다. `headingTagOverride="h2"`로 태그만 h2로 했고 모양은 h3 그대로다.
6. **사람 화면 출처 글자.** 메시지에서 괄호를 뺐고(배지), 같은 메시지를 쓰는 근거 글자(`attributionLabel`)는 괄호를 코드에서 붙여 "Ann (git)" 그대로다.
7. **`numberColumn` 도우미.** 보고 탭처럼 숫자 열이 많은 표는 열 정의를 `numberColumn({...})`으로 감쌌다(머리 `NumberHeader`, 칸 `NumberCell`, 빈 값은 `EmptyCell`). U3 표의 슬롯 열(경과·비용·참여자)은 `useSlotColumns`가 같은 방식으로 감싼다.
8. **u18 e2e 라벨 규칙.** "화면마다 라벨 모양 하나"는 히어로 카드의 새 라벨(12/16 굵게, AC6.2.1) 때문에 "카드 종류(히어로/그 밖)마다 하나"로 읽게 바꿨다. 검사 수는 그대로다.
9. 진입 증가가 +2,500B를 넘어 구간 규칙을 따랐다(3절). 판 22개는 모두 화면이 쓰고(추적·판정 배지 14, 종류 4, 칩 3, 중립 1), 두 모드 값이 같은 판·판 글자 변수가 없어 지울 것이 없었다. +3,500B 안이라 진행했다.

## 3. 측정

### 진입 묶음(gzip, 판정은 Node 22)

| 지점 | Node 26 | Node 22 | 증가(Node 22) |
|---|---|---|---|
| 1. 고치기 전(U32 뒤) | 701,540B | 702,031B | — |
| 2. 판 변수·부품·화면만(문구 전) | 703,494B | 704,028B | +1,997B |
| 3. 다 넣은 뒤 | 704,136B | 704,790B | **+2,759B** |

- 문구 몫(2 → 3)은 Node 22 +762B(Node 26 +642B)다. 어림 800B 안이다. 목표를 넘긴 쪽은 판·부품·화면 몫(+1,997B, 어림 1,600B)이다. 판 66선언(두 블록)과 새 부품 여섯, 표 사용처 28곳의 감싸개가 크다.
- 구간 규칙: +2,500B 초과 → (1) 쓰지 않는 의미의 판 변수: 없음, (2) 두 모드 같은 값의 다크 덮어쓰기: 없음 → +3,500B 이하라 진행. 한도 709,610B까지 여유 4,820B(Node 22).
- 진입 금지 문자열 "2 forbidden texts, 0 found". `theme-values.ts`를 가져오는 `src/web` 파일은 지연 청크 report-export의 `export/render.ts` 하나뿐이다(U37부터, 시험이 고정).

### 지연 청크(Node 26 / Node 22)

| 청크 | 전 | 후 | 한도 |
|---|---|---|---|
| delta-chip | 912B / 912B | 1,019B / 1,020B | 4,096B |
| report-charts | 8,478B / 8,472B | 8,590B / 8,586B | 10,905B |
| value-insights | 7,288B / 7,327B | 7,326B / 7,360B | 30,720B |
| empty-states | 2,011B / 2,029B | 2,006B / 2,024B | 4,096B |
| decision-graph | 9,269B | 9,290B / 9,301B | 30,720B |
| anomalies | 3,276B / 3,294B | 3,275B / 3,293B | 16,384B |
| explorer-panel | 2,799B | 2,838B / 2,814B | 30,720B |
| export path(report-export + render) | 131.5KB | 132.0KB / 133.1KB | 150.0KB |

### 히어로 카드 높이(e2e, 샘플 대시보드, `.atlas-metric` 틀)

900·1280·1600px × ko·en 모두 네 장 136/136/136/136px, 넘침(scrollHeight − clientHeight) 0px. U25 가장 긴 값 시험(히어로 "$123,456" + 칩)도 136px 상한 안에서 통과했다. 상한은 올리지 않았다.

### 엷은 판 대비(굳힌 최솟값, 잰 값을 소수 둘째 자리에서 내림)

| 의미 | 라이트 | 다크 |
|---|---|---|
| kind.A / kind.a / kind.RV | 7.19 / 7.15 / 7.09 | 8.01 / 8.03 / 8.02 |
| kind.autonomous, neutral, delta.neutral, trace.not-applicable, trace.cannot-judge, verdict.not-applicable | 4.84 | 5.61 |
| delta.good, trace.linked, trace.partial, verdict.met | 6.16 | 5.04 |
| delta.bad, trace.broken, verdict.not-met | 4.82 | 5.52 |
| trace.deferred, verdict.unverified | 5.36 | 8.92 |
| trace.in-progress | 5.96 | 5.98 |
| trace.unknown, trace.unit-not-found, verdict.unknown | 5.17 | 9.21 |
| 채움 R / D | 11.00 / 11.02 | 14.94 / 14.96 |

가장 낮은 값은 라이트 나쁨 계열 4.82다(설계 값과 같음). 시험(`tint-colors.test.ts`)은 22 × 2 쌍을 부품이 실제로 쓰는 변수(`semanticColor(m).tintText`)로 재고, 굳힌 값과 내림 값이 같은지까지 본다.

### 경로 커버리지(줄)

| 파일 | 실행 | 줄 |
|---|---|---|
| `visual/table-cells.ts` | `npx vitest run --coverage tests/u38-shared-components` | 100% (11/11) |
| `visual/gauge-text.ts` | 같은 실행 | 100% (6/6) |
| `visual/delta-format.ts`(소유 u22) | `npx vitest run --coverage tests/u22-value-kit` | 100% (16/16) |
| `visual/MetricCard.tsx`(소유 u18) | `npx vitest run --coverage tests/u18-metric-cards-dashboard` | 100% (6/6) |

단위 한정 실행에서는 전체 80% 임계값만 실패한다(14.83%·4.26%·11.3%). 시험 실패가 아니다. 전체 실행 줄 커버리지는 97.16%(14,814/15,247)다.

### 검사

- `npm run verify` 끝까지 통과: 린트·형식, 타입, 샘플 감사 기록, 시험 403파일 2,493개(줄 97.16%), e2e 181개, 묶음.
- 기준선: 시험 줄 97.14%(14,742/15,175)로 U32 기록과 같았고, e2e 172개, Node 22 702,031B였다. 기준선 시험 수 줄은 내 출력 자르기 때문에 남지 않았다(`tail` 범위 밖). 커버리지 분자·분모가 U32 기록과 같아 같은 시험 집합으로 본다.
- 새 시험: 단위·통합 68개(server 20, web 48), e2e 9개(명세 1).

## 4. 기존 시험의 바뀐 기대값(단언 수 전 → 후)

모두 기대값만 바꿨다. u22·u18 두 파일은 새 분기의 기대값을 더해 늘었다.

| 파일 | expect( | 바뀐 것과 이유 |
|---|---|---|
| tests/u10-visual-kit/server/vitest-config.test.ts | 84 → 84 | PATH_TARGETS 55 → 57 |
| tests/u10-visual-kit/server/semantic-colors.test.ts | 37 → 37 | 선언 목록에 `TINT_THEME_VALUES`, `semanticColor`에 `tint`·`tintText` |
| tests/u10-visual-kit/web/decision-kind-badge.test.tsx | 10 → 10 | A·자동이 엷음(판 + 판 글자, 테두리 없음), 채움 D의 스타일 수 3 → 2(테두리 색 없음) |
| tests/u10-visual-kit/web/status-badge.test.tsx | 14 → 14 | 엷음 스타일 |
| tests/u22-value-kit/web/delta-format.test.ts | 54 → 77 | 부호 없는 표기, 크게 규칙 6개 시험 더함(999.4, 999.5, 1000, 5285, −1000, %p 2000, exactText) |
| tests/u22-value-kit/web/DeltaChip.test.tsx | 46 → 46 | 부호 없는 표기, 엷은 칩 스타일 |
| tests/u18-metric-cards-dashboard/web/metric-card.test.tsx | 40 → 54 | 히어로 틀 분기 시험 4개 더함 |
| tests/u18-metric-cards-dashboard/web/card-replacements.test.tsx | 24 → 24 | "▲+20%" → "▲20%" |
| tests/u13-cost-report-charts/web/report-charts.test.tsx | 49 → 49 | "▲+20%" → "▲20%" (8절 표 밖) |
| tests/u25-report-chips/web/trend-view.test.ts | 49 → 49 | 부호 없는 표기 (8절 표 밖) |
| tests/u25-report-chips/web/hero-slot.test.tsx | 29 → 29 | 부호 없는 표기 |
| tests/u25-report-chips/web/report-cards.test.tsx | 28 → 28 | 부호 없는 표기, 2685% → "▲크게 늘어남(전주)" |
| tests/u1-walking-skeleton/web/intent-list.test.tsx | 20 → 20 | 빈 칸 "—" → "—값 없음"(시각 숨김 글자) |
| tests/u3-hierarchy-people/web/people.test.tsx | 21 → 21 | 사람 표 출처 배지 "(매핑표)" → "매핑표", "(git)" → "git"(근거 글자는 그대로) |
| tests/u9-traceability/web/trace-list.test.tsx | 21 → 21 | 추적 정보 없음 넷 → "—값 없음" 넷(이유는 이름 옆 배지 하나), ProgressBar → meter `aria-valuenow` 75 |
| tests/u20-trace-chain/web/not-yet-surfaces.test.tsx | 22 → 22 | 아직 추적 전 셋 + 빈 칸 → "—값 없음" 넷, 추적 정보 없음 넷 → "—값 없음" 넷 |
| tests/u26-trace-before/web/trace-list-row.test.tsx | 34 → 34 | progressbar → meter, 두 상태 빈 칸 "—값 없음" |
| tests/u26-trace-before/web/unknown-fallback.test.tsx | 15 → 15 | progressbar → meter |
| tests/e2e/u24-value-dashboard/value-dashboard.spec.ts | 53 → 53 | 다른 화면 폭 ≤ 1280 → ≤ 1440 |
| tests/e2e/u25-report-chips/report-chips.spec.ts | 34 → 34 | 히어로 높이 상한 144 → 136, "+2.3%p"·"-3%"·"▲+20%"·"▼-20%" 부호 삭제, en "+2685%" → "Sharply up" |
| tests/e2e/u18-metric-cards-dashboard/dashboard.spec.ts | 44 → 44 | 라벨 모양을 카드 종류마다 비교(편차 8) |
| tests/e2e/u19-explorer-master-detail/explorer.spec.ts | 52 → 52 | 인텐트 목록 머리 h1 → h2 선택자 |
| tests/e2e/u20-trace-chain/trace.spec.ts | 36 → 36 | 아직 추적 전 끊김 칸 "" → "—값 없음" |

8절 표의 나머지 파일(폭·이동 경로·머리·h1 줄의 단위 시험 대부분, `trace-tab`, `kind-badge`, `feed-group-row`, `icons`, `meaning-colors`, `hero-metric-card`, `hero-slot`(u12), `trace-gauge`, 다른 표 줄의 단위 시험, u1·u3·u9·u21·u26·u28 e2e)은 기대값 변경 없이 통과했다. `tests/u4-decisions-time/web/helpers.ts`는 단언이 없다(0).

## 5. `<Table` 대조

`grep -rn "<Table" src/web`는 29곳이고 `functional-spec.md` 4절 표와 같다(ShareBars 한 줄이 두 사용처, 히트맵은 HTML 표). 표에 없던 곳은 없다. 적용한 변형: full-page 셋(인텐트 목록, 추적, 문서), 나머지 그대로. 첫 열 고정: 인텐트 목록·조직 탐색 `first: 1`, 추적·비용 순위 `first: 2`.

## 5-1. 자문 검토(READY, Minor 5) 뒤 덧붙인 기록

코드는 바꾸지 않았다. 다섯 가지를 적어 둔다.

- **게이지 막대 대비**: 라이트에서 채움(`--atlas-g-trace-linked`)과 트랙(`--atlas-tint-neutral`)의 대비는 2.63:1이다(채움 대 흰 배경은 3.03:1). 막대 옆의 글자 "n/m · p%"와 meter 값이 뜻을 함께 전하므로, 막대는 그래픽 3:1의 대상이 아니라고 본다. 트랙 색을 바꿀지는 Build and Test 캡처 때 요청자와 확인한다.
- **쓰지 않는 도우미 둘**: `table-cells.ts`의 `cellText`·`isNumberValue`는 이 단위의 화면 코드에서는 쓰지 않는다. 뒤 화면 단위(U39~U42)가 표를 고칠 때 쓴다. 쓰지 않으면 정리 인텐트에서 지운다.
- **상세 화면 세 곳의 h1**: 인텐트·프로젝트·팀 상세는 제목이 기록에서 온 이름이라, 데이터가 오기 전에는 h1이 없다. 이전 동작과 같고, BR381.2의 예외로 적어 둔다. 시험 S9는 목록 두 화면만 본다.
- **편차 4의 예외**: 보고 추세 줄 스파크라인(`focusable={false}`)은 키보드로 숨은 점을 볼 수 없다. 접근 이름에는 모든 주의 값이 들어 있다. BR386.2의 예외로 적고, Build and Test 캡처 때 요청자에게 확인한다.
- **진입 바이트와 `wrapLines`**:
  - 종류 A·a·RV의 판 글자 변수 6선언은 그래픽 변수와 같은 hex를 한 번 더 적은 것이다. 설계(security-design 2절)가 별도 변수로 정했고, 시험이 두 값이 같은지 지킨다. 뒤 단위에서 진입 여유가 모자라면 이 6선언을 먼저 줄인다.
  - `wrapLines`는 Cloudscape에서 표 전체에 거는 속성이라, 조직 탐색 표 전체에 걸었다(편차 10).

## 6. 범위 밖(뒤 단위)

- TableViewToggle을 다섯 자리(간트, 일별 비용, 히트맵, 의사결정 그래프, 히어로)와 도넛에 거는 일: U39~U42
- 인텐트 상세의 가로 단계 띠: U40
- 보고 내보내기 버튼 위치: U41
- 기여 배지: U42
- 절감 "(추정)" 배지: U39
- 특이점·거버넌스 심각도 배지(두 무게 표 밖, Build and Test 캡처 때 요청자 확인)
- 상태 의미의 채움 글자 변수(`--atlas-fill-text-*`): 채움 상태를 처음 그리는 단위
- 사용되지 않게 된 `u8.org.none` 문구는 남겨 두었다(지우는 일은 정리 인텐트)
