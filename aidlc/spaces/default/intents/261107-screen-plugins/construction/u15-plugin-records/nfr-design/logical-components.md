# 논리 구성 요소 — U15 플러그인 기록 읽기

> 입력: 이 단위의 `nfr-design/` 다섯 문서, `nfr-requirements/tech-stack-decisions.md`(NFR11.152, NFR9.151~NFR9.153, NFR3.151, NFR8.151), `inception/domain-design/components.md`(RecordReader·SourceRegistry·DemoSources·SnapshotStore), `inception/contract-design/contract-summary.md`(C30·C31).

## 1. 놓는 곳

| 논리 구성 요소 | 파일 | 하는 일 | 실패 범위 |
|---|---|---|---|
| PluginFolderReader | `src/server/record-reader/plugins.ts`(새) | 플러그인 폴더 훑기, 매니페스트·frontmatter 해석, `readLimitedJson`·`readFrontmatterHead`, 한도 상수 | 파일 하나 또는 출처 하나 |
| HarnessPluginReader | `src/server/record-reader/harness-plugins.ts`(새) | 합성 도장·그래프 노드 해석, `harness.json` 결과 → 선택 상태 | 파일 하나(그 하니스의 그 필드) |
| RecordReader 진입 | `src/server/record-reader/index.ts`, `types.ts`, `extras.ts` | `readOneSource`에서 `readWorkspace` 전에 플러그인 폴더 분기, 새 성공 갈래(`resultKind: 'plugin-folder'`), `OkWithoutTime` 좁히기, `.claude` 하니스에 플러그인 필드 붙이기 | 출처 하나 |
| 공유 모양 | `src/shared/contracts/records.ts`, `sources.ts`, `common.ts`(주석) | C30·C31 필드 더하기 | — |
| SourceRegistry | `src/server/source-registry/register.ts` | `plugin-folder` 검사, `sourceIdFor` 접두어 표, `kindRank`·`assignRoles`에서 플러그인 폴더 빼기 | 요청 하나(400) |
| 출처 저장 구역 | `src/server/app-settings/index.ts` | `parseRegistration`이 `plugin-folder`를 받음(저장 → 재시작 뒤 등록 유지) | 구역 파일 하나 |
| 다시 읽기 | `src/server/reread/manager.ts` | Git 동기화 분기에서 플러그인 폴더 빼기 | — |
| 계층 출처 종류 | `src/server/u3-hierarchy-people/directory.ts` | `ProjectSourceKind`가 플러그인 폴더를 프로젝트 출처로 보지 않음 | — |
| DemoSources | `src/server/u1-walking-skeleton/demo-sources.ts` | `demo:plugins` 더하기 | — |
| 샘플 줄 | `src/server/u2-ingestion/routes.ts` | 샘플 모드 `GET /sources` 끝 줄, `registerBody` 열거 | 요청 하나 |
| SnapshotStore | `src/server/snapshot/index.ts`, `load.ts` | `pluginFolders` 싣기, `summarizeSources`·`buildSnapshot`·`snapshotFromOutcome`의 갈래 처리(reliability-design.md 2절), 문제 수 계산 | 스냅샷 하나 |
| 읽기 끝 로그 | `src/server/main.ts` | 수 두 개 더하기 | — |
| 설정 화면 최소 변경 | `src/web/u2-ingestion/SettingsPage.tsx`, `messages.ts` | `plugin-folder` 문구 ko·en, 샘플 표시, 샘플 줄 삭제 버튼 없음 | 화면 하나 |
| 샘플 데이터 | `demo/plugins/`, `demo/workspaces/{orders,insights,studio}/`, `scripts/make-demo-audit.mjs` | 일곱 상태와 간트 경우 | — |

## 2. 시험 배치

| 파일 | 덮는 것 |
|---|---|
| `tests/u15-plugin-records/server/plugins.test.ts` | 훑기·링크(밖을 가리키는 `stages` 링크, `plugin.json`이 폴더, 루트 자신, 고리)·한도(201개, 매니페스트 없는 폴더 300 + 있는 폴더 3, 후보 1,001개)·매니페스트·frontmatter·해석 횟수 0(두 번째 읽기, 해석 호출을 세는 fs 대역)·폴더 지우기 → 되살리기 |
| `tests/u15-plugin-records/server/harness-plugins.test.ts` | 도장·그래프·선택 상태 |
| `tests/u15-plugin-records/server/register.test.ts` | 등록 검사, id 접두어, 저장 → 재시작 뒤 등록 유지(`parseRegistration`), 역할 후보에서 빠짐 |
| `tests/u15-plugin-records/server/snapshot.test.ts` | 스냅샷 모양, 문제 수 계산식 표, 샘플 일곱 상태 기록 |
| `tests/u15-plugin-records/server/sources-route.test.ts` | 샘플 줄, 실제 모드에서 없음, 삭제 404 |
| `tests/u15-plugin-records/server/perf/plugin-read.perf.test.ts` | performance-design 3절 |
| `tests/u15-plugin-records/server/memory/plugin-memory.test.ts` | scalability-design 3절 |
| `tests/u15-plugin-records/server/demo-data.test.ts` | 저장소 검사(샘플), 생성 감사 기록 |
| `tests/u15-plugin-records/web/settings-kind.test.tsx` | 문구 키 ko·en, 샘플 줄 삭제 버튼 없음 |
| `tests/e2e/u15-plugin-records/settings.spec.ts` | 샘플 모드 설정 화면 axe 라이트·다크 0건 |

- `vitest.config.ts` 변경(지난 단위와 같은 네 곳):
  - `server` 프로젝트 `include`에 `tests/u15-plugin-records/server/**/*.test.ts`를 더한다.
  - `server` 프로젝트 `exclude`에 `tests/u15-plugin-records/server/memory/**`를 더한다.
  - `memory` 프로젝트 `include`에 `tests/u15-plugin-records/server/memory/**/*.test.ts`를 더한다(`--expose-gc`는 여기에만 있음).
  - `web` 프로젝트 `include`에 `tests/u15-plugin-records/web/**/*.test.tsx`를 더한다.
  - `PATH_TARGETS`에 `src/server/record-reader/plugins.ts`, `src/server/record-reader/harness-plugins.ts`를 소유자 [u15-plugin-records]로 더한다(22 → 24곳). `tests/u10-visual-kit/server/vitest-config.test.ts`가 목록을 단언하므로 그 기대값도 고친다.

## 3. 영향 범위

- 지난 시험 중 기대값이 바뀔 수 있는 곳(코드 생성에서 목록을 확정해 코드 요약에 남김):
  - 대시보드·계층 개수(+1 프로젝트, +1 인텐트)
  - 감사 기록에서 나오는 합계(경과·대기·의사결정·비용·주간·활동·핵심 지표)
  - insights의 U6 사내 도구 판정과 버전 줄
  - 출처 목록 시험(샘플 줄)
  - `common.ts` 주석을 단언한 시험
  - `.claude/tools/data/harness.json`이 루트 밖 링크일 때 `unreadableLines`가 새로 +1(reliability-design.md 3절)
  - `tests/u10-visual-kit/server/vitest-config.test.ts`의 `PATH_TARGETS` 개수(22 → 24)
  - 출처 저장 구역 시험(`plugin-folder` 항목이 받아짐)

## Assumptions & Open Questions

- [assumption] 끝-끝 시험 폴더는 지난 단위처럼 `tests/e2e/<unit>/`이다.
