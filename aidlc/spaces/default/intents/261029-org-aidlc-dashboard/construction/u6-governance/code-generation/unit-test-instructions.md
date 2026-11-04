# 단위 시험 안내 — U6 거버넌스

> 입력: `code-generation-plan.md`(Testing Contract: test-after, Standard, 줄 커버리지 80%), `construction/u6-governance/infrastructure-design/cicd-pipeline.md`(Vitest include·exclude·경로 기준, 임시 워크스페이스 고정 입력, 끝-끝), `construction/u6-governance/nfr-design/reliability-design.md`, `construction/u6-governance/nfr-requirements/tech-stack-decisions.md`.

## 시험 도구

- **Vitest** + `@vitest/coverage-v8`. U6 시험은 기존 프로젝트에 들어간다(`vitest.config.ts` include를 넓힘):
  - `server`: `tests/u6-governance/server/**/*.test.ts`(exclude `tests/u6-governance/server/memory/**`), `tests/u6-governance/web/**/*.test.ts`(DOM 없는 화면 쪽 순수 함수)
  - `memory`: `tests/u6-governance/server/memory/**/*.test.ts`(`--expose-gc`)
  - `web`: `tests/u6-governance/web/**/*.test.tsx`
- **Playwright**(chromium) + `@axe-core/playwright`: `tests/e2e/u6-governance/**`.
- 새 의존 없음. 처음 한 번: `npm install`, `npx playwright install --with-deps chromium`.

## 이 단위의 시험 실행 명령

아래 명령은 모두 이 단위의 시험만 돈다. 저장소 루트에서 실행한다.

1. 단위·통합 시험(모든 Vitest 프로젝트 중 U6 경로만):

   ```bash
   npx vitest run tests/u6-governance
   ```

2. 끝-끝 시험(플러그인 화면, 사내 문서, 칸, 접근성):

   ```bash
   npx playwright test tests/e2e/u6-governance
   ```

3. 커버리지 측정(줄 커버리지 기준이 있는 명령이라 따로 둔다):

   ```bash
   npx vitest run tests/u6-governance --coverage
   ```

1번은 첫 시험 단계(Step 4) 전에 Step 2에서 데모 값 확인 시험 하나로 돌아가는지 확인한다.

이 단위는 U2 record-reader·app-settings, U3 directory, `main.ts`, `eslint.config.js`, `vitest.config.ts`와 데모 조각을 고치므로, 코드 생성 끝에 `npm run verify`로 전체를 확인한다(Step 14). 그 명령은 이 안내의 단위 범위 명령이 아니다.

## 기대 커버리지

- 줄 커버리지 **80% 이상**은 프로젝트 전체 기준이다(team.md Testing Posture, `vitest.config.ts` `thresholds.lines: 80`). Build and Test가 전체 시험으로 판정한다.
- **이 단위의 경로 목표**: `src/server/u6-governance/rules/**` 줄 커버리지 95% 이상(`thresholds`의 글롭 키, NFR9.13). 3번 명령이 이 경로 목표를 판정한다.
- 3번은 U6 시험만 돌리므로 U1~U5 파일이 덜 덮여 전체 기준과 다른 단위의 경로 기준(time-rules 95%, u5 ledger 95%)만으로 실패할 수 있다. 시험이 모두 통과했는데 그 기준들만으로 실패하면 그 사실을 이 단위의 시험 결과에 적는다(실패한 시험이 아님). 기준값은 낮추지 않는다.

## 흉내(mock)·대역 지침

- **스냅샷**: 판정 시험은 `fixtures/governance-builder.ts`·`synth-governance.ts`가 만든 스냅샷·프로젝트 목록을 쓴다. 기록 읽기 넓히기·표식 이력 시험은 `fixtures/workspaces.ts`가 시험 안 임시 폴더에 만든 실제 파일(isomorphic-git 커밋 포함)을 U2 record-reader로 읽는다. 저장소에 고정 파일을 두지 않는다(값은 지어낸 것).
- **저장**: 카탈로그 저장 시험은 임시 데이터 폴더의 실제 `AppSettings`(U2)를 쓴다. 쓰기 실패는 읽기 전용 폴더나 실패를 던지는 대역으로 주입. AC4.1.1 유지는 같은 임시 데이터 폴더로 `startServer`를 두 번 띄워 확인.
- **계층**: 실제 U3(`createU3`)의 `listProjects()`, 또는 판정 시험에서는 목록을 직접 넘긴다.
- **시간**: 인텐트 추정의 '지금'은 인자로 주입. 성능 시험만 실제 시계(CI 2배 여유).
- **HTTP(앱)**: Fastify `inject`(Origin 헤더를 직접 넣어 U1 훅 확인).
- **화면**: API 클라이언트를 시험용 응답으로 바꿔 끼운다. 늦은 응답은 풀지 않은 Promise.
- **로그**: pino 메모리 스트림, 개인 정보 시험은 `ATLAS_LOG_LEVEL=debug`.
- **린트**: ESLint `ESLint` 클래스의 `lintText`(U5 방식).

## 시험 데이터

- 데모: `demo/workspaces/**`(U1~U5) + U6 데모 조각 셋(`demo/plugin-catalog.json`, orders `.claude/settings.json`, orders documentkb 색인).
- 고정 입력: 저장소에 커밋하지 않는다(시험 안에서 임시 폴더로 만든다).
- 합성: 설계 한계 규모(프로젝트 200, 워크스페이스 400, 카탈로그 500, 문서 2,000)는 시험 안에서 시드 고정으로 만든다.
- 실제 사내 데이터는 시험 데이터로도 쓰지 않는다(project.md 금지 규칙).

## 시험 수 (Standard: 구성 요소마다 5~8개, 성능·메모리 시험은 요구 수만큼)

| 구성 요소 | 파일 | 개수 |
|---|---|---|
| 기록 읽기·계층 넓히기 | `server/record-reader-ext.test.ts`, `server/directory-ext.test.ts` | 6 + 5 |
| 카탈로그 검사·저장 | `server/validate.test.ts`, `server/store.test.ts` | 8 + 8 |
| 대표 클론·맞추기·상태 | `server/representative.test.ts`, `server/match.test.ts`, `server/status.test.ts` | 5 + 5 + 8 |
| 버전·문서 | `server/versions.test.ts`, `server/documents.test.ts` | 8 + 6 |
| API·캐시 | `server/routes.test.ts`, `server/index.test.ts`, `server/privacy-log.test.ts`, `server/demo-values.test.ts`, `server/lint-boundaries.test.ts` | 8 + 6 + 1 + 1 + 4 |
| 성능·메모리 | `server/perf.test.ts`, `server/memory/governance.memory.test.ts` | 4 + 2 |
| 화면 | `web/format.test.ts`, `web/catalog.test.tsx`, `web/status.test.tsx`, `web/versions-documents.test.tsx`, `web/slots.test.tsx`, `web/i18n.test.ts` | 5 + 7 + 6 + 5 + 6 + 1 |
| 끝-끝 | `e2e/u6-governance/governance.spec.ts` | 8 |
