# 논리 구성 요소 — U9 요구사항 추적

> 입력: `construction/u9-traceability/nfr-design/{performance-design.md, security-design.md, scalability-design.md, reliability-design.md, observability-design.md}`, `construction/u9-traceability/nfr-requirements/tech-stack-decisions.md`(NFR3.31·3.32, NFR8.31, NFR9.31·9.32, NFR10.32·10.33, NFR11.32), `construction/u9-traceability/functional-design/frontend-components.md` 6·7절, `vitest.config.ts`(PATH_TARGETS, 프로젝트 목록), `src/server/main.ts`, `inception/contract-design/contract-summary.md`(C15~C18, C26).

## 1. 조각과 실패 범위

| 조각 | 위치 | 실패가 미치는 범위 | 장치 |
|---|---|---|---|
| 추적 읽기 | `src/server/record-reader/trace.ts`, `trace-limit.ts`(새 — createTraceLimiter: signal로 대기열 취소, finally 자리 반환), `index.ts`(readIntentTrace·createTraceLimiter·한도 상수·IntentTraceRecords 내보내기), `types.ts`(ReadIssueReason 더함). 지난 `limit.ts`는 바꾸지 않음 | 그 인텐트의 추적만 | 읽기 시험(경로·한도·해석·표·stat 크기 다름), 제한 도구 시험(대기 취소·자리 반환·동시 상한), 95% |
| 사슬 계산 | `src/server/u9-traceability/chain/{index.ts, stage-state.ts, links.ts, nfr.ts, merge.ts, gauges.ts, node-path.ts}` | 그 인텐트의 추적만 | 순수 계산 시험(AC1.1.4·1.1.5 고정 입력, 지난 인텐트 기록 대조), 95% |
| 서비스 | `src/server/u9-traceability/index.ts`(TraceIndex: 캐시·읽는 중 Map·제한 도구·한 스냅샷 읽기·목록 요약) | 추적 경로 | 캐시·격리·재시도 시험 |
| 경로 | `src/server/u9-traceability/{routes.ts, register.ts}` | 추적 경로 | 경로 시험 |
| 공유 타입 | `src/shared/contracts/trace.ts`(C15~C17, REQUIRED_FIELDS), contracts `index.ts` | 서버·화면 | 계약 시험 |
| 화면 | `src/web/u9-traceability/{register.ts, TraceTab.tsx, TraceTree.tsx, tree-model.ts, TraceSummaryLine.tsx, TraceListPage.tsx, status-meaning.ts, api.ts, messages.ts}` | 추적 탭·요약 줄·목록 | 화면 시험, tree-model 95% |
| 샘플 데이터 | `demo/workspaces/{orders/.../260902-order-history-export, insights/.../260810-usage-metrics-pipeline, orders/aidlc/spaces/payments/.../261020-refund-automation}` | 샘플 모드 추적 | 샘플 사슬 시험(기대 게이지), 저장소 검사 |
| 시험 설정 | `vitest.config.ts` | 커버리지 판정 | 설정 시험 — **U9 코드 생성 첫 단계** |
| 연결·린트 | `src/server/main.ts`(createU9 연결, 종료 때 close), `eslint.config.js`(u9 서버 블록, chain/ 시계·fs 금지 블록), 화면 단위 등록 목록 | 앱 시작 | 지난 시작 시험, lint-boundaries |
| 결정 기록 | `inception/domain-design/decisions.md`(ADR-004 보충: 목록 요약 쉬는 때 미리 만들기) | 기록 | — |

## 2. 연결

- 서버: `src/server/main.ts`가 다른 단위처럼 `createU9({ store: manager, directory: u3.directory, logger, fsFor: options.readOptions?.fsFor })`를 만들고 경로 플러그인을 `createApp`에 넘기며, `app.listen` 성공 뒤 `u9.start()`(감시 시작), 종료·listen 실패 때 `app.close()` 앞에 `await u9.close()`(타이머 멈춤, 진행 중 작업 abort 후 기다림 — infrastructure-specification 연결). SnapshotStore에는 구독이 없으므로 TraceIndex는 요청마다 `store.get().snapshotId`를 비교하고(U8 방식), 미리 만들기를 위해 1초 감시 타이머(unref)를 둔다 — 새 API 없음(performance-design 5절, reliability-design 3절). 출처 루트는 스냅샷 `workspaces[].rootPath`, 파일 시스템은 `createSafeFs(rootPath, fsFor?.(source) ?? nodeSafeFs)`.
- 화면: 단위 등록 목록에 U9를 더한다. `register.ts`는 `slots: { 'intent.detail.trace': lazy TraceTab, 'intent.detail.traceSummary': lazy TraceSummaryLine }`, `routes: [{ path: '/trace', component: lazy TraceListPage }]`, `menu: [{ textKey: 'u9.menu.trace', href: '/trace', order: 36 }]`.

## 3. 시험 설정 (NFR9.31, NFR9.32)

- server 프로젝트 include에 `tests/u9-traceability/server/**/*.test.ts`와 `tests/u9-traceability/web/**/*.test.ts`(화면 순수 함수)를 더하고, exclude에는 `tests/u9-traceability/server/memory/**` 줄만 더한다(지난 `tests/u5-cost/server/memory/**`와 같은 방식). web 프로젝트 include `tests/u9-traceability/web/**/*.test.tsx`, 메모리 프로젝트 include `tests/u9-traceability/server/memory/**/*.test.ts`(`--expose-gc`, 지난 U5 memory와 같은 방식).
- `PATH_TARGETS`에 세 줄, 각 95%, 소유자 [u9-traceability]: `src/server/record-reader/trace.ts`, `src/server/u9-traceability/chain/**`, `src/web/u9-traceability/tree-model.ts`.
- 바뀌는 기존 단언: `tests/u10-visual-kit/server/vitest-config.test.ts`의 전체 기준 수 11 → 14(이유: U9 경로 기준 셋). 확인 수 그대로, u9 범위·include 확인 줄을 더함.
- U9 범위 실행(`vitest run tests/u9-traceability --coverage`)에 걸리는 다른 기준은 전체 `npm run verify`로 판정하고, 범위 실행은 새 세 경로의 줄 커버리지 기록에만 쓴다(U11·U12와 같음).
- 끝-끝 새 spec `tests/e2e/u9-traceability/trace.spec.ts`.

## 4. 공유 자원

| 자원 | 같이 쓰는 단위 | 규칙 |
|---|---|---|
| record-reader `index.ts`·`types.ts` | 모든 서버 단위 | 더하는 변경(새 함수·새 이유 값·새 필드) |
| `UNREADABLE_REASONS` | U2 읽기 상태 | 새 값 더함 — 지난 숫자 그대로(샘플에 안 나옴) |
| 숫자 자리 `intent.detail.trace`·`traceSummary` | U11 탭 틀 | 소유자는 이미 u9(C26) |
| 샘플 데이터 | U4 산출물 목록, U7 시연 | 상태 파일·감사 기록 그대로 |
| `vitest.config.ts`, `eslint.config.js` | 모든 단위 | 나중 단위가 먼저 들어간 main 위에서 다시 검사 |
| 새 실행 의존 | — | 0개(NFR10.32) |

## 5. 접근성·언어 (NFR3.31, NFR3.32, NFR8.31)

- 트리는 role tree/treeitem + aria-level·aria-expanded·aria-setsize·aria-posinset, Tab 정지 하나(roving tabindex), 방향키·Home·End·Enter·Space(tree-model 순수 함수 `nextFocus`). 끝-끝 axe 상태 목록: 추적 탭(게이지·배지·읽기 문제 상자 펼침·트리 펼침·더 보기·추적 정보 없음), 목록, 라이트·다크, 모든 등급.
- 배지는 U10 StatusBadge(색 + 기호 + 글자), 게이지는 "n / m" 글자, 목록 ProgressBar에 값 글자.
- 문구 ko·en 모두, 원래 기록 값(Met 등)은 툴팁·게이지에만.
