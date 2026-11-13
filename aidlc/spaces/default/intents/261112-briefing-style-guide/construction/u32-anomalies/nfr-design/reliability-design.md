# 신뢰성 설계 — U32 u32-anomalies

> 입력: `nfr-requirements/reliability-requirements.md`(NFR6.321~6.326), `functional-design/functional-spec.md`(3·4·7절), `functional-design/rules.md`(BR322.3, BR323.2, BR325.1, BR327.1, BR328.1). 대조한 코드: `src/server/snapshot/stable.ts`(`withStableSnapshot`, `RETRY`), `src/server/u10-value-insights/index.ts`(`InsightsRetryError`·`InsightsNotFoundError`), `src/server/u7-demo/featured.ts`(`loadReportPeriod`), `src/web/app-shell/{LazyPlace.tsx,use-resource.ts}`.

## 1. 실패 영역

| 실패 | 어디서 잡나 | 결과 | 번지는 범위 | 요구 |
|---|---|---|---|---|
| 출처 하나를 읽지 못함 | 스냅샷 `sources[].status` | 읽은 출처의 특이점은 그대로 나오고, 그 범위의 readState는 partial이다(BR322.3) | 없음 | NFR6.321 |
| 범위의 출처를 모두 읽지 못함 | 같음 | items 0, readState unreadable. 화면은 "읽지 못함"을 보인다(0건 문구와 다름) | 없음 | NFR6.321 |
| deferred-backlog too-large·읽기 오류·해석 불가 | record-reader `readSpaceDecisionRows` | 그 파일만 빈 목록이고 읽기 문제(issues)가 남는다. 그 스페이스 범위는 partial이다 | 그 파일 | NFR6.322 |
| 스냅샷이 바뀌는 중 | 시도 끝의 id 비교 → `RETRY` | 최대 5회. 다 떨어지면 `AnomaliesRetryError`(409 READ_IN_PROGRESS)와 로그 `anomalies-retry-exhausted` | 그 요청 | NFR6.323 |
| 모르는 범위 키 | 시도 첫머리, 문 읽기 전 | `AnomaliesNotFoundError`(404)를 던진다. 헬퍼는 다시 시도하지 않는다(U30 계약: 시도 안에서 던진 오류는 그대로 나감) | 그 요청 | NFR6.323 |
| 문이 던짐(예기치 않음) | 공용 오류 처리 | 500 C1 모양이고, 로그에는 오류 이름만 남는다 | 그 요청 | NFR6.325 |
| id 충돌(같은 id 둘) | `detectAnomalies` 끝의 유일성 검사 | `AnomalyIdCollisionError`를 던지고 500이 된다. 메시지는 종류 이름뿐이다(키·라벨 없음) | 그 요청 | NFR6.325 |
| 샘플 고정 시각 없음·잘못됨 | main.ts의 `loadAnomalyAsOf`(시작 때 한 번) | null이면 계산할 때마다 readAt을 쓰고 로그 `anomalies-asof-fallback`을 남긴다. 멈추지 않는다 | 없음 | NFR6.326 |
| 웹 요청 실패(오류 답·시간 초과·네트워크) | `useResource` failed | 그 자리 안에 문구와 [다시 시도]가 보인다. 콘솔에는 `u11-anomalies-failed`와 오류 이름만 남는다 | 그 자리 | NFR6.324 |
| 청크 불러오기 실패·그리기 오류 | `LazyPlace` 경계 | 그 자리 안에 실패 문구와 [다시 시도]가 보인다. 다시 시도하면 새 lazy를 만든다 | 그 자리 | NFR6.324 |
| 대시보드 개수 실패 | 위 둘 | 개수 줄만 실패 문구다. 리드 문장·히어로·카드는 그대로다 | 그 자리 | NFR6.324 |

## 2. 읽기 상태 결정 (BR322.3 그대로)

`readState`는 판정 함수 밖, 범위 거르기 뒤의 순수 함수 `readStateOf(scope, sources, issues)`가 정한다. 입력은 스냅샷 출처 요약과 읽기 문제이고, 결정표의 줄마다 시험이 하나씩 있다. 판정 목록 자체는 readState와 상관없이 같다. 그래서 목록 키에 readState가 들지 않는다. 스냅샷 id가 같으면 출처 요약도 같다.

## 3. 시도 안의 순서 (NFR6.323)

```
// illustrative (service.ts)
const sampleAsOf = await this.options.sampleAsOf;  // Promise from main.ts, awaited once per request
                                                   // before the attempts (U8 `await reportPeriod`)
withStableSnapshot(async () => {
  const first = store.get(); const id = first.snapshotId;
  scopeKeyOrThrow404(first, scope);              // lookupKey, before any door
  const view = await decisions.view();           // mappingVersion → memo key
  const asOf = asOfOf(first, sampleAsOf);        // sync: real → readAt; demo → sampleAsOf ?? readAt
  const key = memoKey(id, view.mappingVersion, first.dataMode, asOf.value);
  const held = memo?.key === key ? memo : null;
  if (held) { if (store.get().snapshotId !== id || view.snapshotId !== id) return RETRY; return answer(held, scope); }
  const intents = await directory.listIntents();
  const costs = await cost.intentCosts(inFlightKeys(intents));
  const trace = await trace.list();
  // no await from here to the return
  if (anySnapshotIdDiffers(id, store.get(), view, costs, trace)) return RETRY;
  if (asOf.fellBack) log.warn({ event: 'anomalies-asof-fallback' });  // compute branch only
  const list = buildList(detectAnomalies(inputOf(...)));
  if (store.get().snapshotId === id) memo = list;  // never an older snapshot's list
  return answer(list, scope);
}, { exhausted: () => new AnomaliesRetryError() });
```

- 비교 대상은 U23과 같은 모양이다. 스냅샷, U4 view, U5 답의 `view.snapshot`, U9 답의 `snapshot`을 비교한다. U3 `listIntents()`는 스냅샷 id를 돌려주지 않으므로(U23과 같음) 다른 답들의 비교가 그 시점을 묶는다.
- U30 헬퍼 계약을 지킨다. 헬퍼는 시도가 값을 돌려준 뒤 다시 비교하거나 await 하지 않는다.

## 4. 고정 시각 읽기 (BR328.1, NFR6.326)

- `src/server/u7-demo/featured.ts`에 `loadAnomalyAsOf(appRoot, logger)`를 더한다. `loadReportPeriod`와 같은 방식이다. 파일을 한 번 읽고, `anomalyAsOf`가 UTC ISO 8601이면서 2000~2100년 안의 실제 시각이면 그 문자열을 돌려주고, 아니면 null이다. 키가 있는데 잘못됐으면 `demo-guide-unreadable { reason: 'invalid-anomaly-as-of' }` 한 줄을 남긴다. 기존 `loadDemoGuide`가 돌려주는 모양은 바꾸지 않는다.
- main.ts가 이 함수의 Promise를 기다리지 않고 그대로 서버 u11에 넘긴다(`reportPeriod: loadReportPeriod(appRoot, logger)`와 같음). 서비스는 요청마다 시도 앞에서 한 번 기다린다. 이미 끝난 Promise라 비용은 없다. 서버 u11은 U7을 가져오지 않는다.
- asOf 규칙(`asOfOf`, 동기): 실제 모드는 `readAt`이다. 샘플 모드에서 값이 있으면 그 값이고, null이면 `readAt`에 `fellBack: true`를 붙인다. 폴백 로그는 계산 분기 안에서만 한 번 남긴다. 목록 적중 때는 남기지 않는다.

## 5. 화면 상태 (functional-spec.md 4절)

- 불러오는 중: 움직임 없는 회색 줄이다(U37 규칙). 셸 알림으로 가지 않는다.
- 데이터가 바뀌면(셸 `dataVersion`) `useResource`가 다시 부른다. 늦게 온 지난 답은 버린다(U30 규칙).
- 모르는 심각도·종류 값은 중립 배지와 원래 글자로 그린다(계약 소유 규칙). 오류로 보지 않는다.

## 6. 시험 설계

| 시험 | 확인하는 것 |
|---|---|
| R1 | BR322.3 결정표의 줄마다: 출처 일부 실패 → partial, 범위의 출처 모두 실패 → unreadable(items 0), 그 밖 → complete |
| R2 | deferred-backlog too-large → 그 스페이스만 partial, 다른 특이점은 그대로(AC1.4.4) |
| R3 | 스냅샷이 계속 바뀌는 가짜 → 409, `anomalies-retry-exhausted` 한 줄, 시도 5회 |
| R4 | 모르는 키 → 404, 문 호출 0회(가짜 문 호출 기록) |
| R5 | id 충돌을 만드는 입력(시험용으로 같은 키를 두 번 넣음) → `AnomalyIdCollisionError` |
| R6 | 고정 시각: 없음, 날짜 아님, 범위 밖이면 null과 로그 한 줄이고, 계산은 readAt으로 계속된다 |
| R7 | 화면: 요청 실패 → 자리 안 문구 + [다시 시도], 셸 Flashbar 항목 0. 청크 실패 → LazyPlace 실패 문구, 다시 시도 뒤 그려짐 |
| R8 | 대시보드: 개수 자리가 실패해도 리드 문장·히어로 testid가 그대로 보인다 |
