## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### 전체 평가

U6 인프라 설계는 U5의 형식을 그대로 따르면서 "프로세스·포트·나가는 연결·실행 의존을 더하지 않는다"는 주장을 실제 설정과 맞춰 볼 때 대체로 사실이다. `package.json`에 새 의존이 필요 없고(`node:crypto`, `Intl`, Cloudscape 기존), `vitest.config.ts`의 `thresholds`(전체 80, time-rules 95, u5 ledger 95)를 낮추지 않고 `u6 rules 95`만 더하며, 구역 이름 `catalog`·`catalog-demo`는 `app-settings/sections.ts`의 `SECTION_NAME` 규칙(`^[a-z][a-z0-9-]*$`)에 맞고 원자적 쓰기·깨진 파일 개명도 U2가 이미 제공한다. `.prettierignore`에 `demo/`가 이미 있어 데모 조각 때문에 고칠 것이 없고, 고정 시험 입력을 임시 폴더에서 만든다는 방식도 저장소 규칙(실제 데이터 금지)에 맞다. 무료 실행 시간(U5 16~20분에서 17~22분, 30번이면 660분)은 산술이 맞고 월 2,000분 안이다.

다만 (1) 재시작 끝-끝 시험을 어떻게 하는지가 현재 Playwright 구성과 맞지 않게 비어 있고, (2) 추적 파일이 관찰 가능성 요구 NFR6.54~NFR6.56 세 건을 빠뜨렸다. 둘 다 Major지만 둘 이하이고 코드 생성을 막을 정도는 아니어서 READY로 판정하되, 코드 생성 전에 고치기를 권한다.

### 확인한 주장

| 주장 | 확인 결과 |
|---|---|
| 새 의존 없음, `audit` 그대로 | `package.json` 기준 맞음 |
| 경로 기준을 낮추지 않음 | `vitest.config.ts`의 기존 세 기준 유지 + 하나 추가, 맞음 |
| 구역 파일 이름·위치 | `sections.ts` 이름 규칙과 맞음, 모드별 두 구역 가능 |
| 데모 `settings.json` 추가가 기존 시험을 깨는가 | `readHarnessFields`가 이미 `<harnessDir>/settings.json`을 읽지만, 데모 `enabledPlugins`를 단정하는 기존 시험은 없다(`extras.test.ts`는 임시 워크스페이스 + `toMatchObject`, 필드 추가에도 안전). `record-reader.test.ts`의 변경 없음 지문 시험은 파일 목록을 읽을 때 계산하므로 안전. 그래서 "기대값만 고친다"는 문장이 가리키는 시험은 현재 확인되지 않음 |
| `.prettierignore` | `demo/` 이미 제외, 맞음 |
| 새 URL·이메일 | `demo/plugin-catalog.json`은 `demo/workspaces` 밖이라 U1 `demo-data.test.ts`(github.com/demo-* 허용 목록)에 안 걸린다. 그러나 `settings.json`과 orders `documentkb/index.json`은 그 안이라 걸린다(아래 Minor) |
| 설정 키 `jira-sync@demo-market` | U1 이메일 정규식은 점 있는 도메인이 필요해 걸리지 않음 |

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/infrastructure-design/cicd-pipeline.md > "U6가 더하는 것" 5. 끝-끝 시험 (AC4.1.1 "데이터 폴더를 임시로 두고 서버 재시작") | `playwright.config.ts`의 `webServer`는 서버 하나(포트 4781, `reuseExistingServer: false`, 데이터 폴더는 실행 전 비움)를 Playwright가 소유한다. 시험 안에서 이 서버를 재시작할 방법이 없고, 문서는 "임시로 두고 재시작"이라고만 써서 구현자가 방식을 추측해야 한다. 기존 U2 끝-끝도 서버를 재시작하지 않는다 | 방식을 못박는다. 예: 이 시험만 `mkdtemp`로 만든 별도 데이터 폴더와 다른 포트(`ATLAS_DATA_DIR`·`ATLAS_PORT`·`ATLAS_DEMO_SELF=off`)로 `node dist/server/main.js`를 시험 안에서 띄우고(U1 Origin 훅 때문에 `Origin`을 그 포트로 보냄), 건강 확인을 기다린 뒤 등록 → 종료 → 같은 데이터 폴더로 다시 띄워 확인하고, `afterAll`에서 프로세스 종료와 폴더 삭제를 한다. 또는 이 확인만 `store.test.ts` 수준의 서버 두 번 기동 통합 시험으로 내리고 끝-끝에서는 뺀다. 시험 쪽 `child_process` 사용은 앱 코드가 아니므로 "프로세스를 더하지 않는다" 주장과 충돌하지 않는다는 한 줄도 적는다 | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/infrastructure-design/traceability.json > upstream_ids, coverage | NFR 요구에는 NFR6.54(`catalog-saved` 로그), NFR6.55(`plugin-status-slow`/`-built` 로그), NFR6.56(응답 meta `droppedEntries`·이유별 확인 불가 줄 수와 화면 한 줄) 세 건이 있는데 추적에 없다(28건, 요구는 31건). 이 셋은 monitoring-design.md의 Metrics·Logs가 바로 다루는 항목이다. NFR2.36만 로그에 매핑돼 있다 | 세 건을 `upstream_ids`와 `coverage`에 추가한다. 대상: NFR6.54, NFR6.55는 monitoring-design.md Logs & Tracing + cicd-pipeline.md 1(`privacy-log.test.ts`, `perf.test.ts`)로, NFR6.56은 monitoring-design.md Metrics(`meta.unknownByReason`·`droppedEntries`)와 Alerts + cicd-pipeline.md 5의 확인 불가 흐름·화면 시험으로 적는다. 특히 NFR6.56 화면 한 줄을 확인하는 시험이 cicd-pipeline.md에 명시돼 있지 않으므로 어느 시험이 맡는지도 정한다 | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/infrastructure-design/cicd-pipeline.md > 5. 끝-끝 시험 마지막 문장 "끝나면 시험이 바꾼 데모 구역을 되돌린다" | U2·U5 끝-끝은 `beforeEach`와 `afterEach` 둘 다에서 API로 초기화한다(실패한 시험 뒤에도 다음 시험이 깨끗해야 하므로). U6 문장은 "끝나면"이라고만 해 실패 경로와 되돌리는 수단이 불분명하다. U2의 `reset`은 `catalog-demo`·`catalog`를 건드리지 않는다 | `beforeEach`·`afterEach`에서 카탈로그 데모 구역 초기화(`DELETE` 데모 구역 경로, '데모 기본값으로 되돌리기'와 같은 호출)를 하고, 실제 모드 구역(`catalog`)을 쓰는 시험이 있으면 그 정리도 적는다. 시연 규모 1초 시험(NFR1.55)은 되돌린 뒤의 첫 방문으로 재현 가능하게 한다 | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/infrastructure-design/cicd-pipeline.md > 4. 데모 조각, 6. 기존 시험 | 4번의 `demo-values.test.ts`는 호스트가 example.com 계열인지 본다고 하지만, orders의 `settings.json`과 `documentkb/index.json`은 `demo/workspaces` 안이라 기존 U1 `demo-data.test.ts`(URL은 `https://github.com/demo-*`만 허용)도 읽는다. 색인에 `docs.example.com` 같은 URL이 들어가면 그 시험이 실패한다. 6번도 "기대값만 고친다"고만 해 어떤 시험인지 말하지 않는다 | orders 색인 안에는 URL을 두지 않거나(문서 링크는 카탈로그 쪽에만) U1 허용 목록 변경을 명시한다. 6번에는 영향이 확인된 시험 이름(현재 조사로는 없음)을 쓰거나 "현재 영향 있는 시험 없음, 코드 생성 시 `npm test`로 확인"이라고 적는다 | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/infrastructure-design/monitoring-design.md > Metrics & KPIs | 자원 크기 한계(판정 캐시·색인 30MB, 카탈로그 파일 2MB — infrastructure-specification.md 자원 크기)는 Metrics 표에 없다. 메모리·파일 크기 시험이 CI에서 이를 지키는 유일한 수단인데 표만 보면 감시 대상이 아니다 | 두 행을 더한다: `governance.memory.test.ts` 30MB(NFR1.58), `store.test.ts` 2MB(NFR1.59), 임계값은 시험 한도 그대로 | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/infrastructure-design/cicd-pipeline.md > 1. Vitest 설정 | `server` 프로젝트의 `exclude`에 `tests/u6-governance/server/memory/**`를 더해야 한다는 말이 "(memory 제외)"로만 있다. 기존 `vitest.config.ts`는 단위마다 exclude 줄을 명시한다. 빠뜨리면 메모리 시험이 `--expose-gc` 없는 `server`에서도 돌아 실패한다 | `exclude`에 해당 줄을 더한다고 명시한다. `web/*.test.ts`(DOM 없음)를 `server`에, `*.test.tsx`를 `web`에 두는 구분도 U5처럼 한 줄로 적는다 | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 도구 실행 | 이 단계 정의에 검증 도구가 지정되지 않음. 실제 설정(`package.json`, `vitest.config.ts`, `playwright.config.ts`, `.prettierignore`, `eslint.config.js`, `sections.ts`)과 기존 시험을 직접 대조함 | 위 "확인한 주장" 참고. 시험 실행은 하지 않음(설계 단계) |

### 요약

서버·포트·의존·저장 위치·임계값 주장은 실제 설정과 맞는다. 재시작 끝-끝 시험의 방식(Playwright가 서버를 소유함)과 추적 파일의 NFR6.54~NFR6.56 누락 두 건은 코드 생성 전에 고치는 것이 좋다.

### Assumptions & Open Questions

None.
