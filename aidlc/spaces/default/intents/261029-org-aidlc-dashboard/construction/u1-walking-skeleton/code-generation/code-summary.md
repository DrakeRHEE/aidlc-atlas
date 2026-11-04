# 코드 요약 — U1 걷는 뼈대

> 입력: `code-generation-plan.md`(14단계, 승인됨), `unit-test-instructions.md`, `construction/u1-walking-skeleton/functional-design/`, `construction/u1-walking-skeleton/nfr-design/`, `inception/contract-design/contract-summary.md`.

## 실행 방법

| 명령 | 하는 일 |
|---|---|
| `npm install` | 의존 설치 (처음 한 번) |
| `npx playwright install --with-deps chromium` | 끝-끝 시험용 브라우저 (처음 한 번) |
| `npm start` | 필요하면 빌드한 뒤 `http://127.0.0.1:4780`에 앱을 띄움 |
| `npm run dev` | 개발용 서버 + Vite (고치면 바로 반영) |
| `npm run verify` | lint → typecheck → test(커버리지 80%) → test:e2e |
| `npm run audit` | 의존 취약점 검사 (`--audit-level=high`, 네트워크 필요) |

환경 변수: `ATLAS_PORT`(기본 4780), `ATLAS_DEMO_SELF`(`off`이면 이 저장소 자신의 기록을 읽지 않음), `ATLAS_LOG_LEVEL`, `ATLAS_LOG_FORMAT`, `ATLAS_DEV`. 사용법은 `README.md`에 있다.

## 만든 파일과 바꾼 파일

| 묶음 | 파일 |
|---|---|
| 바꾼 기존 파일 | `.gitignore` — 빌드 산출물 6줄 추가, 기존 줄은 그대로 |
| 설정 | `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.server.json`, `tsconfig.web.json`, `.prettierrc`, `.prettierignore`, `eslint.config.js`, `vitest.config.ts`, `playwright.config.ts`, `vite.config.ts`, `scripts/build.mjs`, `scripts/dev.mjs`, `README.md` |
| 서버 | `src/server/main.ts`, `config.ts`, `log.ts`, `http/{app,errors}.ts`, `record-reader/{types,safe-fs,limit,context,workspace,remote,state,intents,index}.ts`, `source-registry/normalize.ts`, `org-directory/build.ts`, `snapshot/{index,load}.ts`, `u1-walking-skeleton/{demo-sources,routes}.ts` |
| 공유 계약 | `src/shared/contracts/{common,hierarchy,status-group,index}.ts` |
| 화면 | `src/web/index.html`, `main.tsx`, `api/client.ts`, `app-shell/{App,ShellLayout,shell-context}.tsx`, `app-shell/{registry,messages,router}.ts`, `app-shell/top-bar.css`, `u1-walking-skeleton/{register,messages,api,scope,format,use-explorer-data}.ts`, `u1-walking-skeleton/{ExplorerPage,ExplorerTree,IntentList,IntentDetailHeader,StatusLabel}.tsx` |
| 데모 기록 | `demo/workspaces/orders/`(표식, `.claude` 버전 표식, default 인텐트 2개, payments 인텐트 1개), `insights/`(표식, 인텐트 2개), `sandbox/`(default 인텐트 1개, experiments는 인텐트 없음 — 폴더 유지용 `memory/team.md`) |
| 시험 | `tests/u1-walking-skeleton/server/*.test.ts` 10개 + `server/helpers/`, `tests/u1-walking-skeleton/web/*.test.tsx` 3개 + `web/setup.ts`, `web/helpers/`, `tests/e2e/u1-walking-skeleton/skeleton.spec.ts` |

## 주요 구현 결정

- **기록 읽기**: 파일 접근은 `safe-fs.ts`의 읽기 함수 5개뿐이다. 출처마다 10초 제한을 두고, 출처 하나가 동시에 하는 파일 읽기는 2개까지다. 제한을 넘긴 출처는 새 읽기를 시작하지 않고, 늦게 끝난 결과는 버린다. Git은 실행하지 않는다. `.git/config`는 글자로만 읽고, worktree는 gitdir·commondir를 따라가되 마지막 폴더 이름이 `.git`일 때만 쓴다.
- **경계 강제**: ESLint 규칙 세 가지를 둔다. 기록 형식은 record-reader 입구로만 접근하고, record-reader 안에서는 `safe-fs`만 쓰며, `child_process`·`worker_threads`는 동적 `import()`·`require()`까지 막는다. 일부러 규칙을 어긴 임시 파일로 오류가 나는지 확인했다.
- **스냅샷**: 깊게 얼린 한 벌을 만든다. 프로토타입이 없는 객체에 4단계 정렬 색인을 두고 `Object.hasOwn`으로 찾으므로 `__proto__` 같은 키도 404가 된다.
- **화면**: 단위별 등록 파일을 `import.meta.glob`으로 모은다. 문구는 `ko`만 채우고 `en`은 빈 틀이다. 트리는 Cloudscape `TreeView`이고, 고른 범위는 URL 쿼리에 남는다.
- **바인딩**: 호스트 `127.0.0.1`은 코드 상수다. Host·Origin 검사와 보안 헤더(CSP 등)를 둔다.

## 시험 결과 (이 단계에서 실제로 돌림)

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u1-walking-skeleton` | 파일 13개, 시험 82개 모두 통과 (서버 65, 화면 17) |
| `npx vitest run tests/u1-walking-skeleton --coverage` | 줄 93.56% (902/964), 문장 91.8%, 분기 81.91%, 함수 94.79%. 기준 `lines: 80`은 바꾸지 않았다 |
| `npx playwright test tests/e2e/u1-walking-skeleton` | 6개 모두 통과. 첫 화면 184~262ms(목표 3초), 트리 4단계 이동 합계 약 0.4초(목표 단계마다 1초), axe 심각·중대 0, CSP 위반 0, `serve` 시작 271~276ms(목표 3초) |
| `npm run verify` | 종료 코드 0 |
| `npm run audit` | 종료 코드 0. 높음 이상 0건. 중간 15건은 모두 개발 전용 ESLint/minimatch 의존 사슬에 있다 |

## 쓰고도 이 단계에서 돌리지 않은 것

- **CI 환경(`CI=true`, 시간 2배 여유)의 끝-끝 시험**: GitHub Actions 파일이 아직 없다. 뒤의 CI Pipeline 단계가 만든 뒤에 돈다.
- **`npm run dev` 전체 실행**: 서버 소스가 Node 타입 제거 방식으로 불러와지는 것까지만 확인했다. 개발 편의용이라 검증 명령에는 들어가지 않는다.

## 계획과 다른 점

1. **버전 고정**:
   - TypeScript는 7.x 대신 6.0.3이다. typescript-eslint가 6.1 미만만 받는다.
   - ESLint는 10 대신 9.39.5다. eslint-plugin-react가 9.x까지만 받는다. npm은 ESLint 9를 지원 종료로 표시한다.
2. **계획에 없던 개발 의존 4개**: `@types/node@22`, `@types/react`, `@types/react-dom`, `@testing-library/dom`. 타입 검사와 `@testing-library/react`가 반드시 함께 요구하는 패키지라 이것 없이는 계획대로 진행할 수 없었다.
3. **데모의 빈 `audit/` 폴더를 만들지 않았다**: 프레임워크 훅이 `intents/<인텐트>/audit/` 아래 쓰기를 데모 폴더까지 막는다. Git은 빈 폴더를 기록하지도 않는다. U1은 감사 기록을 읽지 않으므로 영향은 없다. **U2가 감사 기록 시험 데이터를 만들 때 같은 훅에 막히므로, U2 기능 설계에서 방법을 정해야 한다.** 예를 들어 시험 안에서 임시 폴더에 만드는 방식이 있다.
4. **CSP에 `font-src 'self' data:`를 더했다**: Cloudscape 전역 CSS가 글꼴을 `data:`로 넣는다. security-design.md가 허용한 세 가지 완화 가운데 하나다. 스타일·이미지·스크립트 정책은 넓히지 않았다.
5. **C2 계약에 필드를 더했다**: 계약이 허용하는 "더하는 변경"이다.
   - `IntentSummary`에 `projectKey`, `orgKey`, `orgName`, `projectName`, `spaceName`을 더했다. 목록의 소속 칸과 경로 표시에 쓴다.
   - `SpaceSummary`에 `orgKey`를 더했다.
   - `startedAt`은 값이 없으면 `null`이다.
   - 미분류 조직의 API `name`은 `unassigned`이고, 화면이 "미분류"로 보여준다.
6. **위치**: `demo-sources.ts`는 logical-components.md를 따라 `src/server/u1-walking-skeleton/`에 두었다. 서버 컴파일 결과는 `dist/server/`, 빌드 표식은 `dist/.atlas-build-stamp`에 둔다.
7. **시험 수**: routes 시험은 9개(계획 8개), app-shell 시험은 API 클라이언트 시험을 하나 더해 6개(계획 5개)다. 합계 82개다.
8. **Fastify 5.12의 사용 중단 경고 정리**: `maxParamLength`를 `routerOptions`로, 요청 로그 끄기를 `LogController`로 옮겼다. 동작은 설계와 같다.
9. **키보드 조작**: Cloudscape 트리는 ARIA 트리 방식이다. Tab으로 들어간 뒤 →로 항목 링크에 가고 Enter로 연다. 끝-끝 시험은 이 순서로 확인한다.
10. **계획에 없던 파일**:
    - `.prettierignore`: AI-DLC 기록과 데모 원형을 포맷 검사에서 뺀다.
    - `scripts/dev.mjs`: `npm run dev`가 서버와 Vite를 함께 띄운다.
    - `app.ts`에 이유를 적은 ESLint 예외 주석이 한 곳 있다.

## 리뷰 뒤 고친 것

코드 리뷰(READY)가 남긴 Minor 지적 두 가지를 고쳤다.

- `dirName: "."`을 안전한 경로 조각에서 뺐다(`isSafeSegment`).
- `intents.json`, `aidlc-state.md`, `atlas-workspace.json`이 워크스페이스 밖을 가리키는 심볼릭 링크면 따라 읽지 않는다. 새로 만든 `readInsideRoot`(`src/server/record-reader/context.ts`)가 실제 경로를 확인하며, 밖을 가리키는 파일은 `unsafe-path`로, 표식 파일은 `invalid-marker`로 센다. `record-reader.test.ts`에 시험을 하나 더했다.

고친 뒤 결과: 시험 83개 통과, `npm run lint`·`npm run typecheck` 통과.

## 확인할 것

- `ATLAS_DEMO_SELF`가 켜져 있으면 이 저장소 자신의 기록도 문제없이 읽힌다. 조직은 `github.com/drakerhee`, 인텐트는 `org-aidlc-dashboard`다. sandbox는 상위 저장소의 원격을 물려받지 않아 미분류로 남는다.
