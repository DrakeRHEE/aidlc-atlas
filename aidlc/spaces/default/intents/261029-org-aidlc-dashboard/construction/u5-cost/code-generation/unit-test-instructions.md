# 단위 시험 안내 — U5 비용

> 입력: `code-generation-plan.md`(Testing Contract: test-after, Standard, 줄 커버리지 80%), `construction/u5-cost/infrastructure-design/cicd-pipeline.md`(Vitest include·경로 기준, 고정 입력, 끝-끝), `construction/u5-cost/nfr-design/reliability-design.md`, `construction/u5-cost/nfr-requirements/tech-stack-decisions.md`.

## 시험 도구

- **Vitest** + `@vitest/coverage-v8`. U5 시험은 기존 프로젝트에 들어간다(`vitest.config.ts` include를 넓힘):
  - `server`: `tests/u5-cost/server/**/*.test.ts`(memory 제외), `tests/u5-cost/web/**/*.test.ts`(DOM 없는 화면 쪽 순수 함수)
  - `memory`: `tests/u5-cost/server/memory/**/*.test.ts`(`--expose-gc`)
  - `web`: `tests/u5-cost/web/**/*.test.tsx`
- **Playwright**(chromium) + `@axe-core/playwright`: `tests/e2e/u5-cost/**`.
- 새 의존 없음. 처음 한 번: `npm install`, `npx playwright install --with-deps chromium`.

## 이 단위의 시험 실행 명령

아래 명령은 모두 이 단위의 시험만 돈다. 저장소 루트에서 실행한다.

1. 단위·통합 시험(모든 Vitest 프로젝트 중 U5 경로만):

   ```bash
   npx vitest run tests/u5-cost
   ```

2. 끝-끝 시험(비용 화면, 칸, 기간·범위, 접근성):

   ```bash
   npx playwright test tests/e2e/u5-cost
   ```

3. 커버리지 측정(줄 커버리지 기준이 있는 명령이라 따로 둔다):

   ```bash
   npx vitest run tests/u5-cost --coverage
   ```

1번은 첫 시험 단계(Step 4) 전에 Step 2에서 고정 입력 확인 시험 하나로 돌아가는지 확인한다.

이 단위는 `main.ts`, `eslint.config.js`, `vitest.config.ts`와 칸이 채워지는 U3 화면 시험을 고치므로, 코드 생성 끝에 `npm run verify`로 전체를 확인한다(Step 12). 그 명령은 이 안내의 단위 범위 명령이 아니다.

## 기대 커버리지

- 줄 커버리지 **80% 이상**은 프로젝트 전체 기준이다(team.md Testing Posture, `vitest.config.ts` `thresholds.lines: 80`). Build and Test가 전체 시험으로 판정한다.
- **이 단위의 경로 목표**: `src/server/u5-cost/ledger/**` 줄 커버리지 95% 이상(`thresholds`의 글롭 키, NFR9.12). 3번 명령이 이 경로 목표를 판정한다.
- 3번은 U5 시험만 돌리므로 U1~U4 파일이 덜 덮여 전체 기준만으로 실패할 수 있다(U4 `time-rules` 95% 경로 기준도 U5 시험만으로는 덮이지 않아 실패할 수 있다). 시험이 모두 통과했는데 그 기준들만으로 실패하면 그 사실을 이 단위의 시험 결과에 적는다(실패한 시험이 아님). 기준값은 낮추지 않는다.

## 흉내(mock)·대역 지침

- **스냅샷**: 묶음·합계 시험은 파일을 읽지 않고 `fixtures/cost-builder.ts`·`synth-cost.ts`가 만든 스냅샷 인텐트·`IntentSummary`와 `fixtures/real-shape/`의 지어낸 감사 기록 조각을 쓴다(실제 기록 내용은 옮기지 않음).
- **계층**: `summarize`에는 `IntentSummary[]`를 직접 넘긴다. 캐시·스냅샷 맞추기·조직 지정 시험은 실제 U3(`createU3`, 임시 데이터 폴더의 실제 `AppSettings`)와 스냅샷을 매번 바꾸는 가짜 저장소를 쓴다.
- **시간**: `createPeriod({ timeZone, now })`에 시간대와 현재 시각을 넘긴다(가짜 시계 불필요). 성능 시험만 실제 시계(CI 2배 여유).
- **HTTP(앱)**: Fastify `inject`.
- **화면**: API 클라이언트를 시험용 응답으로 바꿔 끼운다. 늦은 응답은 풀지 않은 Promise로.
- **로그**: pino 메모리 스트림. 개인 정보 시험은 `ATLAS_LOG_LEVEL=debug`.
- **린트**: ESLint `ESLint` 클래스의 `lintText`(U4 `lint-boundaries.test.ts` 방식).

## 시험 데이터

- 데모: `demo/workspaces/**`(U1~U4, 비용 기록이 있는 인텐트 4개, 합계 $118.11).
- 고정 입력: `tests/u5-cost/fixtures/real-shape/`(커밋함, `.prettierignore`, 이메일·URL 허용 규칙 시험으로 지어낸 값만 있는지 확인).
- 합성: 설계 한계 규모(인텐트 2,000, 감사 기록 항목 합 20,000, 비용 있는 단계 완료 4,000, 가장 큰 인텐트 클론 30)는 시험 안에서 시드 고정으로 만든다. 저장소에 커밋하지 않는다.
- 실제 사내 데이터는 시험 데이터로도 쓰지 않는다(project.md 금지 규칙).

## 시험 수 (Standard: 구성 요소마다 5~8개, 성질·성능·메모리 시험은 요구 수만큼)

| 구성 요소 | 파일 | 개수 |
|---|---|---|
| 금액 | `server/money.test.ts` | 7 |
| 필드 | `server/fields.test.ts` | 6 |
| 기간 | `server/period.test.ts` | 6 |
| 단계 비용 묶음 | `server/stage-costs.test.ts` | 8 |
| 합계 | `server/summary.test.ts`, `server/summary-levels.test.ts`, `server/summary.property.test.ts` | 8 + 7 + 4 |
| API·캐시 | `server/routes.test.ts`, `server/index.test.ts`, `server/privacy-log.test.ts`, `server/fixtures-check.test.ts`, `server/lint-boundaries.test.ts` | 7 + 6 + 1 + 1 + 4 |
| 성능·메모리 | `server/perf.test.ts`, `server/memory/cost.memory.test.ts` | 4 + 3 |
| 화면 | `web/format.test.ts`, `web/cost-page.test.tsx`, `web/slots.test.tsx`, `web/i18n.test.ts` | 5 + 8 + 6 + 1 |
| 끝-끝 | `e2e/u5-cost/cost.spec.ts` | 7 |
