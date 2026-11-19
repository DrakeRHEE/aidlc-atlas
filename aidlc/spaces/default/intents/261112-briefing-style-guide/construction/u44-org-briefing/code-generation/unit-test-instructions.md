# 단위 시험 안내 — u44-org-briefing

## 러너·설정

지금 쓰는 Vitest(server·web·perf)와 Playwright를 그대로 쓴다. 새 러너와 새 의존은 없다.

- **server 프로젝트**(node)의 `.test.ts`
  - 대상: 계약, `org-pack`·`fact-drafts`·`prompt` 순수 함수, 웹 순수 파일 `org-line-state`, 재료 모으기 org, 특이점 문, 캐시 형식, 샘플, 경로, 서비스(메모·동시·셈·개인정보·되돌리기·토큰), 로그
  - 위치: `tests/u44-org-briefing/server/`
  - `vitest.config.ts` server `include`에 `tests/u44-org-briefing/server/**/*.test.ts`를 더한다.
  - 모든 파일의 첫 두 줄은 `installNoNetwork()`(U35 `tests/u35-bedrock-client/fixtures/no-network.ts`)다.
- **web 프로젝트**(jsdom + Testing Library, `.test.tsx`만)
  - 위치: `tests/u44-org-briefing/web/**/*.test.tsx`
  - 대상: 조직 줄, 팀 링크, 패널 나누기
- **perf**
  - 새 파일은 없다. `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts`에 조직 항목 셋을 더한다. 파일 수는 10 그대로다.
  - 세계는 `tests/u44-org-briefing/fixtures/org-world.ts`(사람 300명, 라벨 10%에 이름)다.
- **가짜와 주입**
  - 서비스 시험: U33 `briefingWorld()`를 감싼 조직 세계, 가짜 포트, 주입한 섹션 저장소(장부)
  - 이전 판 캐시 형식: U36 `rollback.test.ts` 방식의 고정 사본
- **바깥 호출:** 없다. 데이터는 데모 데이터와 시험 파일 안에서 지어낸 값뿐이다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u44-org-briefing
npx vitest run --project web tests/u44-org-briefing
npx vitest run --project perf tests/u33-briefing-thread
npx playwright test tests/e2e/u44-org-briefing
```

첫 시험을 쓰기 전에 빈 폴더에서 앞의 두 명령이 "no test files"로 끝나는지 확인한다.

경로 커버리지는 아래 명령으로 잰다. 이 단위가 소유하는 PATH_TARGETS는 둘이다.
- `src/server/u11-briefing/briefing/org-pack.ts`
- `src/web/u11-briefing/briefing/org-line-state.ts`

```bash
npx vitest run --coverage tests/u44-org-briefing
```

U33이 소유하는 경로는 U33 단독 실행으로 잰다. 둘 다 95% 이상이어야 한다.
- `src/server/u11-briefing/briefing/fact-pack.ts`
- `src/server/u11-briefing/briefing/fact-drafts.ts`(새, 소유 u33)

```bash
npx vitest run --coverage tests/u33-briefing-thread
```

## 영향받는 기존 시험

```bash
npx vitest run tests/u33-briefing-thread tests/u34-briefing-privacy tests/u35-bedrock-client tests/u36-briefing-controls tests/u32-anomalies tests/u43-space-status-glossary tests/u39-screens-shell-dashboard tests/u24-value-dashboard tests/u12-dashboard-hero
npx playwright test tests/e2e/u32-anomalies tests/e2e/u39-screens-shell-dashboard tests/e2e/u43-space-status-glossary tests/e2e/u24-value-dashboard
npx playwright test tests/e2e/u46-empty-states tests/e2e/u5-cost tests/e2e/u6-governance tests/e2e/u7-demo tests/e2e/u8-reports-analytics tests/e2e/u9-traceability
```

마지막 줄은 U44 뒤에 도는 명세들이다. 첫 서버 상태가 새지 않는지 본다. 폴더 이름은 Step 1에서 실제 이름으로 확인한다.

## 끝에

`npm run verify`를 끝까지 돌린다. 녹색이 아니면 시험을 약하게 하지 않고 고친다.
