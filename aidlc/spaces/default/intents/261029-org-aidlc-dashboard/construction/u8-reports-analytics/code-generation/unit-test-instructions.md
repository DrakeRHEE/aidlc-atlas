# 단위 시험 안내 — U8 보고와 분석

> 입력: `code-generation-plan.md`(Testing Contract: test-after, Standard, 줄 커버리지 80%), `construction/u8-reports-analytics/infrastructure-design/cicd-pipeline.md`(Vitest include, 경로 기준, 샘플 조각 순서, 끝-끝, 기존 시험 목록), `construction/u8-reports-analytics/nfr-design/reliability-design.md`(NFR8.8 시간대 시험, NFR9.15), `construction/u8-reports-analytics/nfr-requirements/tech-stack-decisions.md`.

## 시험 도구

- **Vitest** + `@vitest/coverage-v8`. U8 시험은 기존 프로젝트에 들어간다(`vitest.config.ts` include를 넓힘):
  - `server`: `tests/u8-reports-analytics/server/**/*.test.ts`, `tests/u8-reports-analytics/web/**/*.test.ts`(DOM 없는 순수 함수: csv, markdown, escape, filename, pages, i18n)
  - `web`: `tests/u8-reports-analytics/web/**/*.test.tsx`
- **Playwright**(chromium) + `@axe-core/playwright`: `tests/e2e/u8-reports-analytics/**`. 끝-끝은 `npm run build` + `npm run serve`(CSP가 걸린 실제 빌드)로 돈다.
- 새 의존은 실행용 둘(html-to-image, jsPDF)뿐이고 시험 도구는 그대로. 처음 한 번: `npm install`, `npx playwright install --with-deps chromium`.

## 이 단위의 시험 실행 명령

아래 명령은 모두 이 단위의 시험만 돈다. 저장소 루트에서 실행한다.

1. 단위·통합 시험(모든 Vitest 프로젝트 중 U8 경로만):

   ```bash
   npx vitest run tests/u8-reports-analytics
   ```

2. 끝-끝 시험(보고 화면, 내보내기 네 형식, 분석 탭, 접근성, CSP 위반 감시):

   ```bash
   npx playwright test tests/e2e/u8-reports-analytics
   ```

3. 커버리지 측정(줄 커버리지 기준이 있는 명령이라 따로 둔다):

   ```bash
   npx vitest run tests/u8-reports-analytics --coverage
   ```

1번은 첫 시험 단계(Step 4) 전에 Step 2에서 기간 계산 시험 하나로 돌아가는지 확인한다.

이 단위는 샘플 조각·C12·U4·U7·앱 틀 CSP를 고치고 기대값이 바뀌는 U1~U7 시험을 고치므로, Step 4에서 `npm test`와 `npm run test:e2e`를, 코드 생성 끝에 `npm run verify`를 돌린다(Step 13). 그 명령들은 이 안내의 단위 범위 명령이 아니다.

## 기대 커버리지

- 줄 커버리지 **80% 이상**은 프로젝트 전체 기준이다(team.md Testing Posture, `vitest.config.ts` `thresholds.lines: 80`). Build and Test가 전체 시험으로 판정한다.
- 이 단위의 경로 목표(NFR9.15): `src/server/u8-reports-analytics/calc/**`와 `src/web/u8-reports-analytics/export/{csv,markdown,escape,pages}.ts` 줄 **95%**. `src/web/u8-reports-analytics/export/render.ts`는 커버리지에서 빼고 끝-끝이 덮는다.
- 3번은 U8 시험만 돌리므로 U1~U7 파일이 덜 덮여 전체 기준과 다른 단위의 경로 기준(time-rules 95%, u5 ledger 95%, u6 rules 95%)만으로 실패할 수 있다. 시험이 모두 통과했는데 그 기준들만으로 실패하면 그 사실을 이 단위의 시험 결과에 적는다(실패한 시험이 아님). U8 경로 기준 둘은 3번에서도 넘어야 한다. 기준값은 낮추지 않는다.

## 흉내(mock)·대역 지침

- **스냅샷**: 계산 시험은 `fixtures/u8-setup.ts`의 작은 고정 스냅샷과 U4 IndexSlot·U5 summary·U6 view·U3 listProjects 대역을 쓴다. 샘플 기대값 시험과 시간 일치 시험은 실제 샘플 워크스페이스(`demo/workspaces`)로 실제 수집·U4·U5를 돌린다. 설계 한계 규모는 `fixtures/synthetic.ts`.
- **시간·시간대**: `now`를 주입하고, 시간대는 프로세스 `TZ`를 바꾸지 않고 구성 요소에 직접 넣는다(NFR8.8의 경우와 기대 숫자 고정). 성능은 끝-끝 실제 시계(CI 2배).
- **HTTP(앱)**: Fastify `inject`.
- **화면**: U1 `fake-api.ts`(이 단위가 `/reports/summary`·`/analytics/*` 분기를 더함)와 `loadRegistrations()`로 앱을 그림. 내보내기의 `render.ts`는 화면 시험에서 대역으로 바꿈(jsdom은 캔버스를 그릴 수 없음) — 쪽 나누기 계산은 순수 함수 `pages.ts`로 따로 시험.
- **묶음 검사**: `checkChunks`에 가짜 manifest와 가짜 파일 읽기를 넘김.
- **로그**: pino 메모리 스트림.
- **린트**: ESLint `lintText`(U5~U7 방식).

## 시험 데이터

- 샘플: `demo/workspaces/**`(insights, orders, sandbox, billing + 이 단위가 더하는 insights `261006-dashboard-filters`와 두 스페이스 `memory/project.md`), `demo/demo-guide.json`(`reportPeriod`), `demo/people-mapping.json`.
- 고정 입력: CSV 수식 막기와 Markdown 이스케이프의 위험한 글자(`=SUM(A1)`, `+1`, `-2`, `@x`, 탭·CR·LF로 시작하는 값, 맨 주소, 이메일 모양, 이미지·링크 문법, img·script 태그)는 시험 안의 지어낸 조직 이름으로만 쓴다(샘플 파일에는 넣지 않음).
- 실제 사내 데이터는 시험 데이터로도 쓰지 않는다(project.md 금지 규칙).

## 시험 수 (Standard: 구성 요소마다 5~8개)

| 구성 요소 | 파일 | 개수 |
|---|---|---|
| C12 기간 함수 | `server/time-rules.test.ts` | 7 |
| 기간 | `server/period.test.ts` | 8 |
| 요약 | `server/summary.test.ts` | 8 |
| 분석 | `server/analytics.test.ts` | 8 |
| API·경계 | `server/routes.test.ts`, `server/scale.test.ts`, `server/privacy-log.test.ts`, `server/csp.test.ts`, `server/lint-boundaries.test.ts` | 8 + 3 + 2 + 1 + 4 |
| 내보내기 순수 함수 | `web/export.test.ts`, `web/pages.test.ts`, `web/i18n.test.ts` | 8 + 4 + 2 |
| 묶음 검사 | `server/check-bundle.test.ts` | 5 |
| 보고 화면 | `web/reports.test.tsx` | 8 |
| 끝-끝 | `e2e/u8-reports-analytics/reports.spec.ts` | 8 |
