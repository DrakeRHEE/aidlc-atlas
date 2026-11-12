# 코드 요약 — u30-shared-helpers

> 입력: 승인된 `code-generation-plan.md`(Testing Contract `sha256:d3ee01a3…`), `unit-test-instructions.md`, 이 단위의 기능 설계·NFR 요구·NFR 설계·인프라 설계. 방법은 test-after다. 층마다(서버 헬퍼 → 서버 문 19곳 → 화면 훅·지연 자리) 먼저 구현하고, 같은 단위 안에서 그 층의 시험을 쓰고 돌렸다.

## 1. 결정

- **서버 헬퍼** `src/server/snapshot/stable.ts`: `RETRY`(unique symbol), `withStableSnapshot(attempt, policy)`, 타입 `AttemptResult<T>`·`RetryPolicy`, 기본 시도 수 상수 `DEFAULT_ATTEMPTS = 5`. 가져오기가 없는 순수 파일이고 `catch`도 없다. `maxAttempts`가 정수가 아니거나 1보다 작으면 시도 전에 RangeError를 던진다. 시도 결과가 RETRY가 아니면 같은 줄에서 바로 돌려준다(그 사이에 await나 비교가 없다). 파일 머리 주석에 설계 규칙(검토 R-01 (a))을 적었다. 헬퍼 인자에 저장소·스냅샷 id가 없으므로 헬퍼는 비교할 수 없고, 비교는 시도 몸통에만 있다.
  - 상수 이름을 `DEFAULT_MAX_ATTEMPTS`로 하지 않은 까닭: 계획 Step 5의 확인 "`MAX_ATTEMPTS`는 `src/server`에 0건"이 이 이름에도 걸리기 때문이다.
  - `snapshot/index.ts`가 `RETRY`·`withStableSnapshot`과 두 타입을 다시 내보낸다. 서버 단위들은 지금처럼 `../snapshot/index.ts`에서 가져온다. 바뀐 것은 `import type`이 값 가져오기를 함께 하는 `import`로 된 것뿐이다.
- **서버 문 19곳**(9개 파일). 루프 몸통을 `attempt` 화살표 함수로 옮겼고, `continue`는 `return RETRY`가 됐다. 루프 끝에서 다음 시도로 넘어가던 곳(u3 캐시 3곳, u6 view)은 몸통 끝에 `return RETRY`를 더했다. 자리별 `MAX_ATTEMPTS` 상수 9개(u9가 내보내던 것 포함)는 지웠다. 다 떨어졌을 때의 오류는 자리마다 지금 그대로 `exhausted`에 넣었다.
  - u5·u6(3곳)·u7: `HttpError(409, 'READ_IN_PROGRESS')`
  - u8 보고 2곳, u8 value-metrics의 trend·activity: `ReportRetryError`
  - u8 value-metrics의 scope·hero·coreMetrics: `HeroRetryError`
  - u10: `InsightsRetryError`
  - u9 2곳: `TraceRetryError`
  - u3 캐시 3곳, u4: 지금의 일반 Error(메시지 그대로)
  - 그 밖의 변화는 Prettier가 몸통을 한 단계 들여 쓰며 생긴 줄 바꿈뿐이다. `git diff -w`로 확인했다.
- **V4(u9)**: 시도 몸통이 중지 오류를 잡아 `return RETRY`를 돌려준다. 다른 오류는 그대로 던진다. 404 검사도 몸통 안에 그대로 있다.
- **V5(u7)**: `attempt()`의 null을 `?? RETRY`로 바꿨다. 시작 시각 `started`는 헬퍼 호출 밖에 그대로 두었다. `demo-featured` 로그는 헬퍼 호출 뒤로 옮겼고, 내용(event·mode·basis·ms)은 그대로다(검토 R-04).
- **대상이 아닌 것**: `u6-governance/catalog/store.ts` 208행의 `for (let attempt = 0; attempt < 20; …)`는 새 카탈로그 id를 뽑는 루프다. 옮기지 않았다. 이 루프는 상수 없이 리터럴 20을 쓴다.
- **화면 훅** `src/web/app-shell/use-resource.ts`: `useResource(key, load, { share?, failureLog? })`가 `{ value, failed, reload }`를 돌려준다. 실제 키는 `key#dataVersion#reloadTick`이다. 기능 명세 3절의 상태 전이 표를 그대로 따른다.
  - 중지: share가 아니면 키가 바뀌거나 자리가 사라질 때 `AbortController`로 중지한다.
  - share: 모듈 Map 하나(`SHARED_REQUEST_LIMIT = 200`, 실패하면 지움)에서 같은 promise를 나눠 받는다. 공유 요청에는 끝내 중지되지 않는 신호를 넘기고, 자리의 컨트롤러는 "이 자리가 사라졌음" 표시로만 쓴다.
  - 실패 처리 앞에서 `signal.aborted` 또는 `ApiAbortedError`면 아무것도 하지 않는다.
  - `failureLog`가 있을 때만 `console.error(failureLog, 오류 이름)`을 부른다.
- **지연 자리** `src/web/app-shell/LazyPlace.tsx`: `LazyPlace({ load, texts, testIds, errorLog, props })`. 쌍둥이와 같은 경계 클래스, Suspense, 시도마다 새 `lazy(load)`, [다시 시도]를 갖는다. Cloudscape `Box`·`Button`·`SpaceBetween`과 `react`만 가져온다.
- **화면 6개 파일**은 얇은 위임이 됐다. 부르는 쪽(NumberSlots·GovernanceSlots·CostCharts·ReportCharts·ActivityHeatmap·CostPage·SummaryTab)은 고치지 않았다.
  - U4 `useSlotLoad` = `useResource(key, load, { share: true })`. 다른 곳에서 쓰지 않던 `sharedRequest`는 훅 안으로 옮겼고 U4 내보내기에서 빠졌다.
  - U6 `useGovernanceLoad` = `useResource(key, load)`
  - U5·U8 `useChartRequest` = `useResource(key, load, { failureLog: 'u13-chart-request-failed' })`. `ChartRequest`는 `ResourceState`의 타입 별칭으로 남겼다(모양은 같다).
  - U5 `LazyCostCharts`·U8 `ReportChartsSlot`은 자기 `import()` 경로, 문구 키, testid, `errorLog: 'u13-charts-failed'`를 넘긴다. 청크 경로가 자리 파일에 남아 있으므로 청크 이름(cost-charts·report-charts)도 그대로다.
  - `TWIN FILE` 주석 4곳을 지웠다. `src`에 0건이다.
- **U4·U6 load는 signal을 받지 않는 채로 두었다**(검토 R-06). U6 자리는 키가 바뀌면 컨트롤러를 중지하지만, load가 신호를 쓰지 않으므로 실제 요청은 끝까지 가고 늦은 답만 버린다. 이것은 지금과 같다. 호출 모양과 서버 부하도 바뀌지 않았다. 바뀐 것은 U4 share 표의 키 끝에 `#0`(reload 순번)이 붙는 것뿐이다. 이 키는 화면 밖에서 보이지 않는다.
- 새 실행 의존은 없다. `package.json`과 `package-lock.json`은 그대로다. ESLint 경계 메시지는 41개 그대로이고 `eslint.config.js`도 바꾸지 않았다.

## 2. 실측

### 2.1 진입 묶음과 두 청크 경로 (gzip 바이트, 한도 709,610B)

| 항목 | 전: 로컬 Node 26 | 전: Node 22 | 후: 로컬 Node 26 | 후: Node 22 | 차이(로컬 / N22) |
|---|---|---|---|---|---|
| 진입(index.html, 3파일) | 708,244 | 708,832 | 708,412 | 708,993 | +168 / +161 |
| 한도까지 여유 | 1,366 | 778 | 1,198 | **617** | −168 / −161 |
| cost-charts 경로 | 50,965 | 51,095 | 50,799 | 50,937 | −166 / −158 |
| report-charts 경로 | 8,654 | 8,647 | 8,455 | 8,452 | −199 / −195 |

- "전" 숫자는 코드를 고치기 전에 같은 트리로 잰 값이다. e2e 기준선 실행이 바뀌지 않은 소스로 만든 `dist`를 썼다. Node 22 "전" 숫자 708,832B는 직전 CI 숫자와 같다.
- "후" 숫자는 마지막 `npm run verify`가 만든 `dist`로 쟀다(`node scripts/check-bundle.mjs`, `npx -y node@22 scripts/check-bundle.mjs`). Node 22 숫자는 근삿값이고, 판정은 CI 숫자로 한다.
- **추정(약 −67B)과 다르다.** 진입이 Node 22 기준 161B 늘었다. 여유는 617B로 1,000B보다 작으므로 계획 Step 8의 원인 확인을 했다.
  - manifest의 `index.html` 정적 도달에 `CostCharts`·`ReportCharts`·차트 요청 모듈이 없다. 두 경로 모두 `dynamicImports`에만 있다. check-bundle (d)도 "ok - not reached statically"라고 한다. 청크 모듈이 진입으로 끌려온 경우가 아니므로 `import()`를 되돌릴 일은 없다.
  - 늘어난 까닭은 LC2 배치 그대로다. 중지·다시 시도·실패 로그·share를 모두 담은 `useResource` 하나가 진입에 있고, 지연 청크 둘이 자기 사본을 버리고 진입의 것을 가져다 쓴다. 그래서 두 청크가 158B·195B(N22) 줄었고, 전체 내려받기 양은 줄었다. 논리 구성 요소 4절의 흉내는 차트 훅이 이미 진입에 있다고 보아 이 이동을 셈에 넣지 않았다.
  - 진입은 한도 안이다. 계획대로 한도를 올리지 않았고 다른 대응도 하지 않았다. **다음 단위의 진입 몫은 CI 기준 약 617B만 남는다.** 이 점을 요청자에게 알린다.

### 2.2 새 파일 커버리지 (단위 한정 `npx vitest run --coverage tests/u30-shared-helpers`)

| 파일 | 줄 | 문장 | 분기 | 함수 |
|---|---|---|---|---|
| `src/server/snapshot/stable.ts` | 100% | 100% | 100% | 100% |
| `src/web/app-shell/use-resource.ts` | 100% | 100% | 100% | 100% |
| `src/web/app-shell/LazyPlace.tsx` | 100% | 100% | 75% | 100% |

- 경로 목표 95%를 셋 모두 넘는다. `LazyPlace.tsx`의 분기 75%는 31행 `error instanceof Error ? … : 'unknown'`의 `'unknown'` 갈래다. React 경계는 Error가 아닌 값을 던지는 경우가 드물어 시험하지 않았다.
- 이 단위 한정 실행에서 39개 시험이 모두 통과했다. 실패한 것은 전체 줄 기준(80%)뿐이고, 그 값은 5.64%였다. 단위 시험 안내에 적힌 대로 이것은 시험 실패가 아니다.
- `vitest.config.ts`의 PATH_TARGETS는 48곳에서 51곳으로 늘었다. 소유 단위는 `u30-shared-helpers`다.

### 2.3 시험 수

| 실행 | 결과 |
|---|---|
| 기준선 `npm test`(고치기 전) | 358파일 2,203개 통과, 줄 97.00% |
| 기준선 `npm run test:e2e`(고치기 전) | 161개 통과 |
| 단위 한정 `npx vitest run --project server tests/u30-shared-helpers` | 2파일 15개 통과 |
| 단위 한정 `npx vitest run --project web tests/u30-shared-helpers` | 2파일 24개 통과 |
| 회귀(서버 19파일, 단위 시험 안내의 명령) | 19파일 152개 통과 |
| 회귀(화면 5파일) | 5파일 36개 통과 |
| 회귀 e2e(`u13-cost-report-charts`·`u4-decisions-time`·`u6-governance`) | 22개 통과 |
| `npm run verify` | **종료 코드 0**: 단위·통합 362파일 2,242개(2,203 + 새 39), 줄 96.98%, e2e 161개, 린트·형식·타입·감사 기록 검사·묶음 검사 모두 통과 |

- 새 시험 파일별 수: `server/stable.test.ts` 12(maxAttempts 0·−1·1.5·NaN을 `it.each`로 넷), `server/helper-imports.test.ts` 3, `web/use-resource.test.tsx` 17, `web/lazy-place.test.tsx` 7.
- 처음 돌린 `npm run verify`는 타입 검사에서 멈췄다(종료 코드 2). 새 시험 파일 두 곳의 타입 오류였고, 시험의 지연 load 반환 타입과 옛 훅 비교용 load 감싸기를 고쳤다. 그 뒤 다시 돌린 verify가 종료 코드 0이다.

## 3. 기준선 단언 수 (`grep -o 'expect(' <파일> | wc -l`, 전/후)

| 시험 파일 | 전 | 후 |
|---|---|---|
| tests/u3-hierarchy-people/server/cache.test.ts | 35 | 35 |
| tests/u4-decisions-time/server/index.test.ts | 31 | 31 |
| tests/u4-decisions-time/server/events.test.ts | 33 | 33 |
| tests/u5-cost/server/index.test.ts | 26 | 26 |
| tests/u6-governance/server/index.test.ts | 22 | 22 |
| tests/u7-demo/server/routes.test.ts | 18 | 18 |
| tests/u8-reports-analytics/server/routes.test.ts | 48 | 48 |
| tests/u8-reports-analytics/server/period.test.ts | 48 | 48 |
| tests/u13-cost-report-charts/server/snapshot-retry.test.ts | 14 | 14 |
| tests/u13-cost-report-charts/server/routes.test.ts | 48 | 48 |
| tests/u12-dashboard-hero/server/retry.test.ts | 17 | 17 |
| tests/u12-dashboard-hero/server/routes.test.ts | 32 | 32 |
| tests/u23-value-server/server/routes.test.ts | 109 | 109 |
| tests/u23-value-server/server/hero-consistency.test.ts | 11 | 11 |
| tests/u25-report-chips/server/hero-delta-route.test.ts | 29 | 29 |
| tests/u21-polish-spread/server/spread-route.test.ts | 28 | 28 |
| tests/u16-plugin-adoption/server/adoption-agreement.test.ts | 20 | 20 |
| tests/u9-traceability/server/trace-index.test.ts | 32 | 32 |
| tests/u13-cost-report-charts/web/cost-charts.test.tsx | 25 | 25 |
| tests/u13-cost-report-charts/web/report-charts.test.tsx | 49 | 49 |
| tests/u6-governance/web/slots.test.tsx | 19 | 19 |
| tests/u11-intent-detail/web/summary-tab.test.tsx | 15 | 15 |
| tests/u18-metric-cards-dashboard/web/card-replacements.test.tsx | 24 | 24 |
| tests/u10-visual-kit/server/vitest-config.test.ts | 84 | 84 |

이 표 밖에서 옮긴 코드에 닿는 시험(`tests/u3-hierarchy-people/server`·`u4`·`u7`·`u9` 폴더 전체, `tests/u13-cost-report-charts/server` 전체)도 파일을 옮길 때마다 돌렸다. 모두 통과했고, 그 파일들은 고치지 않았다.

## 4. 바뀐 기대값과 이유

- `tests/u10-visual-kit/server/vitest-config.test.ts`: 경로 목표 수 48 → 51, 시험 이름 "forty-eight" → "fifty-one". U30이 PATH_TARGETS에 세 곳을 더했기 때문이다. 단언 수는 84 그대로다.
- 그 밖에 기존 시험의 기대값은 하나도 바꾸지 않았다. 논리 구성 요소 5절이 예상한 "U4·U6에 ApiAbortedError 처리가 새로 생겨 기대값을 고친다"는 일어나지 않았다. U4·U6 load는 신호를 받지 않아 ApiAbortedError를 내지 않고, 키 끝의 `#0`은 시험이 보지 않기 때문이다.

## 5. V1·V2 자리별 "비교부터 return까지 await 없음" 구간 (검토 R-01 (b))

모든 자리에서 구간의 글자는 바뀌지 않았다. 확인은 `git diff -w`로 했다. 구간 안에서 바뀐 줄은 `continue`가 `return RETRY`로 된 줄뿐이고, 그 밖의 차이는 Prettier가 들여쓰기를 한 단계 늘리며 생긴 줄 바꿈이다(u8 analytics의 `data = { rows: … }`와 `if (kind === 'bottleneck')` 두 줄). 행 번호는 옮긴 뒤의 `withStableSnapshot(` 위치다.

| 파일·행 | 자리 | 구간 그대로 | 그 구간을 덮는 기존 경쟁 시험 |
|---|---|---|---|
| `src/server/u4-decisions-time/index.ts:288` | DecisionIndex.view (V2) | 예 | 이 자리만 겨냥한 경쟁 시험은 없다. `tests/u4-decisions-time/server/index.test.ts` "builds again after a new snapshot or a mapping table save (NFR6.35)"가 다시 만들기를 덮고, 같은 모양의 경쟁은 새 `stable.test.ts` S11이 덮는다(아래 발견 F-2) |
| `src/server/u5-cost/index.ts:144` | view (V1) | 예 | `tests/u5-cost/server/index.test.ts` "answers 409 READ_IN_PROGRESS when the snapshot changes on every try" |
| `src/server/u6-governance/index.ts:1139` | aidlcAdoption (V1) | 예 | `tests/u16-plugin-adoption/server/adoption-agreement.test.ts` "refuses a snapshot that is no longer current with the existing 409 (C34)", `tests/u21-polish-spread/server/spread-route.test.ts` "answers 409 READ_IN_PROGRESS after five snapshot mismatches" |
| `src/server/u8-reports-analytics/index.ts:230` | summary (V1) | 예 | `tests/u8-reports-analytics/server/routes.test.ts` "answers 409 READ_IN_PROGRESS after five snapshot mismatches, and retries a single one (NFR6.63)" |
| `src/server/u8-reports-analytics/index.ts:297` | analytics (V1) | 예 | 같은 파일 "reuses analytics answers per snapshot and period, keeps the latest 8, and empties on a new snapshot (NFR1.64, NFR1.69)", `spread-route.test.ts` 409 시험 |
| `src/server/u8-reports-analytics/value-metrics/index.ts:307` | scope (V1) | 예 | `tests/u23-value-server/server/routes.test.ts` "answers 409 READ_IN_PROGRESS when the snapshot keeps changing (BR217.2, NFR6.233)"(scope를 거쳐 감) |
| `…/value-metrics/index.ts:334` | hero (V1) | 예 | `tests/u12-dashboard-hero/server/retry.test.ts` "starts over when the snapshot changes during the awaits", "gives HeroRetryError (409 READ_IN_PROGRESS) after five mismatches", "starts over when U4 and U5 answered from different snapshots"; `tests/u25-report-chips/server/hero-delta-route.test.ts` "starts over when the comparison cost answer comes from another snapshot" |
| `…/value-metrics/index.ts:402` | coreMetrics (V1) | 예 | `tests/u23-value-server/server/routes.test.ts` 409 시험, `hero-consistency.test.ts` 세 시험 |
| `…/value-metrics/index.ts:567` | trend (V1) | 예 | `tests/u13-cost-report-charts/server/snapshot-retry.test.ts` "starts over when the snapshot changes in the middle of a request", "gives up after five mismatches with ReportRetryError (409)", "never caches an answer of an older snapshot" |
| `…/value-metrics/index.ts:647` | activity (V1) | 예 | 같은 `snapshot-retry.test.ts` 세 시험, `tests/u13-cost-report-charts/server/routes.test.ts` "answers 409 READ_IN_PROGRESS after five snapshot mismatches and logs report-retry-exhausted" |
| `src/server/u10-value-insights/index.ts:392` | insights (V1) | 예 | `tests/u23-value-server/server/routes.test.ts` "answers 409 READ_IN_PROGRESS when the snapshot keeps changing (BR217.2, NFR6.233)" |

**마이크로태스크 근거.** 옛 루프는 몸통의 `return`이 곧 메서드의 `return`이었다. 이제는 값이 시도 화살표 함수의 promise → 헬퍼의 `await attempt()` → 헬퍼 promise → 호출한 메서드의 promise로 건너간다. 그래서 시도가 끝난 뒤 호출자가 값을 받기까지 마이크로태스크 hop이 1~2개 늘어난다. 결과가 같은 까닭은 이렇다.

- 돌려주는 값은 시도 몸통 안의 비교 순간에 이미 정해졌다. 값에는 그 스냅샷 객체나 id가 묶여 있다.
- hop 사이에 스냅샷이 바뀌어도 그 값은 "비교에 통과한 한 스냅샷의 값"으로 남는다. 옛 루프도 return 뒤 호출자에게 가기 전까지 같은 일이 있을 수 있었다.
- u4 `view()`가 돌려주는 `IndexSlot`은 자기 `snapshotId`를 가진다. 부르는 쪽(u5·u8·u10 등)은 자기 시도 몸통에서 `slot.snapshotId !== id`로 같은 id를 다시 확인한다. 늦게 받아도 섞이지 않는다.
- 헬퍼에는 hop 사이에 다시 비교하거나 저장소를 읽는 코드가 없다(S10 시험, 인자 수 2 시험).

## 6. C58 문구와의 차이

- 계약 C58은 `withStableSnapshot`을 gather → compute 모양으로, `useResource`를 `state`·`data`·`onError` 모양으로 적었다. 이 단위는 기능 명세 2·3절의 모양을 따른다.
  - `withStableSnapshot(attempt, { exhausted, maxAttempts? })`
  - `useResource(key, load, { share?, failureLog? })`가 `{ value, failed, reload }`를 돌려준다.
  - 지연 자리용 `LazyPlace`를 더했다.
- 인셉션 계약은 고치지 않았다(논리 구성 요소 1절). **U32 이후 단위(U32·U33·U35·U36·U43)의 FD와 코드 생성은 U30 기능 명세 2·3절과 이 파일의 시그니처를 따른다**(BR305.1). 새 서버 문은 `withStableSnapshot`, 새 화면 요청은 `useResource`, 새 지연 자리는 `LazyPlace`를 쓰고, 새 `MAX_ATTEMPTS` 루프나 새 요청 훅은 만들지 않는다. 브리핑 단위의 Bedrock 호출은 시도 몸통 안에 넣지 않는다(보안 설계 4절).

## 7. 이번에 옮기지 않은 같은 모양 (deferred-backlog 후보)

- U5 `src/web/u5-cost/slots/CostSlots.tsx` 안의 자리 훅. 진입에 있고 U4·U6 훅과 거의 같은 모양이다. 계획 승인 때 더하라는 요청이 없었다.
- U3 `use-request.ts`, U8 `use-report-request.ts`, U9 `api.ts`. 실패를 셸 알림으로 보낸다.
- U1 `panel-request.ts`·`use-explorer-data.ts`, U5 `slots/intent-cost-loader.ts`, U10 `use-value-insights.ts`. 저장·묶음 방식이 다르다.
- 발견 F-1(아래)의 `aria-live` 고치기.

## 8. 편차와 발견

- **F-1 (발견, 동작은 그대로): 지연 자리의 `aria-live="polite"`가 DOM에 닿지 않는다.**
  - 원인: Cloudscape `Box`는 `getBaseProps`로 `id`·`className`·`data-*`만 넘긴다(`node_modules/@cloudscape-design/components/internal/base-component/index.js`). 그래서 U13 쌍둥이의 `<Box aria-live="polite">`도 처음부터 속성이 그려지지 않았다.
  - 이 단위는 동작을 바꾸지 않는 것이 목표다(FR8.3). 그래서 LazyPlace도 같은 `Box`를 그대로 쓰고, DOM은 전과 같다. 계획 Step 7의 "aria-live가 보인다" 단언은 실제 동작에 맞춰 "불러오는 중 문구와 testid가 보이고 아직 부품은 없다"로 확인했다. 시험 머리 주석에 이유를 적었다.
  - 고치는 방법은 `nativeAttributes={{ 'aria-live': 'polite' }}`이다. 다만 DOM이 바뀌므로 요청자 결정이 필요하다. deferred-backlog 후보다.
- **F-2 (발견)**: u4 `DecisionIndex.view`에는 "몸통 안에서 snapshotId가 어긋나면 다시 시도"를 직접 겨냥한 기존 시험이 없다. 지금은 새 헬퍼 시험 S11과 u4 기존 시험(다시 만들기), 그리고 u4를 거치는 u8·u12·u23의 경쟁 시험이 간접으로 덮는다. 단언을 더하는 일은 계획 밖이라 하지 않았다.
- **진입 묶음**: 추정 −67B와 달리 +161B(Node 22)다. 원인 확인 결과는 2.1절에 있다. 한도 안이라 계획대로 다른 대응은 하지 않았다. CI 기준 여유는 약 617B다(전 778B).
- **u6 파일 순서**: 계획은 V1(1136행)과 V3(view·catalogView)를 따로 적었다. 같은 파일이라 한 번에 옮긴 뒤 그 파일의 기존 시험을 돌렸다. 그 뒤로 V2(u4) → V3(u3) → V4(u9) → V5(u7) 순서는 지켰다.
- **u7 로그의 ms**: 로그가 헬퍼 호출 뒤에 있어, 재는 시간이 마이크로태스크 hop만큼 늘 수 있다(1ms 미만). 이벤트·mode·basis와 "시작부터의 ms"라는 뜻은 그대로다.
- **이름이 같은 내보내기**: `useSlotLoad`·`useGovernanceLoad`·`useChartRequest`는 얇게 남겼다. 이 훅들이 이제 `reload`도 함께 돌려주지만, 타입(`SlotLoad`)과 부르는 쪽은 그대로다. U4의 `sharedRequest` 내보내기는 지웠다. 쓰는 곳이 없었다.
- **명령 출력 파일**: 첫 `npm run verify`를 실수로 `test-results/u30-verify.log`로 돌려 보냈다. 곧바로 멈추고, 출력이 도구 결과로 오도록 다시 돌렸다. 그 파일은 git이 무시하는 `test-results/`에 남아 있다. 지워도 된다.
- 커밋·푸시는 하지 않았다. 단위 체크포인트 뒤에 `cicd-pipeline.md` 4절대로 한다.

## 9. 추적

- `source-manifest.json`: 새로 만들거나 고친 응용 코드·시험 25개 경로.
- `traceability.json`: AC8.1.1~8.1.5, NFR2.301~2.304, BR301.1~305.1을 실제 파일에 연결했다. BR305.1은 뒤 단위의 규칙이라 N/A로 두고 이유를 적었다. `aidlc engine sensor-traceability --stage code-generation …`이 `pass: true`를 냈다.
