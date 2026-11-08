**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

대상: `construction/u17-gantt-plugin-stages/nfr-requirements/` 8개 파일. 상류 입력(functional-design rules.md·functional-spec.md, requirements.md NFR1~NFR11, team.md, project.md)과 실제 코드를 열어 대조했다. 이 검토는 결정 지원용이며 수정 반복을 전제로 하지 않는다.

### Major

**M1. NFR9.172 — 소유자 추가 조건이 현실에서 성립하기 어렵고, 기본 동작이 반대로 적혀 있다**
- 근거: `src/web/u4-decisions-time/timeline/gantt-rows.ts`는 207행이고 `phaseMeaning`, `barOf`, `headBar`, `groupRuns`, `buildGanttRows`, `axisOf`가 모두 이 파일에 있다. 지금 소유자는 `vitest.config.ts:50`의 `[u11-intent-detail]` 하나이고, 같은 파일 38~40행 주석이 "Owned by U11 only"라고 밝힌다. `pathTargets()`(vitest.config.ts:110)는 단위 한정 실행에서 소유자에 든 경로를 전부 95%로 검사한다. U17 시험(귀속·묶기·계획된 행)은 새 코드만 건드리므로 기존 막대·단위 행·축 코드까지 U17 시험만으로 95% 덮으려면 U11 시험을 사실상 복제해야 한다. 이는 team.md의 "자기 시험만으로 그 경로 전체를 덮는 단위" 정의와 맞지 않는다. 또 새 묶기 코드가 같은 파일에 들어오면 U11 한정 실행도 새 코드가 U11 시험에 얼마나 닿는지에 영향을 받는데, 문서는 이 점을 다루지 않는다.
- 문서의 조건부 문구("못 덮으면 더하지 않고 실측을 적는다")는 안전장치로는 맞다. 그러나 NFR 문장의 본문은 "더한다"이고 확인 방법도 "U17 단독 실행 커버리지"뿐이라 구현자가 기본값을 "더한다"로 읽기 쉽다.
- 요구 조치: (1) 기본값을 "소유자를 더하지 않는다"로 뒤집고, 더하려면 U17 단독 실행에서 이 파일이 95% 이상임을 실측해 코드 요약에 적게 한다. (2) 설계로 넘기는 열린 항목에 "묶기 계산(`GanttModel.groups`)과 귀속 조합을 새 순수 파일로 분리해 그 파일만 U17 소유로 `PATH_TARGETS`에 더한다"를 권장 기본안으로 적는다. 그러면 단위 수는 29→30(또는 31)이 되므로 NFR9.172의 "단위 수는 29곳 그대로"도 함께 고친다. (3) `tests/u10-visual-kit/server/vitest-config.test.ts:92`의 키 순서 동기화가 `PATH_TARGETS` 변경마다 필요함을 확인 방법에 유지한다.

**M2. NFR1.175 — "노드 200개 상한"은 코드에 없는 상한이고, `meta.pluginStages` 응답 크기는 한도가 없다**
- 근거: 문서는 200을 "U15 폴더 수 상한과 같은 자리의 상한값"이라 한다. 실제로 200은 `MAX_PLUGINS_PER_FOLDER`(`src/server/record-reader/plugins.ts:33`)와 `MAX_COMPOSE_STAMPS`(harness-plugins.ts:175)이며, 단계 그래프 노드 수의 상한이 아니다. 단계 그래프는 `MAX_STAGE_GRAPH_BYTES = 2 MiB`(plugins.ts:31)로 바이트만 제한되므로 노드는 수천 개까지 가능하다. 그런데 BR130.1/rules.md가 `meta.pluginStages`를 "인텐트 하네스의 노드 전부"로 정하고 NFR1.174는 "요청 하나만 쓴다"고 하니, 간트 응답 크기와 화면의 슬러그 해시 구성 비용이 200으로 막히지 않는다.
- 요구 조치: (1) NFR1.175의 근거 문장을 사실에 맞게 고친다(200은 시연 규모 가정이지 기존 상한이 아님). (2) `meta.pluginStages`에 실을 항목 수 또는 바이트 상한을 정하거나, 간트에 필요한 것(체크리스트 슬러그와 일치하는 노드만)으로 줄이는지를 NFR로 못 박는다. 줄이지 않는다면 2 MiB 그래프 최악 규모에서 응답 크기와 `buildGanttRows` 중앙값을 재는 확인 방법을 더한다.

### Minor

- **m1. NFR1.171/1.173/1.175 확인 방법이 실제 시험과 어긋난다.** `tests/u11-intent-detail/server/gantt-perf.test.ts`는 한도 `CI ? 40 : 20`, 500 실행, 예열 2회 + 7회 중앙값으로 웹 순수 함수 `buildGanttRows`만 잰다(한도 값은 문서와 일치하고 올리지 않았다). 그러나 NFR1.173은 서버 쪽 슬러그→노드 해시 구성을 "NFR1.171 한도 안"으로 확인한다고 쓰는데, 그 한도는 웹 함수 시간이라 서버 귀속 비용을 재는 방법이 아니다. NFR1.175의 "노드 200개를 더한 케이스"도 `buildGanttRows`는 노드가 아니라 귀속 목록(계획된 행 수)만 입력으로 받으므로, 체크리스트에 귀속 있는 단계가 몇 개 들어가는 케이스인지(예: 200행 계획된 행 포함)를 적어야 의미가 있다. 서버 귀속에는 별도 시간 한도 없이 "선형 탐색이 아님(호출 횟수 또는 해시 구성 1회)"을 확인하는 방식으로 고치길 권한다. 기존 한도·배수는 건드리지 않는다는 점은 확인했다.
- **m2. NFR1.172의 확인 방법이 약하다.** `IndexSlot.builds`는 실제로 있고(`src/server/u4-decisions-time/index.ts:147`, `timeline()`이 증가시킴) 같은 `intentKey` 두 번 요청 시 1임을 볼 수 있다. 다만 이는 기존 캐시의 성질이고, 귀속이 `buildTimeline` 안에서 계산될 때만 의미가 있다. 문서에서 "`IndexSlot.timelines`"라 쓴 필드는 `IndexSlot`이 아니라 같은 클래스의 `timelines` 맵이다(이름은 맞음). 귀속이 라우트에서 `meta.pluginStages`로 따로 조립된다면 `builds`로는 못 잡으므로, 귀속 조합 함수 호출 횟수를 함께 세는 방법을 적는다. 또 귀속 입력인 `pluginStageNodes`는 `src/server/record-reader/harness-plugins.ts`에서 오는데, 그 값이 U4의 `TimelineIntent`까지 어떻게 닿는지(스냅샷 경유)를 설계에서 확정해야 한다.
- **m3. NFR11.171의 경계 시험이 이미 있다.** `tests/u6-governance/server/lint-boundaries.test.ts:57~71`의 "keeps every U6 file ... out of U4 ..." 시험이 `src/server/u4-decisions-time/sample.ts`에서 `u6-governance`를 가져오면 NFR11.8 메시지가 나옴을 이미 확인한다. 웹 쪽은 `eslint.config.js` NFR11.11(U11) 규칙이 있다. 그러므로 "1건 추가"는 중복일 수 있다. 추가할 가치가 있는 것은 새로 둘 폴더 `src/web/app-shell/visual/`의 U4 웹 가져오기 허용과 새 파일 위치에서 기존 규칙이 걸리는지 확인하는 것이다. 어느 파일에 둘지 경로를 적고, 기존 시험으로 충분하면 "추가 없음"으로 줄인다.
- **m4. NFR3.173의 색 시험은 있으나 요구가 덜 구체적이다.** 대비 시험은 `tests/u10-visual-kit/server/semantic-colors.test.ts`(`contrastRatio`, 그래픽 3:1·글자 4.5:1)에 실제로 있다. 그런데 이 시험은 `SemanticMeaning` 표의 모든 의미가 ko·en 이름과 글리프를 갖는지도 확인하므로, 플러그인 색 토큰을 `colors.ts`에 `SemanticMeaning` 한 줄로 더해야 3:1 검사에 자동으로 들어간다. 문서는 "새 토큰" 위치만 말한다. 또 "지난 페이즈·모델 색과 겹치지 않는다"를 확인하는 방법이 적혀 있지 않다. 두 가지를 확인 방법에 적는다.
- **m5. 설계로 넘길 열린 항목이 문서마다 흩어져 있다.** 새 순수 파일 여부는 tech-stack-decisions.md 가정에, 같은 슬러그 중복 노드의 순서는 reliability-requirements.md 가정에 있고, 소유자 결정(M1)은 NFR9.172에 있다. 한곳에 "NFR 설계로 넘기는 열린 항목" 목록(새 순수 파일, 중복 슬러그 첫 노드 규칙, `meta.pluginStages` 크기 상한, 귀속 입력이 U4에 닿는 경로)으로 모으면 설계 단계가 빠뜨리지 않는다. 중복 슬러그 규칙(NFR6.171 "던지지 않음")과의 정합은 확인했다.
- **m6. NFR10.171 수치 확인.** `ENTRY_GZIP_LIMIT = 678_890 + 30_720 = 709,610`(`scripts/check-bundle.mjs:36`)이 맞고, 직전 U16 코드 요약의 실측 701,877B와 여유 7,733B가 정확하다. +1,500B는 목표일 뿐 한도가 아니라고 문서가 구분해 문제없다. 다만 수치가 직전 단위 값이라 U17 시작 시점에 `check-bundle`로 다시 재야 한다고 확인 방법에 한 줄 적는다.

### 확인된 사항

- 한도 불변: NFR1.171은 `LIMIT_MS = CI ? 40 : 20`, 500 실행을 그대로 두고 올리거나 낮추지 않았다. team.md의 시간 제한 규칙과 일치한다.
- 단언 수: `expect(` 개수가 `gantt.test.tsx` 34, `gantt-rows.test.ts` 22, `gantt-perf.test.ts` 4, `detail-tabs.spec.ts` 39, `decisions.spec.ts` 44, `demo.spec.ts` 37로 NFR7.172의 숫자와 모두 같다.
- `DECISIONS_REQUIRED_FIELDS`는 `src/shared/contracts/decisions.ts:284`에 있고 선택 필드 추가만으로 불변을 유지할 수 있다(NFR7.171).
- 상류 NFR1~NFR11이 traceability.json에 전부 다뤄졌다. NFR4 N/A는 U17이 새 샘플 데이터를 만들지 않는다는 근거로 타당하다. NFR10의 "새 화면 코드는 지연 묶음" 요구와 U17의 "새 지연 청크 없음"은 기존 화면 안 변경이라는 이유로 양립한다.
- 새 파일 읽기 없음(NFR5.171), 로그 무추가(NFR2.173), `intentKey` 검사 불변(NFR2.171)은 BR129와 모순이 없다.
- 200개 규모 fixture는 `tests/u4-decisions-time/fixtures/`의 `synth-timeline.ts`·`timeline-builder.ts`와 U3의 `makeRandom`으로 만들 수 있으므로 시험 자체는 실현 가능하다(지어낸 값만 사용, project.md Forbidden 준수).

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/nfr-requirements/tech-stack-decisions.md > NFR9.172 | gantt-rows.ts(207행)는 막대·단위 행·축 같은 기존 코드가 대부분이라 U17 시험만으로 95%를 덮기 어렵다. 그런데 본문은 소유자를 "더한다"를 기본으로 적고, 소유자가 늘면 U17 단독 실행도 이 파일 전체를 95%로 검사한다. 단위 수 29 유지라는 문장도 새 순수 파일 결정과 충돌한다 | 기본값을 "소유자를 더하지 않는다"로 뒤집고, 더하려면 U17 단독 실행 실측을 코드 요약에 적게 한다. 묶기·귀속 계산은 새 순수 파일로 분리해 그 파일만 U17 소유로 PATH_TARGETS에 더하는 안을 권장 기본안으로 적고 단위 수 문장을 고친다 | New |
| R-02 | Major | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/nfr-requirements/scalability-requirements.md > NFR1.175 | 노드 200개 상한은 코드에 없다. 200은 플러그인 폴더·합성 도장 수 상한이고 단계 그래프는 2 MiB 바이트 상한뿐이라 노드 수는 훨씬 클 수 있다. 그런데 meta.pluginStages는 하네스 노드 전부를 싣게 되어 있어 간트 응답 크기와 해시 구성 비용이 한도 없이 열려 있다 | 200의 근거 문장을 사실에 맞게 고치고, meta.pluginStages의 항목 수 또는 바이트 상한을 정하거나 체크리스트 슬러그와 일치하는 노드만 싣도록 NFR로 못 박는다. 줄이지 않는다면 2 MiB 그래프 최악 규모에서 응답 크기와 buildGanttRows 중앙값을 재는 확인 방법을 더한다 | New |
| R-03 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/nfr-requirements/performance-requirements.md > NFR1.173 | "NFR1.171 한도 안"은 웹 buildGanttRows 시간 한도라 서버 슬러그 해시 구성 비용을 재지 못한다. NFR1.175의 노드 200 케이스도 buildGanttRows 입력(귀속 목록)과 어떻게 이어지는지 불분명하다 | 서버 귀속은 해시 구성 1회·선형 탐색 없음을 호출 횟수로 확인하게 고치고, 간트 규모 케이스는 귀속 있는 계획된 행 수를 명시한다. 기존 한도·배수는 그대로 둔다 | New |
| R-04 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/nfr-requirements/performance-requirements.md > NFR1.172 | IndexSlot.builds 계수는 있으나 귀속이 buildTimeline 안에서 계산될 때만 의미가 있고, 귀속 입력(record-reader의 pluginStageNodes)이 U4 TimelineIntent까지 오는 경로가 적혀 있지 않다 | 귀속 조합 함수 호출 횟수를 함께 세는 방법을 적고, 입력이 스냅샷을 거쳐 닿는 경로를 NFR 설계 열린 항목으로 올린다 | New |
| R-05 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/nfr-requirements/security-requirements.md > NFR11.171 | U4에서 U6 가져오기 금지 시험은 tests/u6-governance/server/lint-boundaries.test.ts:57에 이미 있어 "1건 추가"는 중복일 수 있다 | 기존 시험으로 충분하면 "추가 없음"으로 줄이고, 새 폴더 app-shell/visual 사용 경계만 필요하면 시험 파일 경로를 명시한다 | New |
| R-06 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/nfr-requirements/observability-requirements.md > NFR3.173 | 대비 시험(semantic-colors.test.ts)은 SemanticMeaning 표의 항목만 자동 검사하는데, 플러그인 색 토큰을 그 표에 더해야 한다는 말이 없다. 기존 색과 겹치지 않음을 확인하는 방법도 없다 | 토큰을 SemanticMeaning 한 줄로 더해 기존 3:1·글리프·ko·en 이름 검사에 들어가게 하고, 페이즈·모델 색과 구별되는지 확인하는 시험 방법을 적는다 | New |
| R-07 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/nfr-requirements/tech-stack-decisions.md > Assumptions & Open Questions | 설계로 넘길 열린 항목(새 순수 파일, 중복 슬러그 순서, 크기 상한, 입력 경로)이 여러 파일에 흩어져 있다 | 한곳에 NFR 설계로 넘기는 열린 항목 목록을 만들고 NFR10.171 진입 묶음 수치는 U17 시작 시점에 다시 재도록 한 줄 더한다 | New |
