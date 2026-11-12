# 단위 시험 안내 — u37-style-foundation

## 러너·설정

지금 쓰는 Vitest와 Playwright를 그대로 쓴다. 새 러너와 새 의존은 없다.

- 순수 `.test.ts`(토큰, 판정 함수, 색 조건, 정적 훑기, check-bundle)는 **server 프로젝트**(node)에서 돈다.
- 부품 `.test.tsx`(그래프 지연 자리)는 **web 프로젝트**(jsdom + Testing Library)에서 돈다.
- 새 시험은 `tests/u37-style-foundation/{server,web}/`에 두고, e2e는 `tests/e2e/u37-style-foundation/`에 둔다. `vitest.config.ts`의 include에 두 줄을 더한다(계획 Step 1).

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u37-style-foundation
npx vitest run --project web tests/u37-style-foundation
npx playwright test tests/e2e/u37-style-foundation
```

첫 시험을 쓰기 전에 앞의 두 명령이 도는지 확인한다. 기존 러너라 include 등록만 확인하면 되고, 새 폴더가 비어 있으면 "no test files"로 끝나야 한다. e2e는 `playwright.config.ts`가 직접 `npm run build`를 한다. check-bundle 시험은 `npm run build` 뒤에 의미가 있다.

경로 커버리지(이 단위가 소유하는 PATH_TARGETS 두 곳: `tokens.ts`, `style-rules.ts`)는 따로 아래 명령 하나로 잰다. 이 뒤에 다른 단계를 두지 않는다.

```bash
npx vitest run --coverage tests/u37-style-foundation
```

## 코드 생성 중의 회귀 확인

다른 단위 폴더의 시험은 Build and Test가 그 단위의 명령으로 돌린다. 여기서는 옮긴 파일을 확인할 때만 쓴다. 대상은 계획의 "기준선 단언 수" 표에 있는 파일이다. 예를 들면 다음과 같다.

```bash
npx vitest run tests/u10-visual-kit tests/u28-visual-polish tests/u13-cost-report-charts/server/check-bundle-charts.test.ts tests/u14-polish-fixes/web tests/u7-demo/web tests/u12-dashboard-hero/web tests/u19-explorer-master-detail/web/guide-running.test.tsx tests/u4-decisions-time/web tests/u11-intent-detail/web tests/u27-feed-graph/web tests/u9-traceability/web tests/u16-plugin-adoption/web/format.test.ts tests/u18-metric-cards-dashboard/web/metric-card.test.tsx
npx playwright test tests/e2e/u4-decisions-time tests/e2e/u11-intent-detail tests/e2e/u27-feed-graph tests/e2e/u7-demo tests/e2e/u14-polish-fixes
```

## 예상 시험 (약 45 + e2e 1명세)

| 파일 | 내용 | 수 |
|---|---|---|
| server/tokens.test.ts | 간격 7·글자 7 이름과 값, ts ↔ css 일치, 표지 한 번·표 안의 값 | ~6 |
| server/kebab.test.ts | Blue11200·1300·1700 이름 규칙, 기존 이름은 그대로 | ~4 |
| server/style-rules.test.ts | 규칙별 실패 표본 14·통과 표본 8(계획 Step 7) | ~16 |
| server/static-styles.test.ts | 저장소 훑기 0건, 훑은 파일 ≥ 250, 허용 목록 빈 배열과 머리 주석 | ~3 |
| server/helper-imports.test.ts | 판정·훑기 파일의 가져오기는 읽기뿐 | ~2 |
| server/person-colors.test.ts | 토큰 이름·순서, 굳힌 hex = 테마 값, (a)(b)(c 플러그인)(d)(e), 내림 고정 최솟값 | ~8 |
| server/new-colors.test.ts | 모델 4번, 데이터 중립, shell 대비, top-bar.css 변수 연결, 충돌 셋 | ~6 |
| server/check-bundle-graph.test.ts | decision-graph 등록·dynamic 전용·한도 상수 | ~3 |
| web/lazy-decision-graph.test.tsx | 불러오는 중, 성공, 실패와 다시 시도, 콘솔 이름만 | ~4 |
| e2e: spacing.spec.ts | 대시보드·비용·사람 컨테이너 간격 ≥ 20px(라이트·다크), axe 0 | ~4 |

## 커버리지 목표

- `src/web/app-shell/visual/tokens.ts`와 `src/web/app-shell/visual/style-rules.ts`는 PATH_TARGETS 95%이고 소유는 `u37-style-foundation`이다. 위 커버리지 명령으로 이 단위 시험만으로 95% 이상임을 확인하고, 실측값을 코드 요약에 적는다.
- 프로젝트 전체 줄 커버리지 80%는 Build and Test가 전체 시험으로 확인한다. 단위 한정 실행에서 모든 시험이 통과하고 전체 임계값만 실패하면 시험 실패가 아니다. 그 사실을 결과와 함께 적는다.

## 모킹·시험 데이터

- 판정 함수 표본은 시험 안의 지어낸 글자열이다. 저장소 파일을 고치지 않는다.
- 색 시험은 굳힌 hex(`semantic-colors.css`·`theme-values.ts`)를 비교한다. "굳힌 값 = 설치된 테마 값"은 토큰 이름 시험이 따로 확인한다. 대비·ΔE 식은 U28 도우미(`tests/u28-visual-polish/helpers/delta-e.ts`)와 기존 대비 함수를 쓴다.
- 최솟값 기대값은 굳힌 hex로 잰 값을 내림한 수다. 계획 Step 9 첫머리에서 한 번 재서 정한다. 낮추지 않는다.
- 그래프 지연 자리 시험의 `load`에는 `() => Promise.resolve({ default: Fake })`나 거절하는 함수를 넘긴다(U30 LazyPlace 시험과 같은 방식).
- e2e는 샘플 모드 데이터만 쓴다. 기존 공용 헬퍼(`watchProblems`·`ensureNavigationOpen`·`axe.ts`)를 쓰고, 다크는 `settings.ts`로 바꾼다.
- 기존 시험의 기대값을 옮길 때는 단언 수를 유지하고 이유를 코드 요약에 적는다.
