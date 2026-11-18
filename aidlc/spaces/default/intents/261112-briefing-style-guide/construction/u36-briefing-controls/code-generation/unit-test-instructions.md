# 단위 시험 안내 — u36-briefing-controls

## 러너·설정

지금 쓰는 Vitest(server·web·perf)와 Playwright를 그대로 쓴다. 새 러너와 새 의존은 없다.

- **server 프로젝트**(node)의 `.test.ts`
  - 대상: 순수(`consent-rules`, `usage-window`, `sample-briefings`, `mode`), 저장소(`controls-store`, `usage-ledger`), 되돌리기, 설정 라우트, 미리보기, POST 순서·동시성·셈·중단, 샘플, 흉내, 로그, 린트, 묶음
  - 위치: `tests/u36-briefing-controls/server/`
  - `vitest.config.ts` server `include`에 `tests/u36-briefing-controls/server/**/*.test.ts`를 더한다.
  - 모든 파일의 첫 두 줄은 `installNoNetwork()`(U35 `tests/u35-bedrock-client/fixtures/no-network.ts`)다.
- **web 프로젝트**(jsdom + Testing Library)
  - 위치: `tests/u36-briefing-controls/web/**/*.test.tsx`
  - 대상: 카드, 미리보기 모달, 막힘 경고, 설정 부분, 동의 모달
- **perf**
  - 새 파일은 없다. `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts`에 항목 셋을 더한다. 파일 수는 10 그대로다.
  - 세계는 그 파일의 `briefingWorld()`(인텐트 2,000)와 고른 인텐트다.
- **가짜와 주입**
  - 서비스 시험: `testPort`(U33 `fixtures/briefing-doors.ts`), `briefingSetup`
  - 요청 본문 확인: `realTestPort`·`captureHandler`(U35 fixtures)
  - 장부·설정 쓰기 실패와 지연: 주입한 섹션 저장소
- **바깥 호출:** 없다. 데이터는 데모 데이터와 시험 파일 안에서 지어낸 값뿐이다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u36-briefing-controls
npx vitest run --project web tests/u36-briefing-controls
npx vitest run --project perf tests/u33-briefing-thread
npx playwright test tests/e2e/u36-briefing-controls
```

첫 시험을 쓰기 전에 빈 폴더에서 앞의 두 명령이 "no test files"로 끝나는지 확인한다.

경로 커버리지는 아래 명령으로 잰다. 이 단위가 소유하는 PATH_TARGETS는 다섯이다.
- `src/server/u11-briefing/briefing/consent-rules.ts`
- `src/server/u11-briefing/briefing/usage-window.ts`
- `src/server/u11-briefing/briefing/sample-briefings.ts`
- `src/server/u11-briefing/briefing/mode.ts`
- `src/server/u11-briefing/briefing/usage-ledger.ts`

```bash
npx vitest run --coverage tests/u36-briefing-controls
```

이 단위가 고치지만 소유하지 않는 경로는 소유 단위 시험으로 잰다.
- U33 소유: `briefing/service.ts`·`routes.ts`
- U35 소유: `settings-rules.ts`·`settings-store.ts`·`settings-routes.ts`

```bash
npx vitest run --coverage tests/u33-briefing-thread tests/u35-bedrock-client tests/u36-briefing-controls
```

## 영향받는 기존 시험

```bash
npx vitest run tests/u33-briefing-thread tests/u34-briefing-privacy tests/u35-bedrock-client tests/u31-read-robustness tests/u32-anomalies tests/u13-cost-report-charts tests/u28-visual-polish tests/u10-visual-kit
npx playwright test tests/e2e/u32-anomalies tests/e2e/u33-briefing-thread tests/e2e/u35-bedrock-client
```

e2e 폴더 이름은 Step 1 훑기에서 실제 이름으로 확인한다.

## 끝에

`npm run verify`를 끝까지 돌린다. 녹색이 아니면 시험을 약하게 하지 않고 고친다.
