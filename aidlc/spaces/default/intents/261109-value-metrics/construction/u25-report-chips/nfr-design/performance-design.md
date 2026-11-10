# 성능 설계 — u25-report-chips

> 입력: `construction/u25-report-chips/nfr-requirements/performance-requirements.md`(NFR1.251·1.252·1.253·NFR6.251), `construction/u25-report-chips/functional-design/{functional-spec,rules}.md`(BR231.1·231.2·231.6), 기존 코드(server-u8 `value-metrics/index.ts`의 `hero()`·`HeroCacheEntry`·`fromCache`·`computeAll`, `metrics.ts`의 `computeWeeks`·`lastWeekInputs`·`withWeeks`·`toHeroMetrics`, `weeks.ts`의 `heroWeeks`), 실측(`hero-scale.test.ts`: 캐시 없음 계산 108ms, 라우트 131.5ms, 캐시 라우트 10.1ms, 비 10.46).

## 1. 히어로 비교 창 계산 (NFR1.251, BR231.1·231.6)

**기존 구조를 그대로 두 번 쓴다.** `hero(now)`는 지금 `heroWeeks(now)`로 현재 창(8주, 마지막 주는 `now`까지)을 만들고, 캐시가 맞으면 지난 7주 셀·비용을 캐시에서 꺼내 이번 주만 다시 계산한다. 비교 창도 똑같이:

| 단계 | 현재 창(기존) | 비교 창(신설) |
|---|---|---|
| 창 | `heroWeeks(now)` | `heroWeeks(now − 56일)` — 마지막 주는 `now − 56일`까지, 비용은 그 날짜(`lastDay`)까지 |
| 캐시 없음 | `computeWeeks(전체)` + `cost.weekly(8주, lastDay)` | 같은 함수 + `cost.weekly(비교 8주, 비교 lastDay)` |
| 캐시 맞음 | 지난 7주 = 캐시, 이번 주 = `computeWeeks(lastWeek 입력, LAST_WEEK)` + `cost.weekly([이번 주], lastDay)` | 지난 7주 = 캐시(`prevPastWeeks`·`prevPastCents`), 마지막 주 = `computeWeeks(prevLastWeek 입력, LAST_WEEK)` + `cost.weekly([비교 마지막 주], 비교 lastDay)` |
| 값 | `toHeroMetrics(...)` | 같은 `toHeroMetrics(...)` → 지표별 비교 값 |

- 캐시 항목(`HeroCacheEntry`)에 `prevPastWeeks`·`prevPastCents`·`prevLastWeek` 세 칸을 더한다. `prevLastWeek`은 기존 `lastWeekInputs`를 비교 창으로 부른 결과를 **비교 마지막 주의 끝(= 현재 창 첫 주 시작) 이전 기록만 남기도록 한 번 더 거른 것**이다(시작 < 그 시각인 실행, 발생 < 그 시각인 이벤트 — NFR 설계 검토, 코드 생성에서 기준 정정). 비교 시점으로 거르면 안 된다: 같은 캐시 키 동안 비교 시점은 `now`와 함께 움직이므로, 캐시를 만든 순간의 비교 시점으로 거르면 그 뒤 비교 시점 사이에 든 기록이 캐시 맞음 경로에서 빠져 새 계산과 답이 달라진다. 비교 마지막 주의 끝은 같은 키 동안 고정이고, 그 주 안에서 비교 시점 이후의 기록은 `computeWeeks`가 잘라 내므로 답은 새 계산과 같다(`hero-delta-route.test.ts`의 캐시 맞음 재계산 시험). `lastWeekInputs`는 "끝 ≥ 마지막 주 시작"인 실행과 "발생 ≥ 마지막 주 시작"인 이벤트를 다 담아, 그대로 쓰면 비교 창 마지막 주부터 지금까지 약 9주 치가 매 요청 다시 계산된다(값은 주 경계에서 잘려 정확하지만 일이 많다). 거르기는 신설 순수 파일(`hero-delta.ts`)이 하고 `metrics.ts`는 고치지 않는다. 캐시 키(`snapshotId|mappingVersion|이번 주 시작일`)는 그대로 — 같은 키 동안 비교 창의 앞 7주와 마지막 주의 시작이 바뀌지 않는다(이번 주 시작일이 같으면 56일 전 주의 시작일도 같다).
- 비교 창의 마지막 주는 시각에 따라 끝이 움직이므로 현재 창의 이번 주처럼 매 요청 다시 계산한다(BR231.6).
- "지금 − 56일"은 **서버 시간대의 벽시계 기준**으로 정한다 — 비교 시점 = 지금의 현지 날짜에서 56일 뺀 날짜의 같은 현지 시각(같은 요일)이고, 그 시각이 일광 절약 시간 전환으로 없거나 두 번 있으면 비교 마지막 주 안의 가장 가까운 앞 시각으로, 어떤 경우에도 **비교 마지막 주의 끝(다음 월요일 0시) − 1ms를 넘지 않게** 묶는다(NFR 설계 검토). 밀리초나 "월요일 0시 + 경과 밀리초"로 계산하면 길이가 다른 주(167h·169h) 사이에서 비교 시점이 다음 주로 밀려 현재 창 첫 주와 겹칠 수 있기 때문이다. 이 계산은 `hero-delta.ts`의 순수 함수이고, 단위 시험에 일광 절약 시간이 있는 시간대의 전환 주 사례(경과가 비교 주 길이를 넘는 경우 포함)를 넣는다.
- 두 번째 비용 응답(`prevCostAnswer`)의 `snapshotId`도 기존 일치 검사(`snapshot.snapshotId === id && slot... && costAnswer...`)에 넣는다 — 하나라도 다르면 기존 재시도(다섯 번 뒤 409).
- `weeks.ts`·`metrics.ts`의 함수는 **고치지 않고 부른다**(소유 u12 경로 보호 — NFR9.251). 델타 판정·좋은 방향은 신설 순수 파일(`logical-components.md` 1절)에서.
- 비용 증가 요인: `addRuns`는 창과 관계없이 모든 실행을 훑어 사람 대기 구간을 계산하므로, 비교 창 계산은 데이터 분포와 관계없이 그 훑기를 한 번 더 한다 — 캐시 없는 계산은 약 2배(약 220ms, 한도 500ms). 캐시 맞음은 마지막 주 입력 두 벌(비교 쪽은 위 거르기로 비교 마지막 주에 걸친 기록만)이라 이번 주 입력 한 벌 정도가 더해진다 — 정확한 값은 코드 생성의 실측으로 기록한다(한도 200ms).

## 2. 16주 규모 세계 (NFR1.251 측정, NFR 검토)

- 기존 `heroWorld(intents, seed)` 생성기(`tests/u12-dashboard-hero/fixtures/hero-world.ts`)에 **기간 인자 하나**(기본 8주 — 기존 호출·세 시험·`[40_000, 100_000]` 단언은 그대로)를 더하고, 16주로 부르면 같은 설계 규모(2,000 인텐트·4만 실행·10만 이벤트)가 `NOW` 이전 16주에 고르게 펼쳐진다 — 현재 창과 비교 창이 둘 다 차고, 두 번째 비용 응답도 실제 주별 합을 돌려준다.
- **측정 세계의 규모 — 요구 문장 정정(NFR 설계 검토)**: NFR1.251의 첫 문장은 "두 창 **각각에** 설계 규모"라고 적었지만, 설계 규모는 요청자가 승인한 NFR1의 "시연 규모 2,000 인텐트" — **데이터 모드 전체의 크기**다. 창마다 2,000 인텐트를 넣은 세계는 데이터 전체가 4,000 인텐트인 세계라 NFR1 밖이다. 그래서 요구 문장을 "16주에 걸쳐 설계 규모 전체가 두 창에 나뉘어 들어간 세계"로 바로잡고(같은 단계 기록의 정정 — 한도는 그대로), 창 하나의 최대 밀도는 기존 8주 세계(설계 규모 전체가 현재 창에)가 계속 잰다. 두 세계를 합치면 "가장 붐비는 현재 창"과 "두 창이 다 찬 경우"를 둘 다 같은 한도로 잰다. 1절의 이유(모든 실행 훑기)로 캐시 없는 계산 비용은 전체 크기가 좌우하므로, 두 세계 모두 늘어난 훑기를 그대로 잰다.
- 새 시간 시험(`tests/u25-report-chips/server/perf/hero-delta-scale.perf.test.ts` — 가칭)은 16주 세계에서 기존과 같은 네 한도(캐시 없음 계산 500ms·라우트 1초, 캐시 라우트 200ms, 2,000 대 200 비 12배)를 잰다. 측정 방식은 기존 시험 그대로(예열 1회 뒤 다섯 번 중앙값, CI 2배만). **실행 그룹(NFR 설계 검토)**: server 프로젝트에서 빼고 **perf 프로젝트**(`fileParallelism: false`, 다른 프로젝트가 다 끝난 뒤)에 넣는다 — U23 선례(`tests/u23-value-server/server/perf/**`)이고, 계산량이 지금의 두 배인 시간 시험을 바쁜 server 풀 옆에서 돌리지 않기 위해서다(team.md — 흔들리는 시간 시험은 측정을 안정시켜 고친다). 기존 생성기의 기간 인자는 시험 보조 코드라 경로별 기준 대상이 아니다.
- 기존 `hero-scale.test.ts`의 세 시험은 그대로 둔다(같은 한도로 늘어난 계산을 잼 — 지금 자리 그대로).

## 3. 화면 요청 (NFR1.252·1.253)

- HeroSlot은 지금처럼 `useHeroLoad`(데이터 버전당 1회·[다시 시도])만 쓴다 — 칩·지렛대 문구는 같은 응답에서 나오므로 새 요청이 없다. web-u8의 jsdom 시험이 `/value/insights` 요청 0회를 단언한다.
- 보고 추이는 `useChartRequest` 그대로 — 좋은 방향은 서버가 응답을 만들 때 상수 표로 붙인다(새 계산 없음).

## 4. 묶음 (NFR10.251)

**전제 정정(NFR 설계 검토)**: `DeltaChip`·`delta-format`은 지금 visual-kit 밖 어디에서도 쓰이지 않아 트리 셰이킹으로 진입 묶음에 없다(U24도 쓰지 않음). 히어로가 그대로 가져오면 두 파일 전체(검토 실측 825B, 큰 묶음 안에서는 약 0.6~0.8KB)가 진입으로 처음 들어와 몫 +1,200B를 넘기 쉽다. 그래서 **히어로 칩은 처음부터 지연 경계 뒤에 둔다**(U24 선례 — 부품 지연 분리).

| 자리 | 바뀌는 것 | 어림 |
|---|---|---|
| 진입(히어로) | `hero-chips.ts`(칩 Delta 검증·지렛대 문구·기간 줄 키 — 순수), HeroSlot·hero-format 소폭, `messages.ts` 히어로 문구 4쌍, visual-kit `MetricCard`·`HeroMetricCard` 자리 prop, 칩 자리의 지연 경계(`React.lazy` + `Suspense` + 오류 경계) | 약 +600~800B gzip — 몫 +1,200B 안 |
| 지연 칩 묶음(신설) | `HeroDeltaChip.tsx`(칩 하나를 그리는 작은 부품) + `DeltaChip`·`delta-format`(pp 분기 포함) + visual 문구 1쌍 | 약 0.8~1KB — 진입 아님 |
| 지연 `report-charts` | `trend-view.ts`·`ChangeWords.tsx`(신설) + `chart-messages.ts` 문구 3쌍, `trend-format.ts`에서 `deltaText`·`deltaPrefix`·`amountText` 제거 — `DeltaChip`은 위 칩 묶음과 공유 | 약 +400B(+공유 칩 묶음) — 경로 한도 10,905B(지금 7,398B) 안 |

- **지연 칩 경계**: HeroSlot은 `hero-chips.ts`로 칩을 보일지 정하고(기간 줄 문구도 여기서), 칩 자리에 `React.lazy(() => import('./HeroDeltaChip.tsx'))`를 `Suspense`(fallback 없음 — 빈 자리) 안에서 그린다. 칩이 늦게 와도 값 줄 안의 오른쪽에 나타날 뿐 카드 높이·다른 줄은 움직이지 않는다(값 줄 높이 안). 칩 묶음 적재가 실패하면 오류 경계가 칩만 지운다(카드·숫자는 그대로 — 칩은 보조 정보라 재시도 버튼을 두지 않는다; 다음 방문에 다시 적재).
- 묶음 이름: vite 그룹 `delta-chip`(`DeltaChip.tsx`·`delta-format.ts`·`HeroDeltaChip.tsx`)을 두고, `check-bundle`에 **"진입에서 정적으로 닿지 않음"** 검사 대상(기존 report-export 선례의 방식)과 경로 한도 시작값 4,096B(plugin-spread 선례 수준 — 실측 뒤 조임)를 더한다. 보고의 `report-charts`는 이 묶음을 공유해 가져온다.
- 신설 보고 화면 파일 둘은 `vite.config.ts`의 `REPORT_CHART_FILES`에 더해 `report-charts` 묶음에 들어가게 한다(U13 선례). 묶음 시험의 파일 목록 기대값이 바뀌면 단언 수를 유지하고 이유를 코드 요약에.
- 지연 분리 뒤에도 몫을 넘으면 한도를 바꾸지 않고 멈춰 요청자에게 묻는다 — 그때의 선택지(미리 적어 둠): ① 히어로 문구 축약(지렛대 읽기 문장을 짧게 등), ② U29(Could — 생략 가능) 몫 +200B를 U25로 재배분, ③ U28 몫과의 재배분.

## 5. 견고성 (NFR6.251)

- 화면의 모든 변환은 순수 함수로, 모르는 값·누락·NaN·Infinity에서 던지지 않고 "칩 없음"·중립색·상대 %·기존 문구로 떨어진다. 경계 입력 전수 시험은 신설 순수 파일의 단위 시험이 맡는다(100%).

## Assumptions & Open Questions

- 없음.
