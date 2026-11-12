# 코드 품질 평가 — AIDLC Atlas

> 기준: 커밋 `6efaec8`, 2026-11-12 전체 재스캔. 이번 단계에서는 시험·빌드·lint를 **실행하지 않았다**. 아래 실행 수치는 직전 인텐트(`261109-value-metrics`)의 Build and Test 기록과 커밋 메시지(`6efaec8`, `92eb913`)에서 옮긴 것이다(출처 표시).

## 1. 요약 평가

| 항목 | 평가 | 근거 |
|---|---|---|
| 이름 짓기 | 좋음 | 파일 kebab-case, 함수는 동사+명사, 요구사항 ID가 주석에 일관되게 붙음 |
| 함수 크기 | 보통 | 대부분 작고 단일 책임이다. 다만 문 파일(`u6-governance/index.ts` 1,242줄, `u8 value-metrics/index.ts` 690, `u9-traceability/index.ts` 687)과 화면(`DecisionGraph.tsx` 673, `PeoplePage.tsx` 569)은 크다 |
| 오류 처리 | 좋음(일부 보통) | 결과값으로 실패를 표현하고, 경계에서 잡고, 로그에는 코드만 남긴다. 다만 기록 읽기에서 폴더 단위 오류가 출처 전체 실패로 번지는 곳이 있다(4절) |
| 시험 존재 | 좋음 | 단위마다 시험 폴더, 경로별 95% 목표 48곳, 끝-끝 26개 명세, 접근성·CSP·콘솔 오류 감시 |
| 중복 | 보통 | 화면 데이터 훅 7종, 쌍둥이 파일 2쌍, 서버 `metaOf` 10벌 |
| 죽은 코드 | 좋음(작은 예외) | TODO/FIXME 0곳. `snapshot/index.ts`의 `restampSnapshot`·`createSnapshotStore`는 쓰는 곳이 없음 |

## 2. 시험

| 항목 | 값 | 출처 |
|---|---|---|
| Vitest 시험 파일 | 358개 | 이번 스캔(파일 수) |
| 끝-끝 명세 | 26개(`tests/e2e/**/*.spec.ts`) | 이번 스캔 |
| 단위·통합 시험 수 / 줄 커버리지 | 2,203개 / 97% | `6efaec8` 커밋 메시지(직전 Build and Test) |
| 끝-끝 시험 수 | 161개(Chromium, axe 0건, 밝은·어두운 테마) | 같음 |
| 커버리지 문턱 | 전체 줄 80%, `PATH_TARGETS` 48곳 각 95% | `vitest.config.ts` |
| 시간 시험 | `perf` 프로젝트 6파일, 한 번에 하나씩(`fileParallelism: false`) | `vitest.config.ts` |
| 메모리 시험 | `memory` 프로젝트 8폴더, `--expose-gc` | `vitest.config.ts` |
| Git 시험 | 가짜 HTTPS 서버 + 시험 CA(`selfsigned`) | `vitest.config.ts`, `tests/u2-ingestion/global-setup.ts` |
| 접근성 | `@axe-core/playwright`, 위반 등급과 관계없이 0건 | team.md, `tests/e2e/helpers/axe.ts` |
| 커버리지 제외 | `src/web/u8-reports-analytics/export/render.ts`(캔버스, 끝-끝 시험이 덮음) | `vitest.config.ts` |

관리 부담: 새 시험 폴더는 `vitest.config.ts`의 `include`에 손으로 넣어야 한다. 이번 확인에서 빠진 폴더는 없었다.

## 3. 정적 검사·형식·CI

- **ESLint**(`eslint.config.js`, 1,166줄): typescript-eslint recommended, react recommended·jsx-runtime, react-hooks recommended, `react/no-danger`, 미사용 변수(`_` 접두사 허용). 경계 규칙이 많다(`message:` 41곳). 평평한 설정은 같은 파일의 규칙을 병합하지 않고 바꾸기 때문에, 블록마다 제한 목록 전체를 다시 적는다(파일 머리 주석). 이 때문에 파일이 길고 고칠 때 빠뜨리기 쉽다.
- **억제 주석**: `eslint-disable` 6곳 — `react-hooks/exhaustive-deps` 5(`DecisionGraph.tsx`, `u9 api.ts`, `TraceListPage.tsx`, `ExplorerPage.tsx`, `ShellLayout.tsx`), `@typescript-eslint/no-explicit-any` 1(`http/app.ts` 라우트 옵션 타입). 모두 이유 주석이 있다.
- **Prettier**: `.prettierrc`(작은따옴표, 쉼표 all, 폭 100, 세미콜론). `.prettierignore`는 산출물, AI-DLC 폴더, `demo/`, 실제 형식 픽스처, 바이트 비교 픽스처 하나를 뺀다.
- **타입 검사**: 서버·웹·시험 설정 세 번(`npm run typecheck`). `strict`, `noUncheckedIndexedAccess`.
- **CI**: GitHub Actions, `main` 푸시 뒤 Node 22·24로 `verify` 전체 + `npm audit`. 병합 전 검사는 로컬 `npm run verify`가 맡는다(1인 개발, PR 없음, team.md).
- **묶음 검사**: 진입 gzip 한도 709,610B. 직전 기록은 로컬 708,244B / CI 708,832B(`6efaec8`)로, CI 기준 여유가 약 778B다. Node 22·24의 gzip이 Node 26보다 약 570~590B 크게 나온다(`92eb913`).

## 4. 기술 부채

### 4.1 기록 읽기 견고성 (이번 인텐트 관련도 높음)

| 신호 | 위치 | 영향 |
|---|---|---|
| 크기 제한 없는 읽기 | `state.ts` `readIntentState`, `intents.ts` `readIntentsList`, `extras.ts` `readOptionalText`(규칙·문서 색인·하니스 JSON), `remote.ts`(표식·`.git/config`), `cursor.ts` `readAuditFile`(첫 읽기 때 파일 전체) | 아주 큰 파일 하나가 메모리를 쓰고, 출처 10초 제한에 걸리면 그 출처의 모든 기록이 화면에서 사라진다 |
| ENOENT가 아닌 폴더 오류를 다시 던짐 | `intents.ts` `checkRecordDir`·`resolveEntries`(레거시 readdir), `intent-extras.ts` `auditFileNames`, `extras.ts` `listDir`, `cursor.ts` `cachedFile` stat, `workspace.ts` | 인텐트 폴더 하나의 권한 오류(EACCES) 같은 것이 출처 전체를 `read-error`로 만든다 |
| 시간 제한 때 부분 결과 없음 | `index.ts` `withTimeout` 대체값이 `failed/timeout` | 큰 워크스페이스 하나가 느리면 아무것도 보이지 않는다 |
| 개수 상한 없음 | 감사 파일 수, 단계 산출물·리뷰 사본 목록, 인텐트 수 | 이상하게 큰 기록에 대한 방어가 없다(플러그인·추적 읽기에는 상한이 있음) |
| 해석 가정 | `audit.ts`: 한 줄 필드, 시간대 필수, 목록 밖 이벤트는 문제 없이 무시 / `state.ts`: State Version 8만 | 프레임워크 형식이 조금 바뀌어도 조용히 빠지거나 `unsupported-format`이 된다 |
| 로그에 원문 메시지 | `index.ts` `readOneSource`의 `source read failed`가 `err.message`를 남김(`OutsideRootError`는 절대 경로를 담음) | 다른 곳의 "코드만 기록" 원칙과 어긋난다 |
| 이미 있는 좋은 형태 | `trace.ts` `readLimited`, `plugins.ts` `readLimitedJson`/`readFrontmatterHead`, `repos-json.ts` `readLimited` | "열기 → stat → `min(size, limit+1)` → finally 닫기", 문제를 이유 코드로 바꾸는 형태가 이미 있다. 일관되게 쓰면 된다 |

### 4.2 스냅샷 동일성

- `reread/manager.ts` 319~321행: 바뀐 것이 없어도 새로 만든 스냅샷(새 `randomUUID`)을 넣는다. `restampSnapshot`(데이터 재사용, 새 id)은 쓰이지 않는다.
- 결과: 자동 다시 읽기(기본 5분)마다 모든 서버 캐시 슬롯이 무효가 되고(U3·U4·U5·U6·U8·U9 LRU·U10 LRU), 화면은 `dataVersion`이 올라 열려 있는 모든 데이터를 다시 요청한다. 슬롯 훅 3종은 그사이 값을 비워 해골 화면을 다시 그릴 수 있다.

### 4.3 화면 코드

- **데이터 훅 중복**: `useSlotLoad`, `useGovernanceLoad`, `useCostLoad`는 같은 코드다. `useRequest`, `useLoad`, `useReportRequest`, `useChartRequest`(쌍둥이)는 이전 값 유지, 취소 방식, 실패를 보내는 곳이 서로 다르다.
- **쌍둥이 파일**: 화면 간 ESLint 경계 때문에 공유 대신 복사하고 "함께 바꿀 것" 주석에 기댄다(2쌍).
- **하드코딩 색**: 공용 의미 색 밖에 hex 값이 있다 — `GraphParts.tsx` 11(사람 레인 8색 + 회색), `u2.css` 10, `u7.css` 7, `QualityTab.tsx` 6, `top-bar.css` 6(상단 표시줄은 테마와 무관하게 `#0f141a`/`#ffffff`), `u4.css` 5, `u5-cost/format.ts` 4, `DecisionGraph.tsx` 4, `export/render.ts` 1, `highlight.ts` 1. AC9.1.1 시험은 두 값을 허용 목록으로 둔다(직전 인텐트 미룬 항목 표).
- **슬롯 id 표**: `u3-hierarchy-people/slots.tsx`의 `SLOT_OWNERS`(29개)가 채우는 단위 이름을 직접 적고 손으로 관리한다. 새 슬롯을 만들려면 이 표, 채우는 단위의 `register.ts`, 화면의 슬롯 호출을 함께 고쳐야 한다. 같은 슬롯을 여러 단위가 채우면 처음 등록한 단위가 이긴다. 중복 검사는 블록 슬롯 `dashboard.lead`에만 있다.
- **CSS 파일**: 단위 CSS 6개(`u1`, `u2`, `u3`, `u4`, `u7`, `top-bar`) + `visual-kit.css`. 레이아웃 값이 화면마다 흩어져 있다.
- **빈 상태**: 11곳만 공용 빈 상태 규격(`LazyEmptyState`)을 쓴다. 나머지 약 27곳은 예전 한 줄 문구다(미룬 항목 표).

### 4.4 구조·관리

- **손으로 늘리는 목록**: `vitest.config.ts`(include/exclude, `PATH_TARGETS`), `vite.config.ts`(지연 청크 파일 목록), `check-bundle.mjs`(`CHART_CHUNKS`, 한도 상수). 새 지연 청크 하나에 세 곳을 함께 고쳐야 한다.
- **긴 머리 주석**: 파일마다 단위 이력(U12, U13 … U28)이 덧붙어 길어졌다. 이력은 정확하지만 현재 동작을 읽기에는 길다.
- **폴더 번호와 작업 단위 번호의 어긋남**: 폴더는 첫 인텐트의 `u1`~`u10`이고, 이후 작업 단위(U11~U28)는 그 안에 들어갔다(예: 서버 `u10-value-insights` = 작업 단위 U23). 처음 보는 사람에게 혼란을 준다.
- **README가 오래됨**: 마지막 변경이 `c7ae2cc`(2026-11-04)라 `studio` 데모 워크스페이스, 추적, 가치 지표, 기준선, 빈 상태 같은 이후 기능이 없다.

## 5. 보안 관점 요약

| 통제 | 위치 |
|---|---|
| 127.0.0.1 고정 바인딩 | `config.ts` |
| Host 허용 목록, 쓰기 요청의 Origin 허용 목록 | `http/app.ts` |
| CSP(`script-src 'self'`, 인라인 스크립트 없음, `img-src`·`font-src`에 `data:`만) | `http/app.ts` |
| 기록 읽기 전용(`'r'` 플래그), realpath 루트 확인, Git 프로그램 미사용 | `record-reader/safe-fs.ts`, `git-history.ts` |
| 토큰 값 저장·응답·로그 금지, 로그 필드 가리기 | `secret-guard.ts`, `log.ts` |
| 앱 데이터 폴더 권한 700, 파일 600, 저장소 안이면 거부 | `data-dir.ts`, `sections.ts` |
| 마크다운 원시 HTML 금지, 링크 걸러내기, 이미지 안 불러옴 | `web/u4-decisions-time/markdown/` |
| 산출물 본문은 목록에 있는 경로만, 1MB | `u4-decisions-time/content.ts`·`routes.ts` |
| 런타임 정규식 금지(검색·필터) | ESLint |

인증이 없으므로 같은 컴퓨터의 다른 사용자나 프로세스는 API에 접근할 수 있다(설계상 범위 밖). 서버를 다른 기기에 열거나 새 외부 호출(모델 API 등)을 더하는 변경은 이 통제들을 다시 검토해야 한다.
