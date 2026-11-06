# 성능 설계 — U12 대시보드 핵심 지표 영역

> 입력: `construction/u12-dashboard-hero/nfr-requirements/{performance-requirements.md, scalability-requirements.md, observability-requirements.md}`(NFR1.21~NFR1.30, NFR10.21), `construction/u12-dashboard-hero/functional-design/rules.md`(BR88.1~BR88.7), `inception/contract-design/contract-summary.md`(C19, C20, C28), 지금 코드 `src/server/u4-decisions-time/index.ts`(IndexSlot: 스냅샷·매핑 버전 키, timeline() 첫 사용 때 만듦), `src/server/u5-cost/{index.ts, ledger/period.ts, ledger/summary.ts, ledger/stage-costs.ts}`(view(), createPeriod의 localDate·contains, viewIntent, StageCost.completedAt = UTC ISO), `src/server/u8-reports-analytics/{index.ts, routes.ts}`, `tests/u8-reports-analytics/{fixtures/synthetic.ts, fixtures/u8-setup.ts, server/scale.test.ts}`, 지난 인텐트 U4 NFR1.37(찾기 캐시 없음 1초 — 전체 색인 만들기 포함)·U5 NFR1.45(비용 캐시 없음 800ms = U3 300ms + 묶음 500ms), 첫 리뷰(`reviews/review-01.md`, NOT-READY: Major 3·Minor 7 — 모두 반영. 리뷰어 측정: 실행 40,000·사건 120,000을 `humanWaitIntervals`·`splitByWeeks`로 한 번 훑기 약 130ms).

## 1. 계산 한 번의 모양 (NFR1.21, NFR1.27)

```
compute(weeks, now, slot, cost):           # 캐시 없음
  byRun  = group slot.scopeEvents() by stageRunId     # O(E), ms 파싱 한 번
  for run in slot.scopeRuns() if counted:             # O(R)
    span -> splitByWeeks(weeks) -> elapsed[0..7]
    humanWaitIntervals([run], byRun[run], now) -> wait[0..7]
  for e in events (ms parsed): week index -> human/traced/auto/approvals[0..7]
  cents[0..7] = cost.weekly(...)                       # 2절
  keep lastWeekRuns   = runs whose span end ≥ weeks[7].startMs (open runs included)
  keep lastWeekEvents = events with ms ≥ weeks[7].startMs
```

- 사건은 실행별로 미리 묶어 `humanWaitIntervals`를 실행마다 그 실행의 사건만으로 부른다(전체를 넘기면 R × E).
- 주 찾기는 정렬된 주 시작 8개 비교 — 상수. 결과는 주 8칸 수 배열뿐이고 실행·사건을 복사·정렬하지 않는다(NFR1.26).
- **계산 몫 예산**: 캐시 없는 계산(U4·U5 답을 받은 뒤 JSON 직렬화 전까지)은 로컬 500ms 이하로 잡는다(리뷰어 측정 130ms + 사건 파싱·비용 훑기 여유). 그래야 첫 요청(4절) 합이 2초 안에 든다. 경로 전체 1초(NFR1.21)는 이 예산 + 직렬화 + 경로 비용이다.

## 2. U4·U5 문 (C20)

| 문 | 설계 |
|---|---|
| `IndexSlot.scopeRuns(intentKeys?)` | 인자 없으면 슬롯의 모든 인텐트 timeline(이미 있으면 그것, 없으면 그때 만듦)의 runs를 한 배열로 이어 슬롯에 기억해 두고 같은 배열을 돌려준다(읽기 전용 타입). 인자가 있으면 그 인텐트만 새로 이어 돌려주고 기억하지 않는다 |
| `IndexSlot.scopeEvents(intentKeys?)` | 같은 방식으로 events |
| `CostLedger.weekly(weekStarts, lastDay)` | 위치 `src/server/u5-cost/ledger/weekly.ts`(순수 함수 `weeklyCents(view, period, ranges)`) + `index.ts`의 얇은 메서드. `view()`(지난 순서)로 `{ snapshot, bundle, intents }`를 얻고, **`summary()`와 같은 인텐트 집합 `view.intents`를 `viewIntent`와 같은 규칙으로 훑는다**(no-info 인텐트는 0, 금액 모르는 단계는 unknownCount). 날짜는 `periodContext().localDate(iso)`(요청마다 만든 Intl 포맷터 + 메모)로 바꿔 주 범위(날짜 글자 비교)에 넣는다. 답 `{ snapshotId, hasCostEver, weeks }` |

- 같은 규칙이라 "주 하나의 합 = 그 주를 기간으로 고른 `summary()` 합계"가 성립하고, 시험은 두 값을 직접 비교한다(BR88.5).
- `weekly`는 `ranges`가 하나(마지막 주만)일 때 날짜 변환 전에 `completedAt`(ISO 글자)을 주 시작의 UTC ISO 글자와 사전 비교해 그보다 이른 단계를 건너뛴다(ISO 글자는 시각순 비교가 됨). 캐시 있음 요청의 비용 몫이 마지막 주 단계 수에 비례한다.
- `ledger/**`는 지난 U5 95% 경로 기준 대상이라 `weekly.ts`도 그 기준을 받는다(소유자 목록에 u12를 더함 — logical-components 2절).

## 3. 캐시 (BR88.6, NFR1.22, NFR1.26)

- ValueMetrics 안 항목 하나:
  `{ key: snapshotId|mappingVersion|weeks[7].weekStart, pastWeeks: 주 0~6의 elapsedMs·waitMs·human·traced·auto·approvals·cents, hasCostEver, lastWeekRuns, lastWeekEvents }`.
  `lastWeekRuns`·`lastWeekEvents`는 U4 배열 원소를 가리키는 참조 목록(복사 아님)이다. 같은 키 안에서 스냅샷이 바뀌지 않으므로 이 목록도 바뀌지 않는다.
- **캐시 있음 요청**: 앞 일곱 주는 캐시에서 읽고, 마지막 주(weeks[7].startMs ~ now)는 `lastWeekRuns`·`lastWeekEvents`만 훑는다(실행별 사건 묶기도 그 사건들로만). 비용은 `weekly([weeks[7].weekStart], lastDay)`(2절 사전 걸러내기).
  훑는 양은 마지막 주에 닿는 실행·사건 수 — 8주 고르게 흩은 시험 데이터에서 전체의 약 1/8 + 긴·열린 실행이다. 200ms 근거는 이 양(리뷰어 측정 130ms × 약 1/6)과 직렬화이고, 코드 생성의 성능 시험이 실제 값을 코드 요약에 적는다.
- 키는 한 번 읽기 순서(reliability-design 1절)에서 비교를 마친 U4 슬롯의 `snapshotId`·`mappingVersion`과 주로 만든다.
- `now` 뒤 시각으로 적힌 사건은 `lastWeekEvents`에 들어 있다가 now가 지나면 마지막 주에 들어온다(BR88.6).

## 4. 첫 요청과 대시보드 첫 표시 (NFR1.23, NFR1.24)

첫 요청(새 스냅샷)의 시간 = U4 전체 timeline 만들기 + U5 비용 묶음 만들기 + U12 계산. 앞의 둘은 지난 단위의 일이고 지난 규모 시험이 이미 잰다:

| 몫 | 한도 | 어디서 재나 |
|---|---|---|
| U4 전체 timeline(인텐트 2,000개) | 찾기 캐시 없음 1초 안(지난 U4 NFR1.37 — 같은 전체 색인 만들기 포함) | 지난 U4 규모 시험 |
| U5 비용 묶음 | 500ms(지난 U5 NFR1.45·NFR6.45) | 지난 U5 규모 시험 |
| U12 계산 몫 | 500ms(1절 예산) | U12 hero-scale 시험 |
| 합 | ≤ 2초(NFR1.23) | 합산(아래) |

- U12 hero-scale 시험은 대역 문(6절)으로 U12 계산 몫만 잰다. NFR1.23은 위 세 한도의 합으로 판정하고, 세 시험이 모두 `npm run verify`에서 돈다. 진짜 U3·U4·U5를 묶은 2,000개 규모 통합 시험은 두지 않는다 — 실제 감사 기록 형식으로 인텐트 2,000개를 만드는 생성기가 지금 없고, 각 몫이 이미 따로 지켜진다.
- 대시보드는 `/dashboard`와 `/metrics/hero`를 동시에 보낸다. Node는 한 스레드라 동기 계산 동안 다른 요청이 기다린다. 첫 표시 = 첫 요청(≤ 2초) + `/dashboard`(지난 U3 한도 300ms) ≤ 2.3초 < 3초(NFR1.24). 화면 쪽은 `/dashboard`만으로 지난 카드·표를 그린다(화면 시험).
- 계산을 쪼개 다른 요청에 양보하는 방식은 쓰지 않는다(지난 U8과 같은 동기 방식). 측정이 예산을 넘으면 코드 생성에서 값과 함께 다시 정한다.

## 5. 화면 (NFR1.25, NFR10.21)

- HeroSlot은 요청 하나를 지난 U3 `useRequest` 방식(stale 유지)으로 낸다. dataVersion이 바뀔 때만 다시 부른다.
- 진입 묶음: HeroSlot·OnboardingCard는 첫 화면이라 진입 묶음에 들어간다. 새 Cloudscape 부품은 `Alert`·`ExpandableSection` 정도이고 `Table`은 이미 쓰인다. 코드 생성 첫 단계에서 지금 진입 묶음 구성을 재서(U11 리뷰 R-01) 새 부품이 이미 들어 있는지 확인하고 증가분을 코드 요약에 적는다. 6KB를 크게 넘으면 표로 보기 표를 지연 불러오기로 나눈다.

## 6. 성능 시험 (NFR1.21, NFR1.22, NFR1.27)

- **데이터**: `syntheticWorld`는 쓰지 않는다(사건 subkind가 `question-reply`뿐, 질문·게이트·자동 승인·열린 실행이 없어 지표 셋이 0이 됨). U12 생성기 `tests/u12-dashboard-hero/fixtures/hero-world.ts`가 같은 규모(인텐트 2,000개, 인텐트당 실행 20개·사건 50개 — 실행 40,000·사건 100,000, 고정 시드)를 C5 모양으로 직접 만든다: 실행은 8주 안에 고르게(긴 실행 5% 2~10일, 열린 실행 2%, 건너뜀·변경 요청 실행 각 3%), 사건은 질문·답·게이트 승인(사람·미확인)·자동 승인·변경 요청·계획 승인·AI 리뷰를 섞고, 비용 단계는 실행의 70%(금액 모름 5%).
- **문 대역**: ValueMetrics가 받는 문 타입(logical-components 4절)을 따르는 대역 — `decisions.view()`가 `{ snapshotId, mappingVersion, scopeRuns(), scopeEvents() }`, `cost.weekly()`가 생성 데이터로 계산한 답.
- **캐시 비우기**: 시험마다 새 ValueMetrics 인스턴스를 만든다(캐시 없음), 같은 인스턴스로 두 번째 요청(캐시 있음).

| 시험 | 판정 |
|---|---|
| `tests/u12-dashboard-hero/server/hero-scale.test.ts` 캐시 없음 | 계산 몫 중앙값(워밍업 1 + 5) ≤ 500ms, 경로 응답 전체(fastify inject) ≤ 1,000ms |
| 같은 파일 캐시 있음 | 경로 응답 전체 중앙값(워밍업 1 + 7) ≤ 200ms |
| 같은 파일 크기 비교 | 인텐트 200개·2,000개 각각 5번 최소값, 작은 쪽 하한 5ms, 2,000개 ≤ 12 × 200개 |

- CI 판정은 지난 U8과 같은 `process.env.CI === 'true'`이면 한도 두 배.
- 다른 성능 시험 파일과 병렬 워커에서 겹칠 수 있다(Vitest 파일 병렬). 그래서 판정을 잡음에 강하게 한다: 중앙값·최소값, 워밍업, CI 두 배. 지난 U4·U5·U8 규모 시험도 같은 조건에서 돈다.
