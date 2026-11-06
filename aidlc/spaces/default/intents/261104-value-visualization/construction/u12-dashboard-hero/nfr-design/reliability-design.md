# 신뢰성 설계 — U12 대시보드 핵심 지표 영역

> 입력: `construction/u12-dashboard-hero/nfr-requirements/reliability-requirements.md`(NFR6.21~NFR6.24, NFR6.26, NFR7.21, NFR7.22, NFR8.22), `observability-requirements.md`(NFR6.25), `construction/u12-dashboard-hero/functional-design/{rules.md BR88.6·BR88.7·BR89.2·BR89.4, functional-spec.md 2.1}`, 지금 코드 `src/server/u8-reports-analytics/index.ts`(MAX_ATTEMPTS 5, ReportRetryError), `src/shared/time-rules/{segments.ts, calendar.ts}`.

## 1. 한 스냅샷 읽기 (NFR6.22)

```
for attempt in 0..4:
  id = store.get().snapshotId
  slot = await decisions.view()          # U4 IndexSlot
  cost = await cost.weekly(weekStarts, lastDay)
  # no await below
  if store.get().snapshotId != id or slot.snapshotId != id or cost.snapshotId != id: continue
  compute (cache lookup by key from slot)
  return
throw HeroRetryError  -> 409 READ_IN_PROGRESS, log hero-retry-exhausted
```

지난 U8 `summary()`와 같은 순서다. 주와 lastDay는 시도 전에 now 하나로 정한다.

## 2. 캐시 바꾸기 (NFR6.26)

- 계산은 지역 변수에 새 항목을 다 만든 뒤 마지막 한 줄에서 `this.cache = entry`로 바꾼다. 계산 중 예외면 그 줄에 닿지 않아 지난 항목이 그대로 남는다.
- 바꾸기 직전 `store.get().snapshotId === entry.snapshotId`를 다시 본다(동기 계산이라 1절 비교 뒤 바뀔 수 없지만, 앞으로 계산이 쪼개져도 옛 결과가 새 항목을 덮지 않게 두는 지킴).
- 시험: 계산 도중 던지는 대역 → 다음 요청은 지난 캐시를 씀, 옛 snapshotId로 만든 항목 → 캐시에 안 들어감.

## 3. 기록 문제 (NFR6.21, NFR8.22)

- U4가 주는 실행·사건만 쓴다. `runSpan`은 끝이 시작보다 이르면 길이 0으로 다룬다(지난 규칙) — 이 단위는 `Math.max(0, …)`를 한 번 더 거쳐 주별 합이 음수가 되지 않게 한다. occurredAt을 읽지 못한(NaN) 사건은 어느 주에도 넣지 않는다.
- 서머타임: 주 경계는 `weekStartsOf`(Intl 부품으로 월요일 0시를 찾음), 자르기는 `splitByWeeks`(UTC ms 차이) — 전환 주는 167·169시간이 그대로 들어간다. 시험은 `America/New_York`에서 3월·11월 전환 주에 걸친 실행.

## 4. 화면 (NFR6.23, NFR6.24)

- HeroSlot은 자기 요청만 실패 상태로 간다. 대시보드 본체는 `/dashboard` 응답만 기다린다(자리 부품은 따로 그려짐 — 지난 숫자 자리 방식).
- 다시 읽기 실패 때 지난 값을 버리고 error(BR89.4).
- localStorage 예외는 `onboarding.ts`에서 삼킴 → 닫지 않음으로 보고, 닫기는 컴포넌트 상태로만 숨김.

## 5. 호환 (NFR7.21, NFR7.22)

- U4 `index.ts`·U5 `index.ts`에는 메서드를 더하기만 하고 기존 메서드·타입을 바꾸지 않는다. U8의 기존 `ReportsAnalytics`·캐시는 건드리지 않고 ValueMetrics를 옆에 따로 만든다(C28).
- 대시보드 배치가 바뀌어 지난 시험 기대값이 바뀌면(빈 기록 안내 testid 등) 이유를 코드 요약에 남기고 값만 고친다. 시연 8장면 끝-끝은 그대로 돌아야 한다.
