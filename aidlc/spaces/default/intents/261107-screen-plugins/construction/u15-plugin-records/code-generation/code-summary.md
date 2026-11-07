# 코드 요약 — U15 플러그인 기록 읽기 (code-generation)

> 계획: `code-generation-plan.md` Step 1~20 (Testing Contract: test-after, Standard).
> 구현 방식: 각 층(계약 → 기록 읽기 → 스냅샷 → API → 화면 → 샘플 데이터)을 먼저 만들고, 같은 작업 단위 안에서 그 층의 시험을 쓰고 돌렸다.

## 만든 파일

- `src/server/record-reader/plugins.ts` — 플러그인 폴더 읽기(`readPluginFolder`): 1단계 하위 폴더 훑기, `lstat`+`realpath` 링크·고리 차단(루트 밖 `unsafe-path`), 매니페스트 해석(BR109.1~BR109.4), `stages/`·`contributions/` frontmatter의 `slug:`·`target:`(BR109.5·BR109.6), 한도 상수(64KB·16KB 앞부분·항목 200개·후보 1,000개), `readLimitedJson`·`readFrontmatterHead`(`openInside`, 한도+1바이트), `PluginReadIssueReason` 대응(BR111.2), `cachedFile` 재사용(BR110.5)
- `src/server/record-reader/harness-plugins.ts` — `.claude` 하니스만(BR110.1): 합성 도장(200개·16KB·`name` 기준), `harness.json` 선택 네 상태(기존 읽기 재사용, BR110.3), `stage-graph.json`(2MB, 플러그인 노드만, `nodeKey`)
- 시험: `tests/u15-plugin-records/`(fixtures 2, server 7, perf 1, memory 1, web 1 = 74개), `tests/e2e/u15-plugin-records/settings.spec.ts`(3개: 샘플 줄, axe 라이트·다크)
- 샘플 데이터(전부 지어낸 값): `demo/plugins/{prd-doc,design-handoff,review-kit,broken-plugin}`, `demo/workspaces/{orders,insights}/.claude/tools/data/*`, `demo/workspaces/studio/`(새 워크스페이스: `atlas-workspace.json`, intents, 인텐트 `261103-prd-pilot` 상태·감사 기록, `.claude/tools/data/*`)

## 고친 파일 (구현)

- `src/shared/contracts/records.ts` — `PluginComposeStamp`·`HarnessPluginSelection`·`PluginStageNode`·`PluginManifestRecord`·`PluginFolderRecord`·`PluginReadIssue`·`PluginReadIssueReason`; `HarnessRecord` 선택 필드 4개(더하기만, BR112.1)
- `src/shared/contracts/sources.ts` — `RegisteredSourceKind`에 `plugin-folder`, `SOURCE_ID_PATTERN`에 `plugin` 접두어, `Source.sample`
- `src/shared/contracts/common.ts` — `UNREADABLE_REASONS` 주석을 U15 기준으로 수정(다시 읽기가 `too-large`·`invalid-json`·`too-many-files`도 내고, 플러그인 읽기의 `unsafe-path`는 스냅샷에서 따로 더한다)
- `src/server/record-reader/{types,index,cursor,extras}.ts` — `SourceKind`에 `plugin-folder`·`demo-plugin-folder`, `SourceReadResult`에 플러그인 성공 갈래와 `resultKind`, `readOneSource` 분기(`rootedFs`), `readHarnessFields` 연결
- `src/server/source-registry/register.ts` — `plugin-folder` 등록 검사(BR107.1·BR107.2), `sourceIdFor` 접두어 표(BR107.3), `kindRank`·`assignRoles`에서 제외(BR107.5)
- `src/server/app-settings/index.ts` — `parseRegistration`이 `plugin-folder` 수용
- `src/server/reread/manager.ts` — Git 동기화에서 플러그인 폴더 제외
- `src/server/snapshot/{index,load}.ts` — `pluginFolders`(실패 갈래는 `folder-unreadable` 보기), 워크스페이스 갈래만 계층·`workspaceCount`, `unreadableLines` += 플러그인 `unsafe-path`(NFR6.153), 키·역할에서 플러그인 갈래 제외
- `src/server/u1-walking-skeleton/demo-sources.ts` — `demo:plugins` 샘플 출처(BR113.1)
- `src/server/main.ts` — 읽기 끝 로그에 `pluginFolders=… plugins=…`(NFR6.155)
- `src/server/u2-ingestion/routes.ts` — `registerBody`에 `plugin-folder`, 샘플 모드 `GET /sources` 샘플 줄(`location: demo/plugins`, `sample: true`, BR113.2; 실제 모드 없음)
- `src/server/u3-hierarchy-people/directory.ts` — `ProjectSourceKind` 정리
- `src/web/u2-ingestion/{SettingsPage.tsx,messages.ts}` — `u2.settings.kind.plugin-folder`·샘플 표시 문구(ko·en), `sample: true` 줄 삭제 버튼 없음
- `scripts/make-demo-audit.mjs` — `DEMO_INTENTS` 끝에 studio `261103-prd-pilot`(`prd-doc-generate` 실행, `prd-doc-review`는 체크리스트만, 사라진 슬러그 실행, BR114.3)
- `vitest.config.ts` — U15 include/exclude 4곳, `perf` 프로젝트(실파일 시간 측정을 다른 프로젝트 뒤 `groupOrder: 1`로 분리), `PATH_TARGETS` 22→24곳(두 새 파일, 소유자 u15-plugin-records)

## 주요 결정

- 성능 시험을 `perf` Vitest 프로젝트로 분리해 모든 프로젝트 뒤에 돌게 했다(team.md "측정 안정화 — 시험 나누기"; 한도 값은 그대로).
- `harness.json`은 기존 `readJsonFile` 결과를 재사용하고 새 문제를 더하지 않는다(BR110.3, 한 번 읽기).
- 플러그인 폴더 출처는 계층·역할·`workspaceCount`에 들어가지 않는다(BR107.5): 스냅샷 `pluginFolders`에만 실린다.

## 시험·커버리지 결과 (정확한 수치)

| 확인 | 결과 |
|---|---|
| `npx vitest run tests/u15-plugin-records --coverage` | 10파일 74개 통과. 경로 기준: `plugins.ts` 줄 100%(문 97.27%), `harness-plugins.ts` 줄 100%(문 96.11%) — 둘 다 95% 기준 통과. 범위 실행이라 전체 80% 줄(22.29%)로 끝남 — U14 요약과 같은 안내문이며 시험 실패 아님 |
| `npx playwright test tests/e2e/u15-plugin-records` | 3개 통과(샘플 줄, axe 라이트 0건, axe 다크 0건) |
| 성능(NFR1.152, 예열 뒤 5회 중앙값, CI 배수 2) | 첫 읽기 200개 368.6~427.8 ms(한도 1,000 ms), 다시 읽기 102.9~135.1 ms(한도 200 ms), 샘플 첫 읽기 3.7~4.3 ms(한도 200 ms) |
| 메모리(NFR1.155) | 출처 20 × 플러그인 200 + 하니스 2,000 유지 21.7 MB(한도 30 MB) |
| 지난 시험 전체(`npx vitest run`) | 267파일 1,531개 모두 통과 |
| `npm run verify` 전체 | **통과**(lint·prettier, typecheck, demo:audit:check, 시험 1,531개 + 커버리지, 끝-끝 95개, 묶음 검사). 전체 줄 커버리지 **96.61%**(문 94.58%), 경로 기준 **24곳 모두 95% 통과** |
| 묶음 크기 | entry 708,092 B gzip(한도 709,610), cost-charts 50,905 B(한도 153,600), report-charts 7,393 B(한도 10,905), export 경로 129.7 KB(한도 150 KB) — 모두 한도 안 |

## 바뀐 지난 기대값과 이유 (Step 18, 단언 수 유지)

studio 샘플 워크스페이스(프로젝트 1·팀 1·진행 중 인텐트 1, BR114.1)와 샘플 플러그인 폴더(깨진 매니페스트 1개, BR114.2), insights·studio의 새 `.claude` 폴더(BR114.1) 때문에 값만 고쳤다. 단언 수는 줄이지 않았다.

| 파일 | 무엇을 | 왜 |
|---|---|---|
| `tests/u1-walking-skeleton/server/demo-data.test.ts` | 워크스페이스 4→5(`studio`), 팀 6→7, 인텐트 9→10, 진행 중 5→6, intents.json 5→6, 상태 파일 9→10 | studio 워크스페이스 추가(BR114.1) |
| `tests/u1-walking-skeleton/server/org-directory.test.ts` | demo-platform 프로젝트 2→3·인텐트 5→6, 프로젝트 목록 +studio, 스페이스 6→7, 인텐트 합 9→10 | 〃 |
| `tests/u1-walking-skeleton/server/routes.test.ts` | `/intents` 9→10, demo-platform 프로젝트에 studio 줄 추가(단언 추가) | 〃 |
| `tests/u1-walking-skeleton/server/main.test.ts` | 합계 로그 정규식에 `pluginFolders=0 plugins=0` 꼬리 | 새 로그 꼬리(NFR6.155) |
| `tests/u1-walking-skeleton/server/{limit,record-reader,remote}.test.ts`, `tests/u2-ingestion/server/{audit,cursor,extras,perf}.test.ts`, `tests/u4-decisions-time/server/record-reader-ext.test.ts`, `tests/u6-governance/fixtures/*` | ok 갈래 좁히기(`resultKind !== 'plugin-folder'`) | `SourceReadResult`에 플러그인 성공 갈래가 생겨 타입을 좁힘(단언 수 동일) |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 경로 기준 22→24곳(값만) | U15 경로 기준 2곳 추가(NFR9.152) |
| `tests/u2-ingestion/server/demo-audit.test.ts` | 감사 파일 11→12, `DEMO_INTENTS` 9→10 | studio 인텐트의 클론 1개(BR114.3) |
| `tests/u3-hierarchy-people/server/demo-mapping.test.ts` | 알려진 클론 11→12, 미연결 클론 3→4 | studio 클론은 매핑표에 없음 |
| `tests/u3-hierarchy-people/server/{build,routes-hierarchy,routes-people,repos-json}.test.ts` | 프로젝트·팀·스페이스 수 +1(예: spaces 6→7) | studio 추가 |
| `tests/u6-governance/server/routes.test.ts` | insights 칸 `unknown/nf`→`claude/n`, `unknownReason` null, `no-harness-folder` 8→4; 버전 그룹에 `[null, claude, 2]` 추가, unknown 2→1 | insights·studio에 `.claude` 폴더가 생겨 판정 가능(도장 없음 = 버전 정보 없음) |
| `tests/u7-demo/server/scale.test.ts` | 프로젝트 5→6(저장소 제외 시 4→5) | studio 추가 |
| `tests/u9-traceability/server/read-status.test.ts` | 다시 읽기 이유 목록에 플러그인 이유 추가, `unreadableLines` before→before+1 | 깨진 샘플 매니페스트 1건(BR111.1, NFR7.151) |
| `src/shared/contracts/common.ts` | `UNREADABLE_REASONS` 주석(U9 이유 설명)을 U15 동작으로 수정 | 다시 읽기가 새 이유를 내게 됨 |
| `tests/e2e/u1-walking-skeleton/skeleton.spec.ts` | 인텐트 줄 9→10, demo-platform 5→6 | studio 추가 |
| `tests/e2e/u12-dashboard-hero/dashboard-hero.spec.ts` | 인텐트 카드 9→10 | 〃 |
| `tests/e2e/u13-cost-report-charts/charts.spec.ts` | 모델 차트 합계 $141.74→$161.36 | studio 인텐트 감사 기록 비용 +$19.62(BR114.5) |
| `tests/e2e/u2-ingestion/ingestion.spec.ts` | 줄 9→10, 읽지 못한 기록 0→1(상단 배지·`/status`) | 깨진 샘플 플러그인 1건(BR114.2) |
| `tests/e2e/u3-hierarchy-people/hierarchy.spec.ts` | 인텐트 9→10·진행 중 5→6, 미확인 클론 3→4(각 화면) | studio 추가 |
| `tests/e2e/u5-cost/cost.spec.ts` | 합계 $141.74→$161.36, 기간 ~2026-10-31→~2026-11-30, 진행 중 인텐트 2→3건 | studio 비용 줄(2026-11-03~04)과 진행 중 인텐트 |
| `tests/e2e/u6-governance/governance.spec.ts` | 확인 불가 9칸(폴더 없음 8)→5칸(폴더 없음 4); 확인 불가 칸 검사를 insights→sandbox 줄로 이동(같은 문구·같은 단언); insights 줄 4×`○ 미적용 (Claude Code)` 단언 추가; 버전 그룹 3→4(+`버전 정보 없음 · Claude Code · 2`, 하니스 모름 2→1), insights 링크는 새 그룹에서 확인; 프로젝트 상세 insights `플러그인 확인 불가`→`플러그인 켜짐 0/4` + 배지 `버전 정보 없음 (Claude Code)` 단언 추가 | insights·studio의 `.claude` 폴더로 판정이 바뀜. 없어진 배치(insights의 확인 불가)만 확인하던 단언은 새 배치(sandbox)를 확인하는 단언으로 바꿨고, 단언 수는 늘었다 |
| `tests/e2e/u9-traceability/trace.spec.ts` | 추적 목록 줄 9→10 | studio 인텐트(추적 정보 없음 줄) 추가 |

## 돌리지 않은 시험

- 없음. 단위·통합(1,531개), 끝-끝(95개), 커버리지, 묶음 검사까지 `npm run verify` 전체를 로컬에서 돌렸다. GitHub Actions(Node 22·24, `npm audit`)는 `main` 푸시 뒤에 돈다(team.md 2겹 검사).

## 계획과 다른 점 / 참고

- 계획에 없던 수정 파일: `src/server/record-reader/cursor.ts`(플러그인 갈래 타입 통과를 위한 작은 정리). 그 외는 계획 Step 1~17 범위 그대로다.
- 범위 커버리지 실행(`tests/u15-plugin-records --coverage`)은 전체 80% 줄 때문에 0이 아닌 코드로 끝난다(범위 실행은 전체 소스를 거의 안 돌리므로 22.29%). U14 코드 요약과 같은 상황이며, 이 실행의 목적인 두 새 파일 95% 기준은 통과했다. 어떤 기준 값도 낮추지 않았다.
- 흔들림(flaky) 관찰: `tests/u9-traceability/web/trace-tree.test.tsx`의 키보드 트리 시험이 verify 부하 중 1회 실패했다(포커스 이동 타이밍). 단독 실행과 이후 전체 실행 2회(1,531개)에서는 모두 통과했다. U15 계획 밖의 기존 파일이라 고치지 않았고, 요청자 확인용으로 남긴다(시간 한도 시험이 아니라 jsdom 포커스 타이밍 문제로 보임).

## 검토 반영 (READY, Minor 5)

- `source-manifest.json`에 빠져 있던 `tests/e2e/u6-governance/governance.spec.ts`, `tests/e2e/u9-traceability/trace.spec.ts`를 더했다(90개 경로).
- **`extras.ts` `readOptionalText` 동작 변화(검토 지적)**: 읽지 못한 파일이 이전에는 글자 `'unreadable'`을 돌려줘 부르는 쪽이 그것을 파일 내용으로 해석하며 문제를 한 번 더 냈다. 이제 `false`를 돌려줘 **파일 하나에 문제 하나**만 낸다(NFR6.153). 기존 기록에 읽지 못한 JSON이 있으면 `unreadableLines`가 그만큼 줄 수 있는 의도한 수정이고, 지금 샘플·시험에는 그런 경우가 없어 바뀐 기대값이 없다.
- **진입 묶음 여유**: 708,092 B / 한도 709,610 B(여유 약 1.5KB). U15는 화면 코드를 거의 더하지 않았다. U16 계획에 이 여유를 적어 두었고, U16의 새 화면 코드는 지연 묶음으로 나눠야 한다(한도는 낮추지도 올리지도 않음).
- 단위 커밋에서 이 단위 밖의 기록 변경(codekb, team.md, 지난 인텐트 상태)은 따로 커밋한다.
- `trace-tree.test.tsx` 흔들림은 CI에서 다시 나타나면 별도 커밋으로 안정화한다(fix-forward, 제한값 유지).
