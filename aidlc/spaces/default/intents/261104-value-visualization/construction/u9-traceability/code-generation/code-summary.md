# 코드 요약 — U9 요구사항 추적

> 입력: `code-generation-plan.md`(Step 1~17, 승인됨), `unit-test-instructions.md`, `construction/u9-traceability/functional-design/`·`nfr-requirements/`·`nfr-design/`·`infrastructure-design/`, `inception/contract-design/contract-summary.md`(C15~C18), `inception/domain-design/decisions.md`(ADR-004 보충). 커밋은 아직 하지 않았다.

## 만든 것·바꾼 것

| 구분 | 파일 |
|---|---|
| 공유 응답 타입 | `src/shared/contracts/trace.ts`(C15~C17, REQUIRED_FIELDS, nodePath 정규식), contracts `index.ts`·`common.ts`(새 읽기 이유 값) |
| 추적 읽기(C18) | `src/server/record-reader/trace.ts`(readIntentTrace — 정해진 경로, unitFolders, 한도 넷, JSON·판정 표 해석), `trace-limit.ts`(createTraceLimiter — signal로 대기 취소, finally 자리 반환), `index.ts`(내보내기), `types.ts`(ReadIssueReason·UNREADABLE_REASONS에 더함) |
| 사슬 계산 | `src/server/u9-traceability/chain/{stage-state, links, nfr, merge, gauges, node-path, index}.ts` — 순수, BR91.1~BR91.10 |
| 서비스·경로 | `src/server/u9-traceability/{index.ts(TraceIndex: 제한 도구·LRU·요약 재사용·쉬는 때 미리 만들기·재시도·start/close), routes.ts(C15~C17), register.ts}`, `src/server/main.ts`(createU9, listen 뒤 start, 종료·listen 실패 때 close) |
| 화면 | `src/web/u9-traceability/{register.ts(자리 둘·/trace 라우트·메뉴, 모두 지연 불러오기), TraceTab.tsx, TraceTree.tsx, tree-model.ts, TraceSummaryLine.tsx, TraceListPage.tsx, status-meaning.ts, api.ts, messages.ts}` |
| 샘플 기록 | `demo/workspaces/` 세 인텐트의 `inception/`·`construction/` trace 파일(지어낸 값, 상태 파일·감사 기록 그대로) |
| 설정 | `vitest.config.ts`(include·exclude·memory 프로젝트, 경로 기준 셋), `eslint.config.js`(u9 서버 블록, chain/ 시계·fs 금지, u9 화면 블록), `vite.config.ts`(진입 묶음 조정 — 아래) |
| 새 시험 | `tests/u9-traceability/`(server 18 + memory 1, web 6 + helpers, fixtures 7 — 규모 생성기 `trace-world.ts`), `tests/e2e/u9-traceability/trace.spec.ts` |
| 바꾼 시험 | `tests/u10-visual-kit/server/vitest-config.test.ts`, `tests/u1-walking-skeleton/web/app-shell.test.tsx`, `tests/u11-intent-detail/web/{detail-tabs, summary-tab}.test.tsx`, `tests/e2e/u11-intent-detail/detail-tabs.spec.ts` |

새 실행 의존 0개(`package.json` 무변경). CSP·바인딩 무변경. 지난 API 응답 무변경. 지운 파일 없음.

## 주요 결정과 계획·설계와 다른 점

- **진입 묶음(요청자 결정, 메시지 c697e51b)**: 지연 불러오기만으로는 Rolldown이 진입 화면과 추적 화면이 함께 쓰는 Cloudscape button·space-between을 공유 조각으로 떼어, 진입이 읽는 파일이 3 → 10개, 증가분 +12,457B(여유 935B)가 됐다. 요청자가 "묶음 나누기 조정"을 골라 `vite.config.ts`의 `codeSplitting.groups`에 `{ name: 'initial', tags: ['$initial'], priority: -1 }`을 더했다(진입이 처음 읽는 모듈은 진입에 남김, 지연 묶음 그룹이 먼저 자기 패키지를 가져감). 결과 +3,797B, 파일 3개. 비교: 지연 없이 묶기 +10,082B, `strictExecutionOrder` 745,790B(파일 19개, 한도 초과).
- **C15에 `brokenCount` 필드를 더했다**: BR93.1·BR93.3이 끊김 수를 보이는데 C15 필드 목록에 없었다(U9가 주인인 계약의 더하는 변경 — 계약 요약 C15에도 적음).
- **U9 화면 ESLint 블록**: 지난 웹 블록이 U4 화면 파일을 막지 않아 경계 시험 (라)를 위해 u9 화면 블록을 더했다(지난 웹 블록 그대로).
- **cannot-judge 판정의 "건너뛴 단계"에서 domain-design·units-generation은 뺐다**: 둘은 코드로 이어지지 않는 옆 가지라, 짧은 계획(샘플)에서 그 단계가 없다고 하위 FR이 판정할 수 없음이 되지 않게 했다. 지난 인텐트 261029 숫자가 기대대로 나온다.
- **상세 NFR**: 그 단위 code-generation 파일은 있는데 상세 NFR 줄이 없으면 끊김으로 표시하지 않는다(Q2 A — 파일과 판정만, 261029에 이런 경우가 많음). code-generation 파일이 없으면 BR91.1.
- 이름 규칙에 맞지만 스토리 줄이 트리에 없는 AC도 "스토리를 알 수 없는 인수 기준" 묶음에 넣는다(사라지지 않게).
- **목록 요약 전용 `summarizeChain`**: 판정은 `buildChain`과 같고 줄·경로·rollup을 만들지 않는다. 두 결과가 같은지 시험으로 본다.
- **목록 만들기 동시 인텐트 수 8**: 16이면 만드는 중 최대 heapUsed가 +187~213MB(200MB 기준 걸림), 8이면 +35MB.
- **메모리 시험 데이터**: 같은 2,000개를 메모리 파일 대역으로 읽는다(규모 시험과 함께 디스크에 2만 개씩 쓰면 전체 실행에서 지난 U2 성능 시험 준비가 10초 한도를 넘음). 대역은 호출마다 다음 이벤트 루프에서 끝나 실제 비동기와 같게 동작한다.
- 판정 줄 원래 값(Met 등)은 툴팁으로(NFR8.31). 목록에서 한 인텐트가 실패하면 `trace-summary-failed` warn 줄(이벤트 이름만).
- 목록 쪽 번호 문구는 "{n} 쪽"(“1쪽”은 axe label-content-name-mismatch serious).

## 시험

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u9-traceability` | 26 파일, 152개 통과(리뷰 Minor 수정으로 4개 더함) |
| `npx vitest run tests/u9-traceability --coverage` | 선택 시험 모두 통과, 범위 실행이라 전체 80% 등으로 0이 아닌 값 — 시험 실패 아님(안내문대로) |
| `npm test`(전체) | 217 파일, 1,240개 통과(U9 전 191 파일 1,087개), 전체 줄 커버리지 96.27% |
| 끝-끝 | 78개 통과(U9 6개 포함), axe 모든 등급 0건 라이트·다크, CSP 0건 |
| `npm run verify` | 종료 코드 0(묶음 조정·리뷰 수정 뒤 다시 돌림) |

줄 커버리지(전체 실행): `record-reader/trace.ts` 96.08%, `u9-traceability/chain/**` 99.25%, `tree-model.ts` 100%.

## 성능·메모리 (로컬)

| 항목 | 측정 | 한도 |
|---|---|---|
| 미리 만들기 전체(2,000 인텐트, 파일 20,800개) | 2,599~2,728ms(리뷰 수정 뒤 최종 verify), 한 번 4,122ms(묶음 조정 뒤 전체 verify 중) | 5,000ms(CI 10,000) |
| 미리 만들기 중 `/status` 최대 | 1.1ms | 250ms |
| 목록(미리 만든 뒤) 중앙값 | 3.4ms | 300ms |
| 인텐트 10개 바뀐 다시 만들기 | 500~824ms | 1,000ms |
| C15 첫 요청 | 21.3~38.7ms | 500ms |
| C15 응답 크기 | 112,728B | 1MB |
| C16(캐시 있음) | 0.2ms | 30ms |
| 큰 인텐트 사슬 만들기 | 4.5ms | 200ms |
| 다시 읽기와 겹친 미리 만들기 | 651~1,241ms | 기록만 |
| 목록 요약이 남긴 heapUsed | +4.1MB | 60MB |
| 만드는 중 최대 heapUsed | +35.3MB(절대 82MB) | 200MB |
| 상세 LRU | 20개, 34,350줄, 13.3MB | 20개·50,000줄 |
| 끝-끝 | 추적 탭 323ms(지연 조각 첫 불러오기 포함), 첫째 층 1ms, 둘째 층 2ms, 목록 320ms | 1초·100ms·100ms·3초 |

미리 만들기의 대부분은 디스크 읽기다(macOS에서 파일 2만 개를 그냥 읽는 데 약 2.2초). 전체 시험을 함께 돌리면 4.1초까지 올라 한도 5초까지 여유가 크지 않다 — GitHub Actions에서 흔들리면 fix-forward로 측정 방법(단독 실행 프로젝트 등)을 다시 본다(한도는 바꾸지 않음).

## 진입 묶음 (NFR10.3·NFR10.31)

| 항목 | 바이트(gzip) | 진입 파일 수 |
|---|---|---|
| U9 전(U12 뒤) | 696,218 | 3 |
| 지연 불러오기, 조정 전 | 708,675(+12,457) | 10 |
| **U9 뒤(조정 후)** | **700,015(+3,797)** | **3** |
| `ENTRY_GZIP_LIMIT`까지 여유 | 9,595 | |

지연 조각: TraceTab 3,767B, TraceListPage 2,768B(+ CSS 하나), TraceSummaryLine 556B. 지난 지연 묶음(markdown 46.8KB, report-export 106.3KB, export 경로 129.7KB) 크기·한도 그대로.

## 기존 시험 기대값 변경과 이유 (team.md 규칙 — 단언 수 줄이지 않음)

| 시험 | 바뀐 것과 이유 | 단언 수 |
|---|---|---|
| `tests/u10-visual-kit/server/vitest-config.test.ts` "eleven targets" | 11 → 14(U9 경로 기준 셋), U9 범위 확인 시험 1개 더함 | 3 → 3, + 새 시험 |
| `tests/u1-walking-skeleton/web/app-shell.test.tsx` 등록 목록 | 목록에 `u9-traceability`(등록 파일이 하나 늘어남) | 1 → 1 |
| `tests/u11-intent-detail/web/detail-tabs.test.tsx` "four tabs while no unit fills" | 시험 앱에서 U9 등록을 빼서 같은 조건(U9가 추적 자리를 채우게 됨) | 2 → 2 |
| `tests/u11-intent-detail/web/summary-tab.test.tsx` traceSummary 자리 | 시험 앱에서 U9 등록을 빼서 probe가 자리를 채움(같은 이유) | 2 → 2 |
| `tests/e2e/u11-intent-detail/detail-tabs.spec.ts` ?tab=trace | 탭 다섯(추적 포함), ?tab=trace는 추적 탭 선택(실제 앱에서는 U9 등록을 뺄 수 없음) | 쿼리마다 2 → 2 |

## 샘플 데이터 (지어낸 값, 상태 파일·감사 기록 그대로)

| 인텐트 | 상위 FR | 하위 FR | NFR Met | 끊김 |
|---|---|---|---|---|
| orders `260902-order-history-export` | 2/3 | 4/7(해당 없음 1, 끊김 1) | 3/6(충족 안 됨 1, 확인 안 됨 1, N/A 1) | 2(알 수 없는 값 1) |
| insights `260810-usage-metrics-pipeline` | 1/2 | 5/6(끊김 1) | 4/4 | 2 |
| payments `261020-refund-automation` | 0/2(진행 중 2) | 0/3(진행 중 3) | 0/0 | 0 |

## 지난 인텐트 261029 대조

NFR 272/274(N/A 2), 하위 FR linked 66·broken 1(FR4.1)·N/A 1(FR16.5)·분모 67, 판정 표 274줄, 읽기 문제 0, 사슬 만들기 200ms 안 — 기대값 그대로.

## 추적

`traceability.json`: 업스트림 83개 — OK 79, N/A 2(AC5.1.1·AC5.1.3, U11 몫), Deferred 2(AC1.5.3·BR94.2 — `deferred-backlog.md` 처리 표시는 인텐트 마무리 때). 추적 검사 통과.

## 리뷰 반영 (iteration 1, READY — Major 1·Minor 6)

- Major: cannot-judge에서 옆 가지 단계(domain-design·units-generation)를 빼는 규칙을 rules.md BR91.7에 적었다.
- 200개 초과 때 inception 파일을 먼저 남김(잘리는 쪽은 construction) — 시험 단언 더함.
- 인텐트 16MB 예산이 바닥나 못 읽은 파일은 `too-many-files`(인텐트당 한 번), 파일 자체 한도 초과는 `too-large` 그대로 — 이번 단위가 새로 만든 16MB 시험 기대값을 too-large 넷 → too-many-files 하나로 고침.
- 트리 onKeyDown은 Alt·Ctrl·Meta 조합을 처리하지 않음(브라우저 단축키 보존) — 시험 더함.
- `createSafeFs` 실패 약속은 `fsBySource`에서 지워 다음 요청이 다시 시도 — 시험 더함.
- 단위 폴더 realpath가 출처 루트 밖이면 빼고 `unsafe-path` — 시험 더함(비용은 폴더마다 realpath 한 번, 미리 만들기 시간 차이 없음).
- 미리 만들기 5초 한도 여유: 지켜봄(GitHub Actions 결과로 판단, 한도 그대로).
