# 단위 시험 안내 — u30-shared-helpers

## 러너·설정

지금 쓰는 Vitest 체계를 그대로 쓴다. 새 러너와 새 의존은 없다.

- 순수 `.test.ts`(서버 재시도 헬퍼, 가져오기 정적 시험)는 **server 프로젝트**(node 환경)에서 돈다.
- 훅·부품 `.test.tsx`는 **web 프로젝트**(jsdom + Testing Library)에서 돈다.
- 이 단위의 새 시험은 `tests/u30-shared-helpers/{server,web}/` 아래에 둔다. `vitest.config.ts`의 include에 두 줄을 더한다(계획 Step 1).
- 새 e2e 명세는 만들지 않는다. 옮긴 자리는 기존 e2e가 확인한다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u30-shared-helpers
npx vitest run --project web tests/u30-shared-helpers
```

첫 시험을 쓰기 전에 두 명령이 도는지 확인한다. 기존 러너이므로 include 등록만 확인하면 된다. 새 폴더에 시험이 없으면 "no test files"로 끝나야 한다.

경로 커버리지(이 단위가 소유하는 PATH_TARGETS 세 곳)는 따로 이 명령 하나로 잰다. 뒤에 다른 단계를 두지 않는다.

```bash
npx vitest run --coverage tests/u30-shared-helpers
```

## 코드 생성 중의 회귀 확인 (이 단위가 고치는 코드를 덮는 기존 시험)

아래는 다른 단위 폴더의 시험이다. Build and Test는 그 단위의 명령으로 이미 돌리므로 여기서 다시 돌리지 않는다. 코드 생성 중에 옮긴 파일을 확인할 때만 쓴다. 대상 목록은 계획의 "기준선 단언 수" 표다.

```bash
npx vitest run tests/u3-hierarchy-people/server/cache.test.ts tests/u4-decisions-time/server/index.test.ts tests/u4-decisions-time/server/events.test.ts tests/u5-cost/server/index.test.ts tests/u6-governance/server/index.test.ts tests/u7-demo/server/routes.test.ts tests/u8-reports-analytics/server/routes.test.ts tests/u8-reports-analytics/server/period.test.ts tests/u13-cost-report-charts/server/snapshot-retry.test.ts tests/u13-cost-report-charts/server/routes.test.ts tests/u12-dashboard-hero/server/retry.test.ts tests/u12-dashboard-hero/server/routes.test.ts tests/u23-value-server/server/routes.test.ts tests/u23-value-server/server/hero-consistency.test.ts tests/u25-report-chips/server/hero-delta-route.test.ts tests/u21-polish-spread/server/spread-route.test.ts tests/u16-plugin-adoption/server/adoption-agreement.test.ts tests/u9-traceability/server/trace-index.test.ts tests/u10-visual-kit/server/vitest-config.test.ts
npx vitest run tests/u13-cost-report-charts/web/cost-charts.test.tsx tests/u13-cost-report-charts/web/report-charts.test.tsx tests/u6-governance/web/slots.test.tsx tests/u11-intent-detail/web/summary-tab.test.tsx tests/u18-metric-cards-dashboard/web/card-replacements.test.tsx
npx playwright test tests/e2e/u13-cost-report-charts tests/e2e/u4-decisions-time tests/e2e/u6-governance
```

## 예상 시험 (약 30)

| 파일 | 내용 | 수 |
|---|---|---|
| server/stable.test.ts | 첫·셋째 시도에 값(같은 객체, 시도 수), RETRY 뒤 다시, 다섯 번 RETRY → 정책 오류 그대로, 시도가 던지면 그대로(이후 시도 없음), maxAttempts 2, maxAttempts 0·−1·1.5 → RangeError, 몸통 안 저장소 경쟁, 인자·정책 키 고정 | ~9 |
| server/helper-imports.test.ts | 세 헬퍼 파일에 금지 목록(`fetch(`·`XMLHttpRequest`·`WebSocket`·`'node:`·`child_process`) 없음, `stable.ts` import 0개, `src`에 `TWIN FILE` 0건 | ~3 |
| web/use-resource.test.tsx | 기능 명세 3절 상태 전이 일곱 줄, 로그 S1~S3, 중지 S4, dataVersion·reload, 사라짐, share 나눠 받기·실패 뒤 같은 키 다시 마운트·201번째 키 지움, U4·U6 옛 훅과 같은 결과 | ~12 |
| web/lazy-place.test.tsx | 불러오는 중(aria-live·testid), props 전달, 청크 실패 → 다시 시도, 그리기 실패 로그 S5, 두 자리 따로, 문구 키 전달 | ~6 |

## 커버리지 목표

- 새 파일 세 곳(`src/server/snapshot/stable.ts`, `src/web/app-shell/use-resource.ts`, `src/web/app-shell/LazyPlace.tsx`)을 PATH_TARGETS에 95%, 소유 `u30-shared-helpers`로 올린다. 위 커버리지 명령으로 이 단위의 시험만으로 95% 이상임을 확인하고, 실측을 코드 요약에 적는다.
- 프로젝트 전체 줄 커버리지 80%는 Build and Test가 전체 시험으로 확인한다. 단위 한정 실행에서 모든 시험이 통과했는데 전체 임계값 때문에만 실패하면, 그것은 시험 실패가 아니다. 이 단위의 결과와 함께 그렇게 적는다.

## 모킹·시험 데이터

- 모든 값은 지어낸 것이다. 서버 헬퍼 시험은 가짜 시도 함수와 가짜 저장소(`{ get(): { snapshotId } }`) 객체를 쓴다.
- 화면 시험은 `ShellContext`를 시험용 값(`dataVersion`, `lang`)으로 감싼다(기존 화면 시험의 도우미를 그대로 쓴다). load는 `vi.fn`이 만든 promise이고 직접 풀거나 거절한다.
- 콘솔은 `vi.spyOn(console, 'error' | 'warn' | 'log')`로 본다. 표본 글자 `U30-SECRET-SAMPLE`을 오류 메시지·응답에 넣고, 콘솔 인자를 이은 문자열에서 0건임을 확인한다.
- share 표는 모듈 상태라, 시험마다 다른 키 접두사를 써서 서로 섞이지 않게 한다.
- 지연 부품 시험은 `load`에 `() => Promise.resolve({ default: Fake })` 또는 거절하는 함수를 넘긴다(지금 U13 시험과 같은 방식).
- 기존 시험의 기대값을 옮길 때는 단언 수를 유지하고 이유를 기록한다(NFR5.301·5.302).
