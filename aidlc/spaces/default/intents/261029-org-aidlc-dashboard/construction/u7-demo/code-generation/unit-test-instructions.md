# 단위 시험 안내 — U7 시연

> 입력: `code-generation-plan.md`(Testing Contract: test-after, Standard, 줄 커버리지 80%), `construction/u7-demo/infrastructure-design/cicd-pipeline.md`(Vitest include, 생성기 순서, 끝-끝, 기존 시험 목록), `construction/u7-demo/nfr-design/performance-design.md`, `construction/u7-demo/nfr-requirements/tech-stack-decisions.md`.

## 시험 도구

- **Vitest** + `@vitest/coverage-v8`. U7 시험은 기존 프로젝트에 들어간다(`vitest.config.ts` include를 넓힘):
  - `server`: `tests/u7-demo/server/**/*.test.ts`, `tests/u7-demo/web/**/*.test.ts`(DOM 없는 순수 함수)
  - `web`: `tests/u7-demo/web/**/*.test.tsx`
- **Playwright**(chromium) + `@axe-core/playwright`: `tests/e2e/u7-demo/**`.
- 새 의존 없음. 처음 한 번: `npm install`, `npx playwright install --with-deps chromium`.

## 이 단위의 시험 실행 명령

아래 명령은 모두 이 단위의 시험만 돈다. 저장소 루트에서 실행한다.

1. 단위·통합 시험(모든 Vitest 프로젝트 중 U7 경로만):

   ```bash
   npx vitest run tests/u7-demo
   ```

2. 끝-끝 시험(시연 가이드, 역할, 샘플 표기, 접근성):

   ```bash
   npx playwright test tests/e2e/u7-demo
   ```

3. 커버리지 측정(줄 커버리지 기준이 있는 명령이라 따로 둔다):

   ```bash
   npx vitest run tests/u7-demo --coverage
   ```

1번은 첫 시험 단계(Step 4) 전에 Step 2에서 장면 목록 확인 시험 하나로 돌아가는지 확인한다.

이 단위는 앱 틀·U3 화면·문구·샘플 데이터·생성기와 기대값이 바뀌는 U1~U6 시험을 고치므로, 코드 생성 끝에 `npm run verify`로 전체를 확인한다(Step 13). 그 명령은 이 안내의 단위 범위 명령이 아니다.

## 기대 커버리지

- 줄 커버리지 **80% 이상**은 프로젝트 전체 기준이다(team.md Testing Posture, `vitest.config.ts` `thresholds.lines: 80`). Build and Test가 전체 시험으로 판정한다.
- 이 단위의 경로 목표는 두지 않는다(NFR9.14).
- 3번은 U7 시험만 돌리므로 U1~U6 파일이 덜 덮여 전체 기준과 다른 단위의 경로 기준(time-rules 95%, u5 ledger 95%, u6 rules 95%)만으로 실패할 수 있다. 시험이 모두 통과했는데 그 기준들만으로 실패하면 그 사실을 이 단위의 시험 결과에 적는다(실패한 시험이 아님). 기준값은 낮추지 않는다.

## 흉내(mock)·대역 지침

- **스냅샷**: 대표 대상 시험은 `fixtures/u7-setup.ts`의 샘플·실제 스냅샷과 U4 집계·U5 intentCosts 대역을 쓴다. 시연 규모 시험은 실제 샘플 워크스페이스(`demo/workspaces`) + `fixtures/self-root.ts`의 임시 앱 루트(가짜 origin)로 실제 수집 기능을 돌린다.
- **시간**: 강조 기다림은 Vitest 가짜 타이머, 성능은 끝-끝 실제 시계(CI 2배).
- **HTTP(앱)**: Fastify `inject`.
- **화면**: U1 `fake-api.ts`(이 단위가 `/demo/featured` 분기를 더함)와 `loadRegistrations()`로 앱을 그림. localStorage는 jsdom 것, 막힘은 대역으로.
- **로그**: pino 메모리 스트림.
- **린트**: ESLint `lintText`(U5·U6 방식).

## 시험 데이터

- 샘플: `demo/workspaces/**`(insights, orders, sandbox + 이 단위가 더하는 billing), `demo/demo-guide.json`, `demo/people-mapping.json`.
- 고정 입력: 저장소에 더하지 않는다(임시 앱 루트는 시험 안에서 만든다).
- 실제 사내 데이터는 시험 데이터로도 쓰지 않는다(project.md 금지 규칙).

## 시험 수 (Standard: 구성 요소마다 5~8개)

| 구성 요소 | 파일 | 개수 |
|---|---|---|
| 시연 규모 | `server/scale.test.ts` (+ U1 `demo-data.test.ts` 넓힘) | 5 |
| 대표 대상 | `server/featured.test.ts`, `server/demo-guide.test.ts` | 7 + 5 |
| API·경계 | `server/routes.test.ts`, `server/lint-boundaries.test.ts` | 6 + 3 |
| 장면 | `web/scenes.test.ts` | 5 |
| 시연 패널 | `web/guide.test.tsx`, `web/highlight.test.tsx`, `web/shell-panel.test.tsx` | 8 + 5 + 3 |
| 역할·샘플 표기 | `web/role.test.tsx`, `web/sample-notice.test.tsx`, `web/i18n.test.ts` | 6 + 5 + 2 |
| 끝-끝 | `e2e/u7-demo/demo.spec.ts` | 7 |
