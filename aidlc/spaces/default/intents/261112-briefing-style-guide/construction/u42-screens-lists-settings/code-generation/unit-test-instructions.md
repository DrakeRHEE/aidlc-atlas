# 단위 시험 안내 — u42-screens-lists-settings

## 러너·설정

지금 쓰는 Vitest(server·web·perf)와 Playwright를 그대로 쓴다. 새 러너와 새 의존은 없다.

- **server 프로젝트**(node)의 `.test.ts`
  - 대상: jsdom이 필요 없는 평문 시험. 토큰 크기 묶음과 `tokens.css` 대조, 정적 시험(30rem·20rem은 토큰 파일에만, u1.css에 px 너비 없음)이다.
  - 위치: `tests/u42-screens-lists-settings/server/`
  - `vitest.config.ts` server `include`에 `tests/u42-screens-lists-settings/server/**/*.test.ts`를 더한다.
- **web 프로젝트**(jsdom + Testing Library)
  - 위치: `tests/u42-screens-lists-settings/web/**/*.test.tsx`
  - `vitest.config.ts` web `include`에 그 줄을 더한다.
  - 대상: `FieldWidth`, `needsConsent`·`limitOf`, 플러그인, 조직 탐색, 설정 컨테이너, 브리핑 저장 흐름, 통제 모듈 불러오기 경계
- **perf:** 새 항목·새 파일이 없다. 파일 수는 10 그대로다.
- **가짜와 주입**
  - 브리핑 설정 시험은 불러오기 함수(성공·실패·두 번째 실패)와 PUT을 주입한다. 서버는 부르지 않는다.
  - 플러그인·탐색 시험은 지금 시험의 데모 형 표본을 쓴다.
- **바깥 호출:** 없다. 데이터는 데모 데이터와 시험 파일 안에서 지어낸 값뿐이다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u42-screens-lists-settings
npx vitest run --project web tests/u42-screens-lists-settings
npx playwright test tests/e2e/u42-screens-lists-settings
```

첫 시험을 쓰기 전에 빈 폴더에서 앞의 두 명령이 "no test files"로 끝나는지 확인한다.

이 단위가 소유하는 PATH_TARGETS는 없다. 새 순수 파일이 없기 때문이다(NFR9.421). 고치는 파일의 줄 커버리지는 전체 실행에서 본다.

```bash
npx vitest run --coverage tests/u42-screens-lists-settings tests/u36-briefing-controls tests/u35-bedrock-client tests/u37-style-foundation
```

## 영향받는 기존 시험

```bash
npx vitest run tests/u6-governance tests/u16-plugin-adoption tests/u19-explorer-master-detail tests/u1-walking-skeleton tests/u3-hierarchy-people tests/u38-shared-components tests/u28-visual-polish tests/u2-ingestion tests/u10-value-insights tests/u35-bedrock-client tests/u36-briefing-controls tests/u37-style-foundation tests/u13-cost-report-charts tests/u31-read-robustness
npx playwright test tests/e2e/u32-anomalies tests/e2e/u33-briefing-thread tests/e2e/u35-bedrock-client tests/e2e/u36-briefing-controls
npx playwright test tests/e2e/u19-explorer-master-detail tests/e2e/u28-visual-polish tests/e2e/u16-plugin-adoption tests/e2e/u6-governance tests/e2e/u38-shared-components
```

둘째 서버를 쓰는 넷(두 번째 줄)은 `resetFakeBriefing`을 고친 직후 먼저 따로 돌린다.

## 끝에

`npm run verify`를 끝까지 돌린다. 녹색이 아니면 시험을 약하게 하지 않고 고친다.
