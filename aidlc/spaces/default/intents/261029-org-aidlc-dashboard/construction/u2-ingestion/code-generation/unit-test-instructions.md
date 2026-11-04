# 단위 시험 안내 — U2 수집 완성

> 입력: `code-generation-plan.md`(Testing Contract: test-after, Standard, 줄 커버리지 80%), `construction/u2-ingestion/infrastructure-design/cicd-pipeline.md`(Vitest 프로젝트, 시험 인증서, 가짜 Git 서버), `construction/u2-ingestion/nfr-requirements/tech-stack-decisions.md`.

## 시험 도구

- **Vitest** + `@vitest/coverage-v8`. `vitest.config.ts`의 프로젝트:
  - `server`: node 환경, U1·U2 서버 시험(`tests/u2-ingestion/server/git/**`, `memory/**` 제외)
  - `git`: node 환경, `pool: 'forks'`, `globalSetup: tests/u2-ingestion/global-setup.ts`(시험 CA를 만들고 `NODE_EXTRA_CA_CERTS`로 신뢰), `tests/u2-ingestion/server/git/**`
  - `memory`: node 환경, `pool: 'forks'`, `execArgv: ['--expose-gc']`, `tests/u2-ingestion/server/memory/**`
  - `web`: jsdom + React Testing Library, U1·U2 화면 시험
- **Playwright**(chromium) + `@axe-core/playwright`: `tests/e2e/u2-ingestion/**`. `webServer`가 시험용 임시 `ATLAS_DATA_DIR`로 앱을 띄운다.
- 시험 인증서는 개발 의존 `selfsigned`로 시험 실행마다 임시 폴더에 만든다. 진짜 인터넷에 접속하지 않는다.
- 처음 한 번: `npm install`, `npx playwright install --with-deps chromium`.

## 이 단위의 시험 실행 명령

아래 명령은 모두 이 단위의 시험만 돈다. 저장소 루트에서 실행한다.

1. 단위·통합 시험(모든 Vitest 프로젝트 중 U2 경로만):

   ```bash
   npx vitest run tests/u2-ingestion
   ```

2. 끝-끝 시험(브라우저, 접근성, 모드 전환, 영어):

   ```bash
   npx playwright test tests/e2e/u2-ingestion
   ```

3. 데모 감사 기록 재현성 확인:

   ```bash
   npm run demo:audit:check
   ```

4. 커버리지 측정(줄 커버리지 기준이 있는 명령이라 따로 둔다):

   ```bash
   npx vitest run tests/u2-ingestion --coverage
   ```

1번은 첫 시험 단계(Step 4) 전에 Step 2에서 빈 시험 하나로 돌아가는지 확인한다.

## 기대 커버리지

- 줄 커버리지 **80% 이상**은 프로젝트 전체 기준이다(team.md Testing Posture, `vitest.config.ts`의 `thresholds.lines: 80`, 모든 프로젝트 합산). Build and Test가 모든 단위가 모인 전체 시험으로 판정한다.
- 4번은 U2 시험만 돌리므로 U1 파일의 줄이 덜 덮여 기준만으로 실패할 수 있다. 시험이 모두 통과했는데 기준만으로 실패하면 그 사실을 이 단위의 시험 결과에 적는다(실패한 시험이 아님). 기준값은 낮추지 않는다.
- 이 단위만의 경로별 커버리지 목표는 따로 두지 않는다.

## 흉내(mock)·대역 지침

- **파일 시스템**: 흉내 내지 않는다. 시험마다 `os.tmpdir()` 아래 임시 폴더에 워크스페이스·데이터 폴더를 실제 파일로 만들고 끝나면 지운다. 모든 시험은 `ATLAS_DATA_DIR`를 시험별 임시 폴더로 준다(이 컴퓨터의 실제 앱 데이터 폴더를 건드리지 않음). 쓰기 실패·느린 읽기·중단은 `createSafeFs`/쓰기 fs의 시험용 주입 지점으로 만든다.
- **Git**: 시험 저장소는 isomorphic-git으로 시험 안에서 만든다(`git` 프로그램 불필요). Git 호스팅은 `fixtures/fake-git-server.ts`의 HTTPS 가짜 서버(`127.0.0.1` 임의 포트, 시험 끝에 닫음)로 흉내 낸다. 302·지연·중간 멈춤·401·큰 응답은 서버 옵션으로 고른다.
- **시간**: 30초·5분·2분·10초·5초 한도 시험은 Vitest 가짜 시계(`vi.useFakeTimers`)를 쓴다. 성능 시험(perf)만 실제 시계를 쓰고 CI에서는 2배 여유.
- **HTTP(앱)**: 서버 시험은 Fastify `inject`. 시작 시간 시험만 실제로 `listen`한다(빈 포트).
- **화면**: API 클라이언트를 시험용 응답으로 바꿔 끼운다(`vi.mock('src/web/api/client')`). Cloudscape 구성 요소는 실제 것을 그린다.
- **로그**: pino 출력을 메모리 스트림으로 받아 `event`별 줄 형식과 토큰·경로 부재를 확인한다.
- **환경 변수**: 시험 토큰은 시험 안에서 만든 가짜 값(`AIDLC_ATLAS_TEST_TOKEN`)을 `vi.stubEnv`로 준다. `ATLAS_DEMO_SELF=off` 유지.

## 시험 데이터

- 데모 감사 기록 `demo/workspaces/**/audit/` — `npm run demo:audit`이 고정 시드로 만든 지어낸 데이터(NFR4.1, NFR9.6).
- 합성 기록(출처 10개, 인텐트 100개, 항목 20,000개, Git 저장소 5개 × 커밋 200개, 50MB pack), 깨진 감사 기록, 시험 인증서는 시험 안에서 임시 폴더에 만들고 저장소에 커밋하지 않는다(BR14.2).
- 실제 사내 데이터는 시험 데이터로도 쓰지 않는다(project.md 금지 규칙).

## 시험 수 (Standard: 구성 요소마다 5~8개, 시간·메모리 시험은 요구 수만큼)

| 구성 요소 | 파일 | 개수 |
|---|---|---|
| 데모 감사 기록 | `server/demo-audit.test.ts` | 6 |
| 앱 설정 저장 | `server/data-dir.test.ts`, `server/sections.test.ts` | 6 + 7 |
| 감사 기록·커서 | `server/audit.test.ts`, `server/cursor.test.ts` | 8 + 6 |
| Git 이력·그 밖의 기록 | `server/git-history.test.ts`, `server/extras.test.ts` | 7 + 6 |
| 출처 등록부 | `server/register.test.ts` | 7 |
| Git 동기화 | `server/git/http.test.ts`, `server/git/sync.test.ts` | 8 + 9 |
| 다시 읽기 | `server/reread.test.ts` | 9 |
| 성능·메모리 | `server/perf.test.ts`, `server/memory/memory.test.ts` | 6 + 3 |
| API·시작 | `server/routes.test.ts`, `server/startup.test.ts` | 8 + 4 |
| 화면 | `web/top-bar.test.tsx`, `web/settings.test.tsx`, `web/first-run-i18n.test.tsx` | 7 + 6 + 5 |
| 끝-끝 | `e2e/u2-ingestion/ingestion.spec.ts` | 7 |
