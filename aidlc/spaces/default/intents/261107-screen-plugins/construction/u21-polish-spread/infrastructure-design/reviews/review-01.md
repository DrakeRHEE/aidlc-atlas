**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

인프라 설계 4개 산출물(infrastructure-specification.md, monitoring-design.md, cicd-pipeline.md, traceability.json)을 NFR 설계 산출물, 팀 규칙(team.md), 실제 저장소 파일과 대조했다. 새 인프라가 없다는 판단, 새 청크 등록 순서, perf 그룹, PATH_TARGETS 32, `secondaryText`, 되돌리기는 대체로 정확히 옮겨져 있다. 다만 사이드바 접힘의 영향 범위를 너무 좁게 잡았고, 청크 등록의 시험 영향도 축소해 적었다.

### Major

**M-1. 사이드바 접힘의 영향이 "U18 900×900 한 곳"이 아니라 e2e 전체다.**
- 파일·행: `infrastructure-design/cicd-pipeline.md` 15행(위험 항목), 11행(1단계). 근거는 `playwright.config.ts`의 `viewport: { width: 1280, height: 720 }`와 `ShellLayout.tsx` 192행 `useState(true)`.
- 근거: U21은 `navigationOpen` 초기값을 "1600 이상만 펼침, 900~1599는 접힘"으로 바꾼다(`nfr-design/logical-components.md` 폭 판정 행, `performance-design.md` 33행). e2e 기본 화면 폭 1280은 이 구간에 들어가므로, 폭을 따로 지정하지 않은 모든 e2e가 접힌 사이드바로 시작한다. 지금 `shell-navigation` 안의 링크를 클릭하거나 내용을 읽는 시험이 여럿 있다: `u14-polish-fixes/polish.spec.ts` 129·184행, `u9-traceability/trace.spec.ts` 237행, `u3-hierarchy-people/hierarchy.spec.ts` 206행, `u19-explorer-master-detail/explorer.spec.ts` 37·157·208행, `u7-demo/demo.spec.ts` 166행, `u2-ingestion/ingestion.spec.ts` 136행, `u20-trace-chain/trace.spec.ts`. 접힌 사이드바에서는 이 링크들이 보이지 않아 클릭이 실패하거나 읽기가 달라질 수 있다. 상류도 이 위험을 알고 있다. `nfr-requirements`의 NFR7.213은 "사이드바 초기 접힘이 장면 이동을 막지 않는다"를 요구하지만, 인프라 설계의 CI 표·traceability에는 이 위험이 없다.
- 요구 조치: CI 흐름의 위험 항목을 U18 900×900 한 줄에서 "기본 1280 폭을 쓰는 e2e 중 사이드바 링크나 내용에 의존하는 시험 전부"로 넓힌다. 위에 든 파일을 영향권 목록으로 적고, 구현자가 고칠 방법을 하나 정해 둔다. 예를 들어 e2e 공용 헬퍼가 사이드바를 먼저 여는 방법, 또는 해당 시험이 1600 이상 폭을 쓰는 방법이다. 값만 옮기고 단언 수를 유지한다는 team.md 규칙을 이 목록에도 적용한다고 명시한다. NFR7.213도 traceability에 추가한다.

**M-2. 청크 목록에 `plugin-spread`를 더하는 일은 u13 시험에서 "값만"의 변경이 아니고, 그 파일이 변경 목록에도 없다.**
- 파일·행: `infrastructure-design/cicd-pipeline.md` 11행("u13 `check-bundle-charts` 시험이 청크 목록 기대값을 얻음(값만)"), `infrastructure-specification.md` 17행(고치는 파일 목록).
- 근거: `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts`의 `good()` 가짜 manifest에는 네 청크(cost, report, explorer-panel, governance-plugins)만 있다. `checkChartChunks`는 `CHART_CHUNKS`의 각 항목마다 `namedChunk`를 호출하고, 이름 청크가 정확히 하나가 아니면 오류를 낸다(`check-bundle.mjs` 79~86행, 284~287행). 항목을 더하면 "passes a good build"의 `errors` 기대값 `[]`이 깨지고, `toEqual`로 오류 목록을 비교하는 (a)·(b) 시험도 `expected one chunk named "plugin-spread", found 0`이 하나 더 붙어 깨진다. `lines[4]`의 경로 줄 단언도 새로 필요하다. 고치려면 가짜 manifest에 동적 진입, 이름 청크, 파일 내용과 진입의 `dynamicImports`를 더해야 한다. U16이 governance-plugins를 더할 때 같은 일을 했다(같은 파일의 TABS 주석). 반면 u19 `check-bundle-panel.test.ts`는 오류를 이름으로 걸러 영향이 없다.
- 요구 조치: cicd 11행을 "u13 가짜 manifest에 `plugin-spread` 진입·청크·파일을 더하고, 경로 줄 단언을 추가한다(기존 단언 수 유지)"로 고치고, 이 파일을 `infrastructure-specification.md`의 고치는 파일 목록에 넣는다. "값만"이라는 표현은 지운다.

### Minor

**m-1. U18 위험 항목의 서술이 부정확하다.** (`cicd-pipeline.md` 15행)
`dashboard.spec.ts` 130~158행은 먼저 1600×1000으로 `goto`한 뒤 `setViewportSize(900×900)`로 줄인다. 폭 판정은 마운트 때 `matchMedia` 한 번이고 리스너가 없으므로(`performance-design.md` 33행), 이 시험은 사이드바가 펼쳐진 채로 900을 잰다. 접힘 때문에 깨질 단언은 거의 없다(카드 2×2 배치와 문서 가로 넘침 단언). 반대로 이 시험은 접힌 900 상태를 증명하지 못한다. 영향권이 되는 단언은 `tops[0]===tops[1]`, `tops[2]>tops[0]`, `overflow<=0`이다. 아울러 새 900px e2e와 0a 기준선은 `goto` **전에** 폭을 900으로 정해야 접힌 사이드바를 실제로 잰다. 이 순서를 명세에 한 줄 적는다. `explorer.spec.ts` 69행의 900×900 시험(하단 패널 y>450)도 같은 목록에 올린다.

**m-2. 0a가 보고 확산 탭의 지금 상태를 잴 수 없다.** (`cicd-pipeline.md` 9행)
0a는 "구현 첫 단계"에서 네 화면의 기준선을 재라고 하는데, 보고 확산 탭은 U21이 새로 만드는 화면이라 그 시점에 없다. 기준선은 세 화면(`/`, `/explore`, 플러그인 적용 현황 탭)으로 한정하고, 확산 탭은 탭이 생긴 뒤 첫 빌드에서 잰 값을 기록한다고 고친다. 0b(청크 분리 후 실측)와의 실행 순서 자체는 문제없다.

**m-3. 새 e2e의 `channel` 설정이 적혀 있지 않다.** (`monitoring-design.md` 8행, `cicd-pipeline.md` 11행)
`polish.spec.ts`의 `test.use({ channel: 'chromium' })`는 파일 단위 설정이고 `watchProblems` 자체는 일반 함수라 이사에 문제는 없다. 다만 기본 headless shell은 `/favicon.ico`를 요청하지 않고 전체 Chromium은 요청한다(해당 파일 주석). 콘솔 오류 0건을 사람의 브라우저 기준으로 보려면 새 e2e에도 같은 `channel`이 필요하다. 쓸지 말지와 이유를 한 줄로 정한다.

**m-4. traceability.json이 상류 ID 일부를 N/A 표시 없이 뺀다.** (`infrastructure-design/traceability.json`)
`nfr-design/traceability.json`에 있는 NFR1.214, NFR2.213, NFR3.212, NFR7.211, NFR8.211과 NFR1.68이 인프라 쪽 `upstream_ids` 22개에 없다. 대부분은 인프라와 무관하다고 판단할 수 있지만 N/A 행으로 남기는 것이 기록으로 낫다. 특히 NFR3.212(설정 메뉴 마지막 읽기의 axe·`secondaryText`)와 NFR7.212·NFR7.213(시험 이동·사이드바 접힘 영향)은 CI 단계에 실제로 걸리므로 OK 또는 N/A 사유와 함께 넣는다. 수록된 22개 ID는 상류 요구사항 ID와 모두 풀리고, N/A 판정(순수 함수나 시험 안에서 끝나는 것)은 타당하다.

### 확인된 사항

- `.github/workflows/ci.yml`은 Node 22·24 `verify`와 별도 `dependencies`(npm audit) 작업이며, "워크플로 무수정" 서술이 맞다. `package.json`의 `verify`는 lint, typecheck, demo:audit:check, test, test:e2e, check:bundle 순서이고 표와 일치한다.
- `check-bundle.mjs`: `ENTRY_GZIP_LIMIT` = 709,610B, `GOVERNANCE_PLUGINS_LIMIT_BYTES` = 61,440, `namedChunk` 79~86행이 명세와 같다. 재실측 702,963B는 직전 커밋 메시지와 같다. vite 그룹과 `CHART_CHUNKS` 등록을 같은 변경에 넣고 임시 한도로 시작한다는 순서는 실행 가능하다.
- `vitest.config.ts`: `PATH_TARGETS`는 지금 31곳이고, `perf` 그룹은 `fileParallelism: false`와 server exclude + perf include 구조다. 명세의 include·exclude 설명과 맞는다. `vitest-config.test.ts`의 개수 단언은 98행 `toHaveLength(31)` 한 곳과 95행 시험 이름, 주석 표(19·93행)이고 명세의 "개수·이름·주석" 동기화와 일치한다.
- `u7.css`의 `.u7-top__control`이 상단 표시줄의 `▶ 시연 시작` 단추이므로 줄바꿈 금지를 넣을 자리가 맞다. `tests/e2e/helpers/`는 이미 있는 폴더이고 새 파일만 더하면 된다.
- `demo/`에 U21이 바꿀 것은 없다. 확산 줄은 U15·U16 샘플 적용 상태에서 나온다.
- `secondaryText` 확정, 로컬 전용·`127.0.0.1`·태그 `v0.3.0`(Deployment), 되돌리기(직전 `main` 커밋 체크아웃, 이행 없음, 확산 줄은 파생 값)는 팀 규칙과 NFR 설계에 맞다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/infrastructure-design/cicd-pipeline.md > 위험 항목 (15행)과 1단계 | 사이드바가 900~1599에서 접힌 채 시작하는데 e2e 기본 폭이 1280이다. 폭을 따로 정하지 않은 e2e 전부가 접힌 사이드바로 시작하고, `shell-navigation` 링크를 쓰는 시험(polish, trace, hierarchy, explorer, demo, ingestion)이 영향을 받을 수 있다. 명세는 U18 900×900 한 곳만 위험으로 적었다. | 위험 항목을 "기본 폭 e2e 중 사이드바에 의존하는 시험 전부"로 넓히고 영향 파일 목록과 고치는 방법(헬퍼로 먼저 열기 또는 1600 이상 폭)을 정한다. 값만 옮기고 단언 수는 유지한다고 적는다. NFR7.213을 traceability에 넣는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/infrastructure-design/cicd-pipeline.md > 1단계 번들 항목, infrastructure-specification.md > 고치는 파일 | `CHART_CHUNKS`에 `plugin-spread`를 더하면 u13 `check-bundle-charts.test.ts`의 가짜 manifest에 그 청크가 없어 "good build" 시험과 오류 목록 비교 시험이 깨진다. 명세는 "값만"이라 적고 이 파일을 고치는 파일 목록에 넣지도 않았다. | 가짜 manifest에 `plugin-spread` 진입·청크·파일을 더하고 경로 줄 단언을 추가한다고 고쳐 적는다. 이 파일을 변경 목록에 넣는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/infrastructure-design/cicd-pipeline.md > 위험 항목 | U18 시험은 1600에서 `goto`한 뒤 900으로 줄이므로 폭 판정이 마운트 때 한 번뿐인 설계에서는 사이드바가 펼쳐진 채 측정된다. 영향권 단언과 접힌 900 상태를 증명하지 못한다는 점이 적혀 있지 않다. 새 900px e2e가 `goto` 전에 폭을 정해야 한다는 것도 없다. | 영향권 단언(`tops` 비교, `overflow`)을 명시하고, 새 e2e와 0a는 폭을 `goto` 전에 정한다고 적는다. `explorer.spec.ts` 69행도 목록에 올린다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/infrastructure-design/cicd-pipeline.md > 0a | 0a가 보고 확산 탭의 "지금" 기준선을 재라고 하지만 그 탭은 U21이 새로 만든다. | 기준선은 세 화면으로 한정하고, 확산 탭은 탭이 생긴 뒤 첫 빌드에서 잰 값으로 기록한다고 고친다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/infrastructure-design/monitoring-design.md > 화면 오류 행 | 새 e2e가 `channel: 'chromium'`을 쓸지 적혀 있지 않다. 기본 headless shell은 favicon을 요청하지 않아 사람 브라우저와 다르게 보인다. | 새 e2e의 `channel` 사용 여부와 이유를 한 줄로 정한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/infrastructure-design/traceability.json > upstream_ids | NFR1.214, NFR2.213, NFR3.212, NFR7.211~213, NFR8.211, NFR1.68이 N/A 표시 없이 빠졌다. NFR3.212와 NFR7.212·213은 CI 위험과 연결된다. | 빠진 ID를 OK 또는 N/A(사유 포함)로 추가한다. | New |
