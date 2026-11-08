**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

NFR Requirements(U21) advisory 검토. 상류 입력(FD BR131~BR133·앞 검토 R-1~R-6·requirements NFR1~NFR11·team.md)과 실제 코드(`scale.test.ts`, `u8-setup.ts`, `src/server/u8-reports-analytics/index.ts`, `src/server/u6-governance/index.ts`, `vite.config.ts`, `scripts/check-bundle.mjs`, `vitest.config.ts`, `ShellLayout.tsx`, `TopBar.tsx`, `polish.spec.ts`)을 대조했다.

### Major

**M-1. 규모 요구(NFR1.211·1.212·1.213·1.216)가 지금 시험 구조로는 잴 수 없는 전제를 깔고 있다**
- 파일·행: `performance-requirements.md` NFR1.211~1.213, `scalability-requirements.md` NFR1.216.
- 근거 1: `scale.test.ts`의 규모 시험은 `u8Double`(`tests/u8-reports-analytics/fixtures/u8-setup.ts:209-215`)의 **가짜** `governance`를 쓴다. 이 가짜는 `view()`만 있고 `GovernanceDoor`(`src/server/u8-reports-analytics/index.ts:81-86`)도 `view()` 하나뿐이다. 새 종류가 `aidlcAdoption`을 부르면 이 가짜에 메서드를 더하고 `syntheticWorld()`에 2,000 프로젝트 × 50 플러그인의 요약 데이터를 만들어 줘야 한다. 요구서는 "저절로 들어간다"고 쓰지만 가짜를 고치지 않으면 루프가 던진다.
- 근거 2: 가짜 문은 U16의 지연 메모(`aidlcOf`, `u6-governance/index.ts:1042-1058`의 `prepareAidlc`+`buildAidlcJudgement`)를 거치지 않는다. 그래서 `scale.test.ts` 루프의 cold 1초는 확산 접기 비용만 재고, 새 종류의 **진짜 첫 요청 비용**(메모 첫 계산 + 접기)은 재지 못한다. NFR1.212가 쓰는 `synth-governance.ts`는 `tests/u6-governance/fixtures/` 아래의 U6 원시 스냅샷 생성기이지 U8 `GovernanceDoor` 가짜용이 아니다. 실제 U6를 쓰는 길은 `u8-setup.ts`의 실제 U6 연결 경로(285-335행)뿐이다.
- 근거 3: NFR1.213의 "`aidlcBuilds` 1회"는 두 번째 요청이 분석 캐시(`index.ts:254-260`, 키 `snapshotId|kind|from|to|today`)에서 문을 부르기 전에 끝나므로 자명하게 참이다. 의미 있는 확인은 "/plugins 쪽이 먼저 메모를 만든 뒤 확산 요청이 와도 1회"와 "확산 요청이 먼저여도 /plugins가 다시 만들지 않음"이다.
- 요구 조치: (a) `GovernanceDoor`에 `aidlcAdoption`을 더하고 `u8-setup.ts`의 가짜와 `syntheticWorld()`를 어떻게 확장하는지(2,000×50 결정적 데이터, 가짜는 즉시 반환)를 NFR로 적는다. (b) 실제 U6로 2,000×50 fixture를 올린 별도 server 시험을 요구해 첫 확산 요청(메모 첫 계산 포함)의 cold 한도를 **U16이 이미 지키는 값(`adoption.test.ts`의 cold 1,000ms, warm 300ms) 또는 NFR1.64의 1,000ms/100ms 중 어느 것인지 못 박는다**. 한도를 새로 정하거나 올리지 않는다. (c) `aidlcBuilds` 확인을 위 두 순서의 교차 시험으로 바꾼다.

**M-2. NFR10.211이 대는 "같은 방식" 선례가 실제 구조와 다르고, 지연 묶음에 필요한 변경 파일이 빠졌다**
- 파일·행: `performance-requirements.md` NFR10.211, `tech-stack-decisions.md` NFR11.212.
- 근거: 보고 화면의 네 탭(`BottleneckTab`·`OrgComparisonTab`·`QualityTab`·`RuleSpreadTab`)은 `ReportsPage.tsx:31-45`에서 **정적 import**로 진입 묶음에 들어 있다. 지연되는 것은 차트 파일(`REPORT_CHART_FILES`, `heatmap/`)과 내보내기뿐이고, 그 청크들은 `vite.config.ts`의 모듈 판정 함수로 이름이 붙는다(`isReportChartModule` 등). 탭 본문을 폴더 단위로 지연시킨 선례는 U16의 `governance-plugins`(`isGovernancePluginsModule`, `PluginsTabsBoundary`의 `import()`)다. 새 `PluginSpreadTab.tsx`를 지연시키려면 `import()` 경계 + `vite.config.ts` 청크 규칙(또는 `report-charts` 파일 목록 확장) + `scripts/check-bundle.mjs` 검사 등록 여부 판단이 필요한데, NFR11.212의 코드 위치 목록에는 `vite.config.ts`·`check-bundle.mjs`가 없다. 또 `report-charts`에 넣으면 그 청크의 한도·"진입이 정적으로 닿지 않음" 검사에 영향이 가고, 새 청크로 두면 `check-bundle`이 모르는 청크라 한도가 걸리지 않는다.
- 요구 조치: 선례를 `governance-plugins`로 바로잡고, (a) 지연 경계 위치, (b) 청크를 새로 만들지 기존에 합칠지, (c) `check-bundle.mjs`가 그 청크를 어떻게 검사하는지(진입에서 정적 도달 불가·크기 한도 중 무엇)를 NFR로 적고 NFR11.212 코드 위치에 `vite.config.ts`·`check-bundle.mjs`를 더한다. 진입 한도(709,610B)는 그대로 둔다.

### Minor

- **m-1. NFR3.212 (c)** "Tab 순서가 늘지 않는다"는 ButtonDropdown 메뉴 항목이 Tab이 아니라 화살표로 이동하므로 거의 자명한 조건이다. 실제로 막아야 할 것은 "비활성 항목이 메뉴 화살표 이동에서 조작 항목처럼 잡히는지"와 `aria-disabled`/`disabledReason` 읽힘이다. 지금 `SettingsMenu`(`TopBar.tsx:187-230`)는 `disabled`+`disabledReason`을 이미 쓰지만 항목 `description`·묶음 제목 후보가 설치된 Cloudscape 버전에서 되는지는 이번 검토에서 확인하지 못했다(설계에서 한 줄로 확인하고 후보를 좁힐 것).
- **m-2. NFR3.213·NFR3.214** 어느 쪽(페이지)에서 문서 스크롤을 재는지 목록이 없다. NFR3.211은 대시보드·인텐트 목록만 적었다. 900px 문서 스크롤·시작 버튼 한 줄을 잴 화면 목록(FD 4절의 화면과 U18 900×900 e2e 포함)을 고정할 것.
- **m-3. NFR6.215** "공용 `watchProblems`"는 지금 `polish.spec.ts:35`의 파일 안 함수이고 e2e에서 이 파일만 쓴다(다른 파일 영향 없음 확인). 꺼내 둘 위치(예: `tests/e2e/` 아래 공용 헬퍼)와, `response >= 400` 규칙이 일부러 4xx를 내는 기존 시험(400/404 확인)과 섞이지 않도록 감시 시작 시점을 요구서에 한 줄 적을 것.
- **m-4. NFR9.212** "못 덮으면 더하지 않는다"는 탈출구가 있어 요구가 약하다. 입출력 없는 순수 파일이라 U21 시험만으로 95% 가능하므로 "더한다"를 기본으로 하고, 못 덮을 때는 사유와 실측을 요구해 요청자와 정하게 하는 편이 낫다. 현재 `PATH_TARGETS`는 31곳이고 `vitest-config.test.ts:98`의 `toHaveLength(31)`·주석 표 갱신이 필요하다는 서술은 맞다.
- **m-5. NFR2.211** "기간 없는 종류 선례"로 `from`/`to` 400을 낸다고 했는데, `routes.ts`의 `/analytics/:kind`가 기간 없는 종류에 이미 그렇게 거절하는지는 확인하지 못했다. 선례가 없다면 새 규칙이므로 NFR7.211의 "404·400 규칙도 불변"과 부딪힐 수 있다. 설계에서 해당 분기를 코드로 확인해 근거 행을 적을 것.
- **m-6. NFR1.217** "쓰지 않는 쌍이 응답에 없음"의 응답 크기 상한(바이트)이 없다. U16 시험은 4MB 상한을 갖고 있다. 같은 상한을 쓸지 적으면 2,000×50에서 측정 가능해진다.

### 확인된 사항

- 한도: cold 1초·warm 100ms·선형 2.5배·진입 709,610B 모두 올리거나 낮추지 않았다. CI 배수는 2배 그대로다. team.md의 "한도 올리지 않음"과 일치한다.
- 분석 캐시(NFR1.213): 종류별이 아니라 `(snapshotId, kind, from, to, today)` 키의 LRU 8개(`ANALYTICS_CACHE_SIZE=8`)이고 새 스냅샷에서 비운다. "종류별 스냅샷 캐시"라는 표현은 대략 맞고, 종류가 하나 늘어도 8개 상한 안이다.
- NFR6.213: `aidlcAdoption`의 최대 재시도는 `MAX_ATTEMPTS = 5`이고 소진 시 409 `READ_IN_PROGRESS`다. 요구서와 일치한다. 지연 메모는 거부가 슬롯에 남지 않게 되어 있다(`promise.catch`).
- NFR1.215·NFR6.212: `ShellLayout.tsx:192`는 `useState(true)`라 지연 초기화로 `matchMedia`를 1회 읽고 없으면 `true`로 떨어뜨릴 수 있고, 리스너 0회는 `matchMedia`를 스파이로 바꿔 `addEventListener`/`addListener` 호출 수를 세어 확인할 수 있다. 요구서대로 측정 가능하다.
- NFR9.212: `calc/**` 밖의 새 순수 파일을 소유 단위로 더하는 것은 team.md의 소유 정의(자기 시험만으로 전체 커버)와 맞고 현실적이다.
- NFR11.211: `GovernanceDoor`에 메서드를 더하는 범위가 U8→U6 문 경계 안이라는 서술이 맞다. 다만 가짜 문 구현은 `u8-setup.ts`의 한 곳(+ 실제 U6 연결)이라 갱신 범위가 좁다(M-1에 반영).
- 영역 누락 없음: NFR1~NFR11 모두 판정이 있고 NFR4 N/A는 "새 샘플 데이터 없음"이라 타당하다. NFR2의 "새 파일 읽기 상한"은 이 단위가 새 파일을 읽지 않으므로 해당 없음이 맞다.
- FD 검토 R-1~R-6의 이월: 지연 묶음(NFR10.211, 단 M-2 보강 필요)·설정 메뉴 모양(NFR3.212)·소유자(NFR9.212)·폭 판정 시험(NFR1.215·NFR6.212)·U18 900×900 위험 항목(NFR7.212)·콘솔 오류 기준(NFR6.215)이 모두 요구서에 들어왔다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/nfr-requirements/performance-requirements.md > NFR1.211, NFR1.212, NFR1.213 and scalability-requirements.md > NFR1.216 | 지금 규모 시험은 `view()`만 있는 가짜 Governance 문을 쓰므로 새 종류는 그대로 들어가지 못하고, 가짜는 U16 지연 메모를 거치지 않아 진짜 첫 요청 비용을 재지 못한다. `aidlcBuilds` 1회 확인은 분석 캐시 때문에 자명하게 참이다. | 문 확장과 가짜·fixture 확장(2,000×50)을 요구로 적고, 실제 U6로 첫 확산 요청의 cold 시간을 재는 시험과 그 한도(기존 값, 올리지 않음)를 못 박는다. 메모 1회 확인은 /plugins와 확산 요청 두 순서의 교차 시험으로 바꾼다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/nfr-requirements/performance-requirements.md > NFR10.211 and tech-stack-decisions.md > NFR11.212 | 보고 탭 네 개는 정적 import이고 지연되는 것은 차트·내보내기뿐인데 "같은 방식"이라 적었다. 탭 본문 지연의 실제 선례는 `governance-plugins`이며 `vite.config.ts` 청크 규칙과 `check-bundle.mjs` 검사 등록이 코드 위치에서 빠져 있다. | 선례를 바로잡고 지연 경계·청크 소속·`check-bundle` 검사 방식을 요구로 적고 NFR11.212에 `vite.config.ts`·`check-bundle.mjs`를 더한다. 진입 한도는 그대로 둔다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/nfr-requirements/observability-requirements.md > NFR3.212 | "Tab 순서가 늘지 않는다"는 메뉴 항목이 화살표로 이동하므로 거의 자명하고, 후보 두 가지(항목 설명·묶음 제목)가 설치된 Cloudscape 버전에서 되는지 확인되지 않았다. | 화살표 이동에서 조작 항목처럼 잡히지 않음과 `aria-disabled` 읽힘으로 조건을 바꾸고 설계에서 후보를 코드로 확인한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/nfr-requirements/observability-requirements.md > NFR3.213, NFR3.214 | 900px 문서 스크롤·시작 버튼 한 줄을 잴 화면 목록이 없다. | 대상 화면 목록(U18 900×900 e2e 포함)을 고정한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/nfr-requirements/reliability-requirements.md > NFR6.215 | 공용 `watchProblems`는 지금 `polish.spec.ts` 안의 함수이고 꺼낼 위치와, 일부러 4xx를 내는 시험과 섞이지 않게 할 방법이 없다. | 공용 헬퍼 위치와 감시 시작 시점을 요구서에 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/nfr-requirements/tech-stack-decisions.md > NFR9.212 | "못 덮으면 더하지 않는다" 탈출구가 요구를 약하게 한다. 입출력 없는 순수 파일이라 덮을 수 있다. | 더한다를 기본으로 하고 못 덮을 때는 사유·실측과 요청자 확인을 요구한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/nfr-requirements/security-requirements.md > NFR2.211 | 기간 없는 종류가 `from`/`to`에 400을 내는 선례를 확인하지 못했다. 선례가 없으면 새 규칙이라 NFR7.211과 부딪힌다. | 설계에서 해당 분기를 코드로 확인해 근거를 적는다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/nfr-requirements/scalability-requirements.md > NFR1.217 | 2,000×50에서 응답 크기 상한이 없다(U16 시험은 4MB 상한). | 응답 바이트 상한을 적고 같은 fixture에서 확인한다. | New |
