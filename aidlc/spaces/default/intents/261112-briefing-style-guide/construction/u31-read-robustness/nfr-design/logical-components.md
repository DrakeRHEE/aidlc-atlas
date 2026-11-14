# 논리 구성 요소 — U31 u31-read-robustness

> 입력: `nfr-design/{performance,security,scalability,reliability,observability}-design.md`, `nfr-requirements/tech-stack-decisions.md`(NFR9.311·NFR11.311), `functional-design/{entities,rules,functional-spec,frontend-components}.md`, `inception/contract-design/contract-summary.md`(C57 변경), `vitest.config.ts`(PATH_TARGETS 57, perf 7파일), `eslint.config.js`(경계 메시지 47).

## 1. 구성 요소

| ID | 구성 요소 | 파일(새 ★) | 책임 | 규칙·요구 |
|---|---|---|---|---|
| LC1 | 상태 표 | ★`src/server/snapshot/freshness.ts`(순수) | SourceResult 표·실패·이어 읽기·캐시 표시 → 출처 상태, failedSources, partial, staleSources | BR311.1~311.8, BR317.1 |
| LC2 | 스냅샷 만들기 | `src/server/snapshot/{index,load}.ts` | 표 전체로 스냅샷(지금 `snapshotFromOutcome`을 표 입력으로), `partial`·`freshness`를 스냅샷에 실음, 공용 `metaOf(snapshot)` | BR311, BR317.1 |
| LC3 | 라우트 meta | u1~u11 `routes.ts`의 `metaOf` | 라우트마다 있던 meta를 LC2의 공용 함수로 바꿈 | BR317.1 |
| LC4 | 읽기 손잡이·진척 시계 | `src/server/record-reader/{index,limit}.ts`, ★`progress.ts`(순수) | 출처마다 손잡이(약속·진행·중단), 작업을 놓을 때 tick, 10초 진척 없음 → 정지 | BR312.1·312.5·312.6 |
| LC5 | 감사 조각 읽기 | `src/server/record-reader/{cursor,audit,safe-fs}.ts`, ★`audit-chunks.ts`(순수), ★`limits.ts` | 4 MiB 조각, 줄 4 MiB, 끝 16 KiB, inode(bigint), 조각별 임시 커서, 상한 상수 | BR313.1~313.3, BR314.1 |
| LC6 | 크기 상한 | `src/server/record-reader/{state,intents,extras}.ts` | stat → 상한 + 1 바이트 읽기(64 MiB / 허락 min(크기×2, 256 MiB)), LargeFile 목록 | BR314.1·314.2 |
| LC7 | 다시 읽기 관리자 | `src/server/reread/manager.ts`, ★`log-events.ts` | SourceResult 표, 출처별 읽기 상태, 이어 읽기 표·세대, 교체 함수 `applyResults`(동기), 제때 시점, 캐시 쓰기 줄 | BR311, BR312.2~312.4·312.7·312.8, BR315.2·315.3·315.5 |
| LC8 | 캐시 형식 | ★`src/server/reread/cache-codec.ts`(순수) | 직렬화(Map·Set·시각 변환), 해석 + 금지 키 + 깊은 검증 → 새 객체 또는 이유, 64 MiB 판정 | BR315.4, NFR2.314 |
| LC9 | 캐시 저장소 | ★`src/server/app-settings/read-cache.ts` | `read-cache/` 0700, load·write(원자, 세대 확인)·remove·clear·sweep(임시·고아) | BR315.1·315.2·315.4·315.5, SC-2~SC-6 |
| LC10 | 큰 파일 허락 | `src/server/app-settings/sections.ts`(새 부분 `large-files`) | 허락 저장·읽기, 출처 삭제 때 지움 | BR314.3, SC-8 |
| LC11 | 새 경로 | `src/server/u2-ingestion/routes.ts` | `GET /status`의 progress, `GET /sources`의 status reading·largeFiles, `POST /sources/:id/large-files`, `POST /read-cache/clear` | BR314.3, BR315.5, SC-7 |
| LC12 | 특이점 기준 시각 | `src/server/u11-briefing/anomalies/{detect,service}.ts` | 인텐트별 기준 시각 min(asOf, lastGoodAt), stale·staleAsOf | BR316.1·316.2 |
| LC13 | 오류 로그 필드 | ★`src/server/error-fields.ts`(순수), `src/server/main.ts` | `errorFields(x)`, 네 오류 줄 | BR318.1·318.2 |
| LC14 | 계약 | `src/shared/contracts/{common,sources}.ts` | `Meta.staleSources?`, `SourceStatus` reading, `ReadStatus.progress?`, `Source.largeFiles?` | C57 변경 |
| LC15 | 화면 알림 | `src/web/app-shell/{ShellLayout.tsx,messages.ts}` | 실패 줄 시각, 읽는 중 알림(ProgressBar) | BR317.2 |
| LC16 | 설정 지연 청크 | ★`src/web/u2-ingestion/read-settings/{load.ts,ReadSettings.tsx,messages.ts}`, `SettingsPage.tsx`(자리·reading 글자) | 큰 파일 목록·[이 파일 읽기]·[읽기 캐시 지우기] | BR314.3, BR315.5 |
| LC17 | 특이점 배지 | `src/web/u11-briefing/*`(지연 청크 anomalies) | 오래됨 배지 + 시각 | BR317.3 |
| LC18 | 설정·묶음 | `vitest.config.ts`, `eslint.config.js`, `vite.config.ts`, `scripts/check-bundle.mjs`(+`.d.mts`) | include 세 줄·exclude·PATH_TARGETS·perf, 경계 B1~B3(기존 블록에 합침), `read-settings` 청크 이름 묶음과 한도 | NFR8.313, NFR9.311·9.312, NFR11.311 |

```mermaid
flowchart LR
  RR["record-reader<br/>손잡이 · progress · audit-chunks · limits"] --> MGR["reread/manager<br/>SourceResult 표 · 이어 읽기 · applyResults"]
  MGR --> SNAP["snapshot<br/>freshness · metaOf"]
  MGR --> CODEC["reread/cache-codec (순수)"]
  CODEC --> STORE["app-settings/read-cache<br/>0700/0600 · 원자 쓰기 · sweep"]
  SNAP --> ROUTES["u1~u11 routes (meta)"]
  SNAP --> ANOM["u11 anomalies (기준 시각 · stale)"]
  MGR --> U2["u2 routes<br/>status · sources · large-files · clear"]
  SET["app-settings sections<br/>large-files"] --> RR
  U2 --> SET
  WEBSHELL["web app-shell 알림"] --> U2
  WEBSET["web u2 read-settings (지연)"] --> U2
```

<!-- Text fallback: record-reader(손잡이, 진척 시계, 조각 줄 나누기, 상한)가 결과를 다시 읽기 관리자에 넘긴다. 관리자는 SourceResult 표·이어 읽기·교체 함수를 쥐고 snapshot(신선도, 공용 meta)을 만들며, 캐시 형식(순수)을 거쳐 app-settings의 캐시 저장소에 쓴다. snapshot은 모든 라우트의 meta와 특이점 판정(기준 시각·오래됨)에 쓰인다. u2 라우트는 상태·출처·큰 파일·캐시 지우기를 내고, 큰 파일 허락은 app-settings의 새 부분에 저장되어 record-reader가 읽는다. 화면 쪽은 app-shell 알림과 u2 지연 청크 read-settings가 u2 라우트를 부른다. -->

## 2. 의존 방향

- record-reader는 app-settings·reread·snapshot을 가져오지 않는다(B1). 큰 파일 허락은 관리자가 읽기 옵션(`ReadOptions.allowLarge`)으로 넘긴다.
- 쓰기 가능한 fs 함수는 지금처럼 app-settings·source-registry/git만 가져온다(NFR5.2 그대로). 캐시 쓰기는 LC9가 한다.
- 순수 파일 다섯(LC1의 freshness, LC4의 progress, LC5의 audit-chunks, LC8의 cache-codec, LC13의 error-fields)은 fs·네트워크를 가져오지 않는다(B2).
- 웹 u2는 `read-settings/`를 `load.ts`의 동적 import로만 가져온다(B3).

## 3. 시험과 커버리지

| 폴더 | 프로젝트 | 내용 |
|---|---|---|
| `tests/u31-read-robustness/server/` | server | LC1~LC14의 시험(security-design S1~S11, reliability-design R1~R10, observability-design O1·O2·O4) |
| `tests/u31-read-robustness/server/perf/` | perf | NFR1.315·1.316(새 1파일) |
| `tests/u31-read-robustness/web/` | web | LC15~LC17 화면 시험(O3) |
| `tests/e2e/u31-read-robustness/` | e2e(Chromium channel) | 읽는 중 알림·실패 줄·설정의 큰 파일 목록·두 단추 axe 0건(라이트·다크), `page.route` 가짜 응답 |
| `tests/u32-anomalies/server/` | server | LC12의 새 분기 기대값(소유 단위 u32 시험에 더함, 단언 수는 늘기만 함) |

- PATH_TARGETS 57 → 62: `src/server/snapshot/freshness.ts`, `src/server/record-reader/progress.ts`, `src/server/record-reader/audit-chunks.ts`, `src/server/reread/cache-codec.ts`, `src/server/error-fields.ts`(소유 `u31-read-robustness`). 단위 한정 실행 `npx vitest run --coverage tests/u31-read-robustness`로 각 95% 이상이다.
- 이미 PATH_TARGETS에 있는 공유 경로 가운데 이 단위가 고치는 것(예: u32 `detect.ts`)은 소유 단위 한정 실행에서 95%를 지킨다. 소유 목록은 바꾸지 않는다.
- 경계 메시지 47 → 50, perf 7 → 8파일이다.
