# 단위 시험 안내 — U1 걷는 뼈대

> 입력: `code-generation-plan.md`(Testing Contract: test-after, Standard, 줄 커버리지 80%), `construction/u1-walking-skeleton/nfr-requirements/tech-stack-decisions.md`.

## 시험 도구

- **Vitest** + `@vitest/coverage-v8`. `vitest.config.ts`에 두 프로젝트가 있다.
  - `server`: node 환경, `tests/u1-walking-skeleton/server/**`
  - `web`: jsdom 환경 + React Testing Library, `tests/u1-walking-skeleton/web/**`
- **Playwright**(chromium) + `@axe-core/playwright`: `tests/e2e/u1-walking-skeleton/**`. `playwright.config.ts`의 `webServer`가 앱을 빌드해 `127.0.0.1:4781`에 `ATLAS_DEMO_SELF=off`로 띄운다.
- 처음 한 번: `npm install`, `npx playwright install --with-deps chromium`.

## 이 단위의 시험 실행 명령

아래 명령은 모두 이 단위의 시험만 돈다. 저장소 루트에서 실행한다.

1. 단위·통합 시험(서버·화면):

   ```bash
   npx vitest run tests/u1-walking-skeleton
   ```

2. 끝-끝 시험(브라우저, 접근성, CSP, 시간):

   ```bash
   npx playwright test tests/e2e/u1-walking-skeleton
   ```

3. 커버리지 측정(줄 커버리지 기준이 있는 명령이라 따로 둔다):

   ```bash
   npx vitest run tests/u1-walking-skeleton --coverage
   ```

1번은 첫 시험 단계(Step 4) 전에 Step 2에서 빈 시험 하나로 돌아가는지 확인한다.

## 기대 커버리지

- 줄 커버리지 **80% 이상**은 프로젝트 전체 기준이다(team.md Testing Posture, `vitest.config.ts`의 `thresholds.lines: 80`). Build and Test가 모든 단위가 모인 전체 시험으로 판정한다. U1은 지금 유일한 단위라 3번 명령의 결과가 사실상 전체 판정과 같다.
- 3번 명령이 시험은 모두 통과했는데 커버리지 기준만으로 실패하면, 그 사실을 이 단위의 시험 결과에 적는다(실패한 시험이 아님). 기준값은 낮추지 않는다.
- 이 단위만의 경로별 커버리지 목표는 따로 두지 않는다.

## 흉내(mock)·대역 지침

- **파일 시스템**: 흉내 내지 않는다. 시험마다 `os.tmpdir()` 아래 임시 폴더에 작은 워크스페이스를 실제 파일로 만들고, 시험이 끝나면 지운다. 고정 데모(`demo/workspaces/`)는 읽기만 한다.
- **시간**: 10초 제한 시험은 Vitest 가짜 시계(`vi.useFakeTimers`)를 쓴다. 멈추는 출처는 끝나지 않는 `safe-fs` 대역으로 만든다(record-reader 안의 시험용 주입 지점).
- **HTTP**: 서버 시험은 포트를 열지 않고 Fastify `inject`를 쓴다. 바인딩 주소·포트 사용 중 시험만 실제로 `listen`한다(빈 포트를 골라 씀).
- **화면**: API 클라이언트를 시험용 응답으로 바꿔 끼운다(`vi.mock('src/web/api/client')`). Cloudscape 구성 요소는 실제 것을 그린다.
- **로그**: pino 출력을 메모리 스트림으로 받아 줄 형식·수준·비밀 값 부재를 확인한다.
- `ATLAS_DEMO_SELF=off`: 저장소 자신의 살아 있는 기록에 기대지 않는다(BR3.3).

## 시험 데이터

- 고정 데모 기록 `demo/workspaces/{orders,insights,sandbox}` — 지어낸 이름과 `example.com` 이메일만(NFR4.1). 데모 데이터 시험(Step 4)이 이를 검사한다.
- 합성 데이터(인텐트 48개·100개, 깨진 파일, 위험한 `dirName`, 토큰이 든 원격 주소, `core.fsmonitor` 저장소)는 시험 안에서 임시 폴더에 만들고 저장소에 커밋하지 않는다.
- sandbox의 `path:` 키는 컴퓨터마다 다르므로 시험 안에서 그 폴더의 `realpath`로 기대값을 만든다.
- 실제 사내 데이터는 시험 데이터로도 쓰지 않는다(project.md 금지 규칙).

## 시험 수 (Standard: 구성 요소마다 5~8개)

| 구성 요소 | 파일 | 개수 |
|---|---|---|
| 데모 데이터 | `server/demo-data.test.ts` | 6 |
| 기록 읽기 | `server/record-reader.test.ts`, `server/remote.test.ts`, `server/limit.test.ts` | 8 + 7 + 5 |
| 출처 등록부 | `server/normalize.test.ts` | 6 |
| 계층·스냅샷 | `server/org-directory.test.ts`, `server/snapshot.test.ts` | 7 + 5 |
| HTTP·API·시작 | `server/http.test.ts`, `server/routes.test.ts`, `server/main.test.ts` | 6 + 8 + 6 |
| 화면 | `web/tree.test.tsx`, `web/intent-list.test.tsx`, `web/app-shell.test.tsx` | 5 + 6 + 5 |
| 끝-끝 | `e2e/u1-walking-skeleton/skeleton.spec.ts` | 6 |
