# 성능 설계 — U32 u32-anomalies

> 입력: `nfr-requirements/performance-requirements.md`(NFR1.321~1.324, NFR8.321~8.322), `scalability-requirements.md`(NFR1.325~1.327), `functional-design/functional-spec.md`(1절 흐름, 5절), `inception/contract-design/contract-summary.md`(C48, C59, C63). 실측·대조한 코드: `src/server/u10-value-insights/index.ts`(`insights()` 시도 본문, `cacheKeyOf`), `src/server/u8-reports-analytics/value-metrics/index.ts`(`rememberChart`), `tests/u23-value-server/server/perf/value-insights.perf.test.ts`, `tests/u12-dashboard-hero/fixtures/hero-world.ts`, `vite.config.ts`, `scripts/check-bundle.mjs`, `src/web/u10-value-insights/{register.ts,boundary.tsx,part-messages.ts}`, `src/web/app-shell/LazyPlace.tsx`.

## 1. 요청 한 번의 경로 (NFR1.321, NFR1.322)

U23 `ValueInsights.insights()`와 같은 모양이다. 시도 하나는 `withStableSnapshot` 안에서 돈다.

1. `store.get()`으로 스냅샷 id를 읽는다. 범위 키를 이 스냅샷의 색인(`index.spaceByKey`·`intentByKey`)에서 U23과 같은 `lookupKey`로 찾는다. 색인은 널 프로토타입 객체이고, `lookupKey`는 자기 속성만 본다. 없으면 404를 던지고 문은 하나도 읽지 않는다.
2. U4 `decisions.view()`를 먼저 부른다. 그 `mappingVersion`이 목록 키의 일부이기 때문이다(2절).
3. 키로 목록을 찾는다. 있으면 스냅샷 id를 다시 비교하고, 같으면 걸러서 답한다. 여기까지가 warm 경로다.
4. 없으면 나머지 문을 부른다. U3 `listIntents()`, U5 `intentCosts(진행 중 키)`, U9 `list()` 순서다. 마지막 await 뒤에 모든 답의 스냅샷 id를 비교하고, 다르면 RETRY다.
5. 여기부터 돌려줄 때까지 await가 없다. 문 답에서 `AnomalyInput`을 한 번에 만든다. 실행과 이벤트는 인텐트 키별로 한 번만 훑어 묶는다. 그다음 `detectAnomalies(input)`(순수)를 부르고, 범위 색인(3절)과 함께 목록을 만든다.
6. 다 만든 목록은 그때 스냅샷 id가 여전히 같을 때만 넣는다(U8 `rememberChart` 방식, NFR1.327). 범위로 거른 답을 돌려준다.

| 구간 | 예산(2,000 인텐트, 로컬) | 근거 |
|---|---|---|
| 판정 `detectAnomalies` | 100ms 이하(NFR1.322) | 인텐트마다 실행 20개·이벤트 50개(hero 세계)를 한 번씩 훑는다. 스페이스 중앙값은 정렬 한 번이다. id는 특이점마다 SHA-256 한 번이다 |
| 문 호출(슬롯이 찬 상태) + 입력 만들기 + 걸러내기 + 직렬화 | 나머지 900ms | U23 cold 실측은 같은 문을 쓰고 1,000ms 안이다(직전 인텐트 perf 로그) |
| warm(목록 적중) | 300ms 이하 | 범위 색인 조회 + 직렬화뿐이다 |

## 2. 목록 키 (NFR1.326 — 기능 설계를 좁힘)

```
// illustrative
memoKey = [snapshotId, mappingVersion, dataMode, asOf].join('|')
```

- **mappingVersion을 더한다.** 기능 설계 1절 5단계는 "스냅샷 id와 기준 시각"이라고 했다. 하지만 실명 없는 승인(BR321.6)은 U4의 `personBasis`를 쓰고, 사람 매핑을 고치면 새 스냅샷 없이 이 값이 바뀐다. U23이 같은 이유로 키에 `mappingVersion`을 넣었다(`cacheKeyOf`, U23 검토 R-01). 그래서 여기서도 넣는다.
- **dataMode**는 스냅샷마다 하나라서 id와 겹치지만, U23 키와 같은 모양으로 둔다. 비용은 없다.
- **asOf**: 실제 모드는 스냅샷 `readAt`(id와 함께 바뀜)이고, 샘플 모드는 고정 시각(BR328.1)이다.
- 목록은 하나뿐이다. 새 키의 목록이 들어오면 앞 것은 버린다.

## 3. 범위 색인 (warm 300ms)

목록을 만들 때 조직 목록(정렬됨, BR323.3) 하나와 함께 두 색인을 만든다. `bySpace: Map<spaceKey, Anomaly[]>`와 `byIntent: Map<intentKey, Anomaly[]>`다. 정렬된 목록을 앞에서부터 나눠 담으므로 각 묶음의 순서도 정렬 그대로다. 스페이스·인텐트 범위의 warm 요청은 묶음 하나를 꺼내는 일이다. 스페이스 대상 특이점(비용·결정 대기)은 `bySpace`에만 들고, 인텐트·단계 대상은 두 색인 모두에 든다(BR322.2: 조직 = 스페이스 합).

## 4. 응답 크기 (NFR1.323) — 답 하나의 줄 수 상한

검토 지적(Major 1)에 따라 지금 정한다. 규모 목표로는 상한이 서지 않는다. 스페이스 200개가 저마다 64 KiB 파일을 가지면 결정 대기만 수만 건이 될 수 있다. 그래서 답의 크기를 줄 수로 묶는다.

- **`ANSWER_ITEMS_LIMIT = 500`.** 모든 범위의 `items`는 정렬된 목록(BR323.3: 심각도 → 종류 → 키 → id)의 앞 500줄까지다. `total`과 `counts`는 자르기 전의 전체 값이다. C48은 처음부터 `total`을 `items`와 따로 두었으므로 모양은 그대로다. "items 수 ≤ total"이라는 뜻만 계약 시험에 더한다(C48 소유는 U32).
- **화면:** 목록이 잘렸으면(`items.length < total`) 펼친 목록 끝에 "전체 n건 가운데 높은 순으로 500건만 보입니다" 한 줄을 둔다(`u11.anomalies.truncated`, 지연 문구). 대시보드 개수는 `counts`·`total`만 읽으므로 자르기의 영향이 없다. 기능 설계 화면 상태표에 없던 상태라 4절 "다른 점"에 적는다.
- **크기 계산:** 특이점 하나는 대략 400~600B(JSON)다. 키 길이 50~100자 기준이고, 결정 대기는 제목 120자가 더해져 약 700B다. 500줄이면 최대 약 350KB이므로 1 MB 안이다. 키가 `MAX_KEY_LENGTH`(4,096자)에 가까운 비정상 입력은 줄 수 상한만으로는 바이트가 묶이지 않는다. 이 경우는 기존 경로들처럼 키 길이 상한을 따른다. 1 MB 판정은 5절의 설계 세계(현실적인 키 길이)에서 한다.
- **규모 목표와의 관계:** 64 KiB는 파일 하나를 읽는 상한이다(NFR2.321). 그 안의 모든 행은 판정에 들어가 `total`·`counts`에 세어지고, 답에 실리는 줄만 500줄로 묶인다.

## 5. perf 시험 설계 (NFR1.321~1.325)

- 파일은 `tests/u32-anomalies/server/perf/anomalies.perf.test.ts` 하나다. `vitest.config.ts`에서 perf 프로젝트 include에 더하고, server 프로젝트 exclude에도 같은 경로를 더한다(U23·U25와 같음. 빠뜨리면 server 풀에서도 돌아 한도가 흔들린다). perf 그룹의 7번째 파일이고, 한 번에 한 파일씩 돈다(`fileParallelism: false`).
- **세계: U32 전용 `tests/u32-anomalies/fixtures/anomaly-world.ts`.** 검토 지적(Major 2)에 따라 다시 정했다. U23 `insightsWorld`의 문은 실제가 아니라 미리 준비한 상태로 답하는 가짜다(파일 머리 설명). 또 그 스냅샷은 인텐트 2,000개를 스페이스 하나에 모두 `complete`로 둔다. 그래서 U32에는 맞지 않는다. U12 `heroWorld`는 고치지 않는다. 고정 seed로 만든 세계는 다음과 같다.

  | 항목 | 값 |
  |---|---|
  | 인텐트 | 2,000. 프로젝트 20개 × 스페이스 10개 = 스페이스 200개(`github.com/demo-scale/p<i>/s<j>`)에 10개씩 |
  | 상태 | 60% 진행 중(1,200), 40% 완료(BR322.1이 완료를 뺌) |
  | 실행 | 인텐트마다 20개. 진행 중 인텐트는 마지막 실행이 열려 있다. 그중 25%는 승인 대기(`awaitingApprovalAt`)이고, 열린 시간은 asOf 전 0~10일에 고르게 퍼진다. 끝난 실행의 대기 구간은 0~96시간이다 |
  | 이벤트 | 인텐트마다 50개. 진행 중 인텐트의 10%는 한 단계에 R 2~3회, 5%는 `personBasis: 'unresolved'` 승인, 5%는 처리 안 된 지적이 있다 |
  | 비용 | 진행 중 인텐트마다 `cents`. 3%는 스페이스 중앙값의 2~5배, 2%는 `null` |
  | 추적 | 진행 중 인텐트의 10%가 `brokenCount` 1~12, 10%가 `traceState: 'none'` |
  | 결정 필요 행 | 스페이스마다 2행(400행). 스냅샷 `workspaces[].spaces[].decisionRows`에 싣는다 |
  | asOf | 고정 `2026-11-04T00:00:00Z`(샘플 모드와 같은 방식) |

  어림 합계는 약 2,000건이다. 체류 약 630, 결정 대기(게이트 300 + 행 400), R 120, 추적 120, 사람 대기, 실명 없는 승인 60, 지적 60, 비용 약 36이다. 그래서 조직 답은 500줄로 잘리고(4절) 약 300KB다.
- **문:** U23처럼 가짜 문이 준비한 상태로 답한다(`scopeRuns`·`scopeEvents`·`timeline`·`intentCosts`·`list`·`listIntents`). 실제 U4 시간선 만들기는 그 문 단위의 perf 시험이 이미 잰다. 재는 구간에 드는 것은 이 단위의 일이다. 입력 만들기, 판정, id 해시, 정렬, 범위 색인, 자르기, 직렬화다.
- **세계가 판정을 실제로 지나는지:** 시험 첫머리에서 조직 답의 `counts` 합이 500보다 크다는 것과, 종류 여덟 각각의 전체 수(시험용으로 서비스의 마지막 목록에서 셈)가 0이 아니라는 것을 단언한다.
- 측정: U23 `medianOf`와 같다(예열 1회, 5회 중앙값, `FACTOR = CI ? 2 : 1`). cold는 회마다 `service.clearMemo()`, warm은 적중이다. 조직·스페이스·인텐트 세 범위를 잰다. `builds` 수로 cold는 매번 계산하고 warm은 계산하지 않는다는 것을 단언한다(NFR1.326). 조직 답은 `items.length === 500`이고 바이트가 1 MB 이하다.
- 판정만: `detectAnomalies`를 1,000 인텐트와 2,000 인텐트 입력으로 각각 5회 재서, 2,000은 100ms 이하이고 중앙값 비가 2.5 이하인지 본다(NFR1.325). 입력 만들기는 재는 구간 밖이다.
- 맨 첫 요청(모든 슬롯이 빔)의 시간은 로그에만 적는다(U23과 같음).

## 6. 진입 묶음과 지연 청크 (NFR8.321, NFR8.322)

**진입에 드는 것** (U24 `register.ts`·`boundary.tsx` 방식):

- `src/web/u11-briefing/register.ts`: 자리 셋의 등록
- `boundary.tsx`: `LazyPlace` 감싸개 셋과 고정된 `import('./AnomalySlot.tsx')`·`import('./AnomalyCount.tsx')`
- `messages.ts`: 등록 문구 세 개씩(ko·en). `u11.anomalies.loading`·`failed`·`retry`로, LazyPlace의 texts다
- 웹 u3·u4에 더하는 `NumberSlot` 세 줄과 `SLOT_OWNERS` 세 줄

**청크 `anomalies`에 드는 것:**

- `AnomalySlot`·`AnomalyList`·`AnomalyRow`·`AnomalyCount`·`EnableLink`
- `part-messages.ts`: 종류 여덟, 심각도 셋, 근거 이름, 상태 문구, 켜는 링크. U24 `PART_MESSAGES`·`usePartT` 방식이고, 언어를 바꾸면 등록 문구처럼 바뀐다
- 요청 함수(`apiGet` 호출, C48 타입)

**빌드 설정:**

- `vite.config.ts`에 `isAnomaliesModule(id)` 그룹 `anomalies`를 더한다. `priority: -2`, `includeDependenciesRecursively: false`로 다른 지연 청크와 같다.
- `scripts/check-bundle.mjs`에 `ANOMALIES_CHUNK = 'anomalies'`와 `ANOMALIES_LIMIT_BYTES = 16_384`(시작값)를 더하고 `CHART_CHUNKS`에 넣는다. 그러면 dynamicImports로만 닿는지도 함께 확인된다. 실측 뒤 U21처럼 줄인다.
- 0건 상태는 U28 `LazyEmptyState`(청크 `empty-states`)를 그대로 쓴다. 이 청크는 그 청크를 가져오기만 하고 품지 않는다.

**흉내 측정(코드 생성 첫 단계):** 등록·감싸개·문구 셋만 있는 빈 부품으로 빌드해 Node 26·22 진입 차이를 잰다. 600B를 넘으면 아래 순서로 줄인다. 넘지 않으면 그대로 간다.

1. 감싸개 셋을 `kind` 속성 하나의 감싸개 하나로 합친다.
2. 대시보드 개수 자리를 목록 자리와 같은 청크 진입점 하나로 묶는다.

지금 여유가 7,822B(Node 22)라 한도에는 닿지 않는다. 600B는 이 단위가 쓰는 몫의 상한이다.

**서버 코드:** 웹 묶음에 들지 않는다. 기존 `webServerImports` 규칙과 이 단위의 새 경계(security-design.md 2절)가 막는다.
