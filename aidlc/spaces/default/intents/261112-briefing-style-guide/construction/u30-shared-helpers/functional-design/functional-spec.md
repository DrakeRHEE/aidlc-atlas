# 기능 명세 — U30 u30-shared-helpers

> 입력: `inception/units-generation/unit-of-work.md`(U30), `inception/units-generation/unit-of-work-story-map.md`, `inception/user-stories/stories.md`(이 단위가 구현하는 스토리: **US8.1** — AC8.1.1~AC8.1.5), `inception/requirements-analysis/requirements.md`(FR8.1~FR8.3), `inception/domain-design/components.md`(snapshot·app-shell, ADR-009), `inception/contract-design/contract-summary.md`(C58), `entities.md`, `rules.md`.
>
> 종류는 library다. 화면 모양이 바뀌지 않으므로 frontend-components.md는 없다.

## 1. 지금 코드에서 찾은 것 (요구사항의 추정과 다른 점)

- **서버 재시도 루프는 "약 9벌"이 아니라 10개 파일의 20곳이다.** u3 캐시 3, u4 1, u5 1, u6 3, u7 1, u8 보고 2, u8 히어로 5, u9 2, u10 1(그리고 같은 모양의 MAX_ATTEMPTS 상수 10개). 요구사항의 "약 9벌"은 파일 수에 가까운 추정이었다.
- **루프의 모양은 다섯 가지다.** (V1) 시작 id를 읽고 기다린 뒤 다시 비교, (V2) 문이 돌려준 snapshotId와 비교(u4), (V3) 데이터 모드의 거울(mirror)이 준비될 때까지(u3 캐시, u6 view), (V4) 중지 오류면 다시(u9), (V5) 한 번의 시도가 null이면 다시(u7). 다 떨어졌을 때 던지는 오류도 자리마다 다르다(rules.md BR301.3).
- **C58의 시그니처(gather → compute)로는 다섯 모양을 모두 담을 수 없다.** 그래서 C58이 이 단위 FD에 맡긴 대로 모양을 고친다: 루프와 시도 수와 오류 만들기만 헬퍼가 갖고, 한 번의 시도는 자리의 함수가 그대로 갖는다(BR301.1·301.2). 이 방식이면 다섯 모양 모두 동작이 바뀌지 않는다(FR8.3). 계약 검토 R-07(시그니처 모호함)도 이것으로 닫는다.
- **V3(u3 캐시·u6 view)는 snapshotId가 아니라 데이터 모드 거울을 기다리는 루프다.** 같은 재시도 모양이고 시도 수도 같아 함께 옮긴다. 헬퍼 이름은 C58 그대로 `withStableSnapshot`이다.
- **화면의 "쌍둥이 두 쌍" 중 `LazyCostCharts.tsx` ↔ `ReportChartsSlot.tsx`는 데이터 요청이 아니라 지연 청크 자리다.** 그래서 useResource 대신 공용 부품 `LazyPlace`로 모은다(BR303.1). FR8.1의 대상 목록 그대로이고, 모으는 도구만 맞춘 것이다.
- U3 `use-request.ts`, U8 `use-report-request.ts`, U9 `api.ts`는 FR8.1의 대상 목록에 없다. 실패를 셸 알림으로 보내는 등 동작이 달라 이번에는 옮기지 않는다(코드 리뷰 3장과 함께 deferred-backlog 후보).

## 2. 서버 — withStableSnapshot

```
// illustrative (interface level)
const RETRY: unique symbol
withStableSnapshot<T>(
  attempt: () => Promise<T | typeof RETRY>,
  policy: { exhausted: () => Error; maxAttempts?: number },   // maxAttempts default 5
): Promise<T>
```

흐름(한 자리):
1. 시도 번호 0부터 maxAttempts−1까지 반복한다.
2. `attempt()`를 기다린다. 시도 안에서 던진 오류는 그대로 위로 간다(지금 루프에서 `throw`하던 404 등).
3. 결과가 RETRY면 다음 시도로 간다. 값이면 돌려준다.
4. 모두 RETRY였으면 `policy.exhausted()`가 만든 오류를 던진다.

옮기기 규칙(BR301.2): 지금 루프의 몸통을 `attempt` 함수로 옮기고 `continue` 자리에서 RETRY를 돌려준다. 몸통 안의 "여기서부터 return까지 await 없음" 구간은 그대로 둔다. 자리마다 `MAX_ATTEMPTS` 상수를 지운다.

| 파일 | 자리 | 모양 | 다 떨어졌을 때 |
|---|---|---|---|
| `server/u3-hierarchy-people/cache.ts` | directory·people·full | V3 | 지금의 일반 Error 메시지 |
| `server/u4-decisions-time/index.ts` | DecisionIndex.view | V2 | 지금의 일반 Error 메시지 |
| `server/u5-cost/index.ts` | view | V1 | HttpError 409 READ_IN_PROGRESS |
| `server/u6-governance/index.ts` | view·catalogView·(1136행) | V3·V1 | HttpError 409 READ_IN_PROGRESS |
| `server/u7-demo/index.ts` | featured | V5 | HttpError 409 READ_IN_PROGRESS |
| `server/u8-reports-analytics/index.ts` | 두 곳 | V1 | ReportRetryError |
| `server/u8-reports-analytics/value-metrics/index.ts` | 다섯 곳 | V1 | HeroRetryError 또는 ReportRetryError(자리마다 지금 그대로) |
| `server/u9-traceability/index.ts` | view·(630행) | V4 | TraceRetryError |
| `server/u10-value-insights/index.ts` | insights | V1 | InsightsRetryError |

헬퍼 파일 위치는 `src/server/snapshot/` 안(ADR-009, 파일 이름은 코드 생성). 서버 단위들은 지금도 snapshot에서 타입과 `lookupKey`를 가져오므로 새 경계가 필요 없다.

## 3. 화면 — useResource

```
// illustrative (interface level)
useResource<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<T>,
  options?: { share?: boolean; failureLog?: string },
): { value: T | null; failed: boolean; reload(): void }
```

흐름(한 자리, 상태 전이):

| 지금 상태 | 사건 | 다음 상태 | 동작 |
|---|---|---|---|
| 없음 | key가 null | 없음 | 요청하지 않음(value null, failed false) |
| 없음 | key가 있음 | 기다림 | 실제 키 = key#dataVersion#reloadTick으로 load |
| 기다림 | 답 도착(지금 실제 키) | 값 | value = 답 |
| 기다림 | 실패(중지 아님) | 실패 | failed = true, failureLog가 있으면 이름만 콘솔 |
| 기다림 | 실제 키가 바뀜(dataVersion 증가, key 변경, reload) | 기다림 | share가 아니면 이전 요청 중지, 이전 답은 버림 |
| 값·실패 | 실제 키가 바뀜 | 기다림 | 새로 요청(이전 값은 새 키에 보이지 않음 — 지금 훅과 같음) |
| 어느 상태든 | 자리가 사라짐 | — | share가 아니면 중지 |

- share(U4 use-load): 같은 실제 키의 요청은 모듈의 나눠 받기 표 하나(최대 200개, 실패하면 지움)에서 같은 promise를 받는다. 중지하지 않는다(BR302.2).
- 옮기는 곳: U4 `slots/use-load.ts`(useSlotLoad → useResource share), U6 `slots/use-load.ts`(useGovernanceLoad → useResource), U5 `charts/use-chart-request.ts`와 U8 `chart-request.ts`(useChartRequest → useResource + failureLog 'u13-chart-request-failed' + reload). 이름이 같은 내보내기(useSlotLoad 등)는 부르는 쪽을 덜 고치도록 얇게 남길지 코드 생성이 정한다(동작은 같음).
- 훅 파일 위치는 `src/web/app-shell/` 안(ADR-009). 화면 단위들은 지금도 `app-shell/shell-context.tsx`를 가져오므로 새 경계가 필요 없다.

## 4. 화면 — LazyPlace

흐름(지금 LazyCostCharts·ReportChartsSlot과 같음):
1. 처음: `lazy(load)`로 부품을 만들고 Suspense로 감싼다. 불러오는 동안 `texts.loading`을 aria-live polite로, `testIds.loading`과 함께 보인다.
2. 청크 불러오기나 그리기가 실패하면 경계(Error Boundary)가 받아 `texts.failed`와 [`texts.retry`] 버튼을 `testIds.failed`와 함께 보인다. 콘솔에는 `errorLog`와 오류 이름만 남긴다.
3. [다시 시도]를 누르면 새 `lazy(load)`를 만들어(React.lazy는 실패한 import를 기억하므로) 1로 돌아간다.

옮기는 곳: `u5-cost/LazyCostCharts.tsx`(cost-charts 청크, u5 문구·testid), `u8-reports-analytics/ReportChartsSlot.tsx`(report-charts 청크, u8 문구·testid). 두 파일은 LazyPlace에 자기 값을 넘기는 얇은 파일이 되고 "TWIN FILE" 주석은 지운다. 지연 청크의 경로와 이름은 바뀌지 않는다(vite 청크 그룹 그대로).

## 5. 뒤 단위를 위한 규칙

- U32·U33·U35·U36·U43의 새 서버 문은 `withStableSnapshot`, 새 화면 요청은 `useResource`, 새 지연 자리는 `LazyPlace`를 쓴다(BR305.1). 그 단위들의 코드 요약이 이를 적는다.

## 6. 엔티티 관계 (entities.md에서 끌어낸 그림)

```mermaid
flowchart LR
  RP["RetryPolicy"] --> WSS["withStableSnapshot"]
  AR["AttemptResult"] --> WSS
  RQ["ResourceRequest"] --> UR["useResource"]
  UR --> RS["ResourceState"]
  LO["LazyPlaceOptions"] --> LP["LazyPlace"]
```

<!-- Text fallback: withStableSnapshot은 RetryPolicy와 시도마다의 AttemptResult를 받는다. useResource는 ResourceRequest를 받아 ResourceState를 돌려준다. LazyPlace는 LazyPlaceOptions를 받는다. 셋 사이에는 관계가 없다. -->

## 7. 규칙 요약 (rules.md에서 끌어냄)

- 서버: BR301.1(헬퍼 하나), BR301.2(시도 몸통 그대로), BR301.3(오류 그대로), BR301.4(시도 수 5).
- 화면: BR302.1(useResource 하나), BR302.2(나눠 받기·중지 그대로), BR302.3(실패는 자리 안, 로그는 이름만), BR302.4(reload), BR303.1(LazyPlace 하나).
- 공통: BR304.1(시험 단언 수·응답 모양 불변), BR304.2(새 헬퍼 경로 95%), BR305.1(뒤 단위는 처음부터 헬퍼).

## 8. 오류와 경계 조건

- 시도 안에서 던진 오류(예: u9 view의 404, u10의 InsightsNotFoundError)는 재시도하지 않고 바로 위로 간다 — 지금 루프와 같다.
- maxAttempts가 1보다 작은 값은 받지 않는다(코드에서 1 이상만 — 자리들은 기본값만 쓴다).
- useResource의 key가 같은데 load 함수가 바뀌면 지금 훅처럼 다시 요청한다(효과 의존에 load가 들어 있음). 부르는 쪽은 지금처럼 load를 고정(useCallback)해서 넘긴다.
- share 모드에서 실패한 요청은 나눠 받기 표에서 지워 다음 요청이 다시 부른다(지금 sharedRequest와 같음).

## Assumptions & Open Questions

- [assumption] 루프 20곳 모두를 옮긴다(데이터 모드 거울을 기다리는 V3 포함). 같은 재시도 모양이고, 헬퍼가 시도 몸통을 그대로 두므로 동작이 바뀌지 않는다. 요청자가 코드 계획 승인 때 범위를 줄이라고 하면 V3를 남긴다.
- [assumption] C58의 시그니처를 위 2절 모양으로 고친다(C58이 FD에 맡김). 뒤 단위(U32 등)도 이 모양을 쓴다.
- [assumption] 옮기지 않는 화면 요청 셋(U3 use-request, U8 use-report-request, U9 api)은 인텐트가 끝날 때 deferred-backlog 후보로 적는다.
