# 논리 구성 요소 — U32 u32-anomalies

> 입력: `nfr-design/{performance,security,scalability,reliability,observability}-design.md`, `nfr-requirements/tech-stack-decisions.md`, `functional-design/{functional-spec,frontend-components,entities}.md`, `inception/contract-design/contract-summary.md`(C48, C59, C60, C63). 대조한 코드: `src/server/main.ts`(단위 연결 순서), `src/web/app-shell/registry.ts`, `src/web/u3-hierarchy-people/slots.tsx`(`SLOT_OWNERS`), `src/web/u10-value-insights/register.ts`, `vitest.config.ts`(프로젝트 include, PATH_TARGETS).

## 1. 구성 요소

| ID | 구성 요소 | 파일 | 책임 | 통제·요구 |
|---|---|---|---|---|
| LC1 | 계약 | `src/shared/contracts/anomalies.ts`(새) + `index.ts` 다시 내보내기 | C48 타입(`Anomaly`, `AnomalyList`, `ScopeRef`, 선택 `counts`), `ANOMALY_REQUIRED_FIELDS` | NFR5.321 |
| LC2 | 결정 필요 행 해석 | `src/server/record-reader/deferred-backlog.ts`(새, 순수) | `DECISION_ROWS_MAX_BYTES = 65_536`, `parseDecisionRows(text, sourceId, rel)` | SC-2, NFR9.321 |
| LC3 | 결정 필요 행 읽기 | `src/server/record-reader/extras.ts`(`readSpaceDecisionRows` 더함), `types.ts`(`SpaceRecord.decisionRows?` 더함), 스페이스 읽기 호출 한 줄 | 크기를 정한 읽기, 문제 기록, cachedFile | SC-1, C60 |
| LC4 | 고정 시각 | `src/server/u7-demo/featured.ts`(`loadAnomalyAsOf` 더함), `index.ts` 다시 내보내기 | demo-guide `anomalyAsOf` 느슨한 읽기 | reliability-design.md 4절 |
| LC5 | 판정 | `src/server/u11-briefing/anomalies/detect.ts`(새, 순수) | `ANOMALY_RULES` 표, 종류별 함수 여덟, 겹침(BR324.1), id(SHA-256), 정렬, 유일성 검사 | NFR1.322, NFR9.321~9.322, SC-4 |
| LC6 | 범위·읽기 상태 | `src/server/u11-briefing/anomalies/scope.ts`(새, 순수) | 범위 색인 만들기, `filterScope`, `readStateOf`(BR322.3), `counts` | performance-design.md 3절, reliability-design.md 2절 |
| LC7 | 서비스 | `src/server/u11-briefing/anomalies/service.ts`(새) | 문 모양(구조 타입), 시도 본문, 목록 키·목록 하나, `clearMemo`·`builds`(시험용), 로그 | NFR1.321, NFR1.326~1.327, NFR6.323, SC-5 |
| LC8 | 경로 | `src/server/u11-briefing/anomalies/routes.ts`(새), `src/server/u11-briefing/index.ts`(새) | `GET /api/v1/anomalies`, 닫힌 질의, no-store, `{ data, meta }` | SC-3, SC-6 |
| LC9 | 연결 | `src/server/main.ts` | U10 다음에 `AnomalyService`를 만든다(store, U3 directory, U4 index, U5 ledger, U9 index, sampleAsOf, logger). 경로를 더한다 | — |
| LC10 | 화면 등록 | `src/web/u11-briefing/{register.ts,boundary.tsx,messages.ts}`(새) | 자리 셋 등록, LazyPlace 감싸개, 진입 문구 셋 | NFR8.321 |
| LC11 | 화면 부품 | `src/web/u11-briefing/{AnomalySlot,AnomalyList,AnomalyRow,AnomalyCount,EnableLink}.tsx`, `part-messages.ts`, `use-anomalies.ts`(새) | 청크 `anomalies`의 내용 | NFR3.321, NFR4.321, NFR6.324, SC-8 |
| LC12 | 자리 주인 | `src/web/u3-hierarchy-people/slots.tsx`(`SLOT_OWNERS` 셋), `SpaceDetailPage.tsx`, `Dashboard.tsx`, `src/web/u4-decisions-time/SummaryTab.tsx`(`NumberSlot` 한 줄씩) | 자리를 그리는 곳만. u11을 가져오지 않는다 | C59, `u11WebWhole` |
| LC13 | 빌드·시험 설정 | `vite.config.ts`(그룹 `anomalies`), `scripts/check-bundle.mjs`(`ANOMALIES_CHUNK`), `vitest.config.ts`(server·web include, perf include와 server exclude 둘 다에 perf 경로, PATH_TARGETS +2), `eslint.config.js`(메시지 6) | 측정과 경계 | NFR8.322, NFR9.321, NFR11.321 |
| LC14 | 데모 | `demo/demo-guide.json`(`anomalyAsOf`), `demo/workspaces/orders/aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md`(새) | 샘플 모드 고정 시각과 결정 필요 행 | SC-9, BR328.1 |
| LC15 | 시험 | `tests/u32-anomalies/{fixtures,server,web}/`, `fixtures/anomaly-world.ts`(perf 세계, performance-design.md 5절), `server/perf/anomalies.perf.test.ts`, `tests/e2e/u32-anomalies.spec.ts` | 단위·통합·계약·경계·perf·e2e | 전부 |
| LC16 | 앱 안 경로 검사 | `src/web/u11-briefing/app-path.ts`(새, 순수) | `isAppPath(path)`(SC-8) | SC-8 |

```mermaid
flowchart LR
  RR["record-reader (LC2·LC3)"] --> SNAP["snapshot (SpaceRecord.decisionRows)"]
  SNAP --> SVC["AnomalyService (LC7)"]
  U3["U3 directory"] --> SVC
  U4["U4 DecisionIndex"] --> SVC
  U5["U5 CostLedger"] --> SVC
  U9["U9 TraceIndex"] --> SVC
  U7["U7 loadAnomalyAsOf (LC4)"] -->|main.ts| SVC
  SVC --> DET["detect.ts (LC5, pure)"]
  SVC --> SCO["scope.ts (LC6, pure)"]
  SVC --> RT["routes.ts (LC8) GET /api/v1/anomalies"]
  RT -->|C48| WEB["web u11-briefing (LC10·LC11)"]
  WEB -->|registered places C59| OWN["web u3·u4 places (LC12)"]
```

<!-- Text fallback: record-reader가 deferred-backlog의 결정 필요 행을 스냅샷에 넣는다. AnomalyService는 스냅샷과 U3·U4·U5·U9 문, 그리고 main.ts가 넘긴 U7 고정 시각을 받아 순수 판정(detect.ts)과 범위 거르기(scope.ts)를 부르고, routes.ts가 C48로 답한다. 웹 u11-briefing은 그 답을 받아 u3·u4가 그리는 자리 셋에 등록된 부품으로 보인다. -->

## 2. 의존 방향

- 서버 `u11-briefing` → U3 `directory.ts`, U4·U5·U9 `index.ts`, `snapshot/index.ts`, `shared/contracts`. 그 밖은 막는다(security-design.md 2절).
- `record-reader/deferred-backlog.ts`는 아무것도 가져오지 않는다(순수, 문자열 연산만).
- 웹 `u11-briefing` → `app-shell`, `visual`(VisualKit), `api/client.ts`, `shared/contracts`, U3 `slots.tsx`. 자리 주인은 u11을 가져오지 않는다.

## 3. 시험 배치와 커버리지 (NFR9.321~9.322)

| 폴더 | 프로젝트 | 내용 |
|---|---|---|
| `tests/u32-anomalies/server/*.test.ts` | server | 판정(여덟 종류 × 맞음·바로 아래·경계, 겹침 (a)(b)(c), 결정성, 유일성), 범위·readState, 표 해석, 읽기(S1~S3), 경로(S5·S8, R3·R4), 서비스(키·동시·넣기 조건), 로그(O1~O3, S7), 고정 시각(R6), 계약, 경계(S9) |
| `tests/u32-anomalies/web/*.test.tsx` | web | 부품 상태, 모두 보기, 링크(S10), 실패(R7·R8, O4), ko·en 쌍 |
| `tests/u32-anomalies/server/perf/anomalies.perf.test.ts` | perf | performance-design.md 5절 |
| `tests/e2e/u32-anomalies.spec.ts` | e2e(Chromium channel) | 샘플 모드 팀 상세·요약 탭·대시보드, axe 라이트·다크, 키보드, ko·en, `watchProblems` |

- PATH_TARGETS에 두 줄을 더한다: `['src/server/u11-briefing/anomalies/detect.ts', ['u32-anomalies']]`, `['src/server/record-reader/deferred-backlog.ts', ['u32-anomalies']]`. 53 → 55다. `scope.ts`는 목표에 넣지 않고 전체 80% 안에서 덮는다. 목표를 더하면 자기 시험만으로 덮어야 하는데, 경로 시험이 함께 덮는 파일이라 소유 규칙(팀 관행)과 맞지 않기 때문이다.
- 기존 시험의 기대값이 바뀌는 곳은 코드 생성 첫머리에 확인한다. 데모 파일이 U6 문서 목록이나 수집 수치를 바꾸는지, 자리 셋이 기존 화면 e2e 배치를 바꾸는지 본다. 바뀌면 이유와 함께 기대값만 고치고 단언 수는 유지한다.

## 4. 기능 설계와 다른 점 (NFR Design에서 정함)

- 목록 키에 `mappingVersion`·`dataMode`를 더한다(performance-design.md 2절). 기능 설계 1절 5단계는 "스냅샷 id와 기준 시각"이었다.
- 고정 시각은 U7 함수가 읽고 main.ts가 넘긴다. 서버 u11은 U7을 가져오지 않는다(reliability-design.md 4절).
- ESLint 메시지는 41 → 47이다. NFR11.321의 43을 고친다(security-design.md 2절).
- 답 하나의 `items`는 500줄까지이고 `total`·`counts`는 전체 값이다(performance-design.md 4절, 검토 Major 1). 펼친 목록이 잘렸으면 끝에 안내 한 줄을 둔다(`u11.anomalies.truncated`). 기능 설계 화면 상태표에 없던 상태다. C48 계약 시험에 "items 수 ≤ total"을 더한다.
- perf 세계는 U32 전용이다(U12 `heroWorld`를 고치지 않음, 검토 Major 2).

> 이 판은 자문 검토(NOT-READY, Major 3·Minor 7) 뒤에 고친 판이다(Guard Policy off). 고친 곳은 다음과 같다. performance-design.md 1절(`lookupKey`)·4절(줄 수 상한)·5절(전용 세계, server exclude), security-design.md SC-4(좁은 타입)·SC-8(`isAppPath`)·4절(web-u2 예외)·S5·S10, reliability-design.md 3·4절(asOf Promise, 폴백 로그 위치), observability-design.md 1절(`debug`, 로거 모양), traceability.json(상위 10개 더함), 이 문서 LC13·LC15·LC16.
