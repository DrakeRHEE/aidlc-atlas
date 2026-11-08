# AI-DLC State Tracking

## Project Information
- **Project**: AIDLC Atlas의 화면을 재구성하고, AI-DLC 플러그인 카탈로그·적용 현황을 더하는 인텐트야. ## 먼저 읽을 참고 자료 (이미 조사·실측해 둔 입력이다) - aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-07-ui-review.md 현재 UI를 브라우저로 직접 띄워 1600×1000·900×900에서 관찰한 평가다. 확인된 문제와 근거(파일·행 번호 포함), 유지할 것, 바꾸지 말 것이 정리돼 있다. - aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-07-plugin-records.md AI-DLC 플러그인이 저장소에 남기는 파일 모양을 공식 문서와 임시 설치 실측으로 확정한 자료다. 어느 파일의 어느 키를 읽어야 하는지, 커밋되는 것과 기기 전용인 것의 경계가 정리돼 있다. - 공식 문서: /Users/jhrhee/Documents/workspace/aidlc-workflows/docs/reference/18-plugin-mechanism.md (특히 §3 매니페스트, §5 선택, §5a 합성 도장·sync, §6 오버레이) 이 세 자료의 "확정 사실"은 다시 조사하지 말고 그대로 받아라. 두 참고 자료에 적힌 "열린 질문"만 Functional Design에서 확인해라. ## 이번 인텐트가 푸는 문제 지난 두 인텐트가 "앞 단위의 화면 구조를 바꾸지 않는다"는 규칙을 지켜서, 새 기능이 기존 화면을 대체하지 않고 계속 얹혔다. 그 결과 대시보드에 비용과 의사결정이 각각 두 번 나오고, 한 자리 숫자 카드가 화면 두 줄을 차지한다. 조직 탐색은 트리가 사이드바 맨 아래에 밀려 있고 선택해도 상세가 나오지 않는다. 그래서 이번 인텐트는 기존 화면을 걷어내고 재배치하는 것을 명시적으로 허가한다. U1~U14가 만든 화면 구조·카드 배치·레이아웃을 바꿔도 된다. 다만 숫자의 의미와 계산, API 응답 모양, 보안·접근성 제약은 그대로 둔다. 지우지 말고 옮길 것: 기존 카드의 숫자는 접힌 영역이나 해당 상세 화면으로 이동시킨다. ## 범위 (우선순위 순) ### Must 1. 조직 탐색을 마스터-디테일로 재구성: 계층 트리(조직 → 프로젝트 → 팀 → 인텐트)를 사이드바에서 꺼내 본문 좌측 전용 페인으로 올린다. 트리에서 고른 대상의 상세를 우측 패널에 보이고, 좁은 화면에서는 아래로 내린다. src/web/app-shell/ShellLayout.tsx에 Cloudscape SplitPanel이 이미 연결돼 있고 위치 설정(side/bottom)과 크기 조절이 동작하므로 그것을 쓴다. 선택 상태는 지금처럼 주소에 남긴다. 시연 가이드 패널과 같은 SplitPanel을 공유하므로 충돌 규칙을 정해라. 2. 대시보드 재배치: 핵심 지표 4개를 중심으로 두고 중복을 없앤다. 비용과 의사결정이 두 번 나오지 않게 하고, 조직·프로젝트·팀·인텐트 수는 밀도 있는 한 줄로 줄인다. 데이터가 적을 때도 비어 보이지 않게. 3. KPI 카드 한 규격을 만들어 전 화면에 적용: 라벨(작게) → 숫자(크게, tabular-nums, 단위는 숫자보다 작게) → 보조(회색). 거대 폰트가 단어 중간에서 줄바꿈되지 않도록 내용 길이에 맞춘다. 지금 "경과 56.0h (대 / 기 8.7h)"처럼 깨지는 카드가 대시보드와 인텐트 상세에 남아 있다. U10 visual-kit의 MetricCard를 전 화면에 적용하는 방식이어도 된다. 4. 플러그인 폴더를 출처로 읽어 카탈로그 자동 구성: 손으로 등록하는 폼 대신, 등록한 플러그인 폴더(예: /Users/jhrhee/Documents/workspace/aidlc-plugin)의 하위 폴더에서 .aidlc-plugin/plugin.json을 읽어 이름·버전·설명·작성자·의존·기여 종류를 보인다. 기여 종류는 aidlc.contributes의 키 8개로 고정이다(참고 자료 §5). dist/는 .gitignore 대상이므로 읽지 않는다. 이 폴더에는 aidlc/spaces/가 없어서 기존 로컬 출처로는 등록되지 않으니 "플러그인 폴더" 출처 종류를 새로 만들어야 한다. 손으로 등록하는 기존 사내 도구 카탈로그는 없애지 말고 함께 둔다. 5. 플러그인 적용 현황을 커밋된 기록으로 판정: 현재 판정이 보는 .claude/settings.json의 enabledPlugins는 위치가 틀렸다. 그 키는 보통 사용자 홈에 있고 저장소에는 없어서 실제 모드에서 항상 0개가 나온다. 대신 이 세 가지를 읽어라: .claude/tools/data/plugin-compose-<이름>.json → 합성됨 + 합성 버전 + sourceHash; .claude/tools/data/harness.json의 plugins 배열 → 켜짐/꺼짐(키가 없으면 전부 켜짐); .claude/tools/data/stage-graph.json → plugin 필드를 가진 노드, 꺼지면 enabled:false. 상태 이름은 공식 어휘를 따른다(참고 자료 §6). 기기 전용인 "설치됨" 계열 상태(installed-missing 등)는 앱이 판정하지 않으니 화면에 쓰지 마라. 적용 버전은 플러그인 저장소의 저작 버전과 프로젝트의 합성 버전을 비교해 "버전 다름"을 보인다. 단계 추가형과 오버레이형을 다르게 다뤄야 한다(참고 자료 §3). 6. 플러그인이 추가한 단계를 인텐트 상세 간트에 표시: stage-graph.json의 plugin 필드로 판정해 다른 색·아이콘과 "<플러그인> 플러그인이 추가한 단계" 배지를 붙인다. 실제로 돌았는지는 감사 기록의 **Stage**: <플러그인이름>-* 로 확인한다. 슬러그 접두어는 그래프 컴파일러가 강제하므로 신뢰할 수 있다. 다만 매칭에 쓸 플러그인 이름 목록은 stage-graph.json에서 읽어라(문자열을 추측하지 마라). ### Should 7. 추적 화면을 사슬 그래프로: 지금은 평평한 표라서 요구사항 → 스토리 → 단위 → 코드 → 시험의 사슬이 안 보인다. 요구사항을 누르면 코드 경로와 시험 판정까지 펼쳐지는 트리로 만든다. FR에도 NFR과 같은 게이지를 준다. 진행 중 인텐트가 "상위 FR 0/8 · 끊김 105"로 실패처럼 보이니 "아직 추적 전"을 별도 상태로 구분한다. 8. 간트 행 묶기: 지금 행마다 페이즈 배지와 단계 이름이 두 줄로 나와 같은 라벨이 9번 연속 찍힌다. 페이즈로 묶어 헤더를 한 번만 보인다. 9. 프로젝트 상세의 플러그인 칸: "플러그인 켜짐 n/m"을 "적용 2개 · prd-doc 0.1.0, design-handoff 0.1.0"으로 바꾸고, 버전이 다르면 그 자리에 표시한다. ### Could 10. 보고 화면에 플러그인 확산 추가(기존 "규칙 확산" 옆, 조직별 채택률) 11. 좁은 화면 정리: 900px에서 "시연 시작" 버튼이 글자 단위로 세로로 쪼개지고 표가 잘린다 12. 대시보드 첫 로드의 콘솔 오류 원인 수정 ## 샘플 데이터 (중요) prd-doc·design-handoff 플러그인은 지금 저작만 됐고 어디에도 합성되지 않았다. aidlc-atlas의 stage-graph.json 33개 노드에 plugin 필드가 0건이고 plugin-compose-*.json도 없다. 즉 실제 모드에서 보여줄 합성된 플러그인이 하나도 없다. 그래서 샘플 워크스페이스(demo/workspaces/)에 합성 도장·그래프 노드·플러그인 단계를 심은 고정 샘플 기록을 만들어야 한다. 파일 모양은 참고 자료 §2·§3의 실측값을 그대로 쓰고, 이름·버전·작성자는 지어낸 값으로 한다(기존 샘플 규칙: 지어낸 이름, example.com, github.com/demo-* 만). 샘플 플러그인 폴더도 저장소 안에 고정 샘플로 하나 만들어 "플러그인 폴더" 출처를 시연할 수 있게 한다. ## 제약 (그대로 유지) - 읽기 전용: 출처 폴더에 쓰지 않는다. 플러그인을 설치·합성·활성화하지 않고, 화면과 API에 그런 버튼·경로를 두지 않는다. aidlc 명령을 실행하지 않고 파일만 읽는다. - 127.0.0.1 바인딩, Origin·Host 검사, 토큰 값 미저장, 로그에 개인정보·원문 금지 - 기록 형식 해석은 src/server/record-reader/ 안에만. 시간 계산은 src/shared/time-rules/, 비용은 src/server/u5-cost/ledger/, 거버넌스 판정은 src/server/u6-governance/rules/ 안에만 - 접근성: axe 심각·중대 0건, 색만으로 구분 금지, 키보드 조작, ko·en 문구 모두 - 기록에서 온 글자는 React 글자 자식으로만(dangerouslySetInnerHTML 금지 유지) - 차트는 이미 설치된 Cloudscape 컴포넌트를 우선 쓰고 새 실행 의존은 최소화한다(app-layout, split-panel, side-navigation, bar-chart, pie-chart 모두 설치돼 있다) - npm run verify 통과, 커버리지 기준 유지 - 숫자의 의미와 계산 규칙, 기존 API 응답 모양은 바꾸지 않는다 ## 범위 제안 Must 1~6, Should 7~9, Could 10~12. 일정이 부족하면 Could부터 뺀다.
- **Project Description Source**: project-description.json
- **Project Type**: Brownfield
- **Project Type Source**: workspace scan
- **Scope**: classic
- **Start Date**: 2026-11-07T01:24:36Z
- **Question Id**: 8e520b2d
- **State Version**: 8
- **Active Agent**: aidlc-architect-agent
- **Worktree Path**:
- **Bolt Refs**:
- **Practices Affirmed Timestamp**: 2026-11-07T02:32:29Z

## Scope Configuration
- **Stages to Execute**: 0.1, 0.2, 0.3, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6
- **Stages to Skip**: 1.1 (intent-capture), 1.2 (market-research), 1.3 (feasibility), 1.4 (scope-definition), 1.5 (team-formation), 1.6 (rough-mockups), 1.7 (approval-handoff), 3.7 (ci-pipeline), 4.1 (deployment-pipeline), 4.2 (environment-provisioning), 4.3 (deployment-execution), 4.4 (observability-setup), 4.5 (incident-response), 4.6 (performance-validation), 4.7 (feedback-optimization)
- **Depth**: Standard
- **Test Strategy**: Standard
- **Review Override**: 
- **Guard Policy**: off (from scope classic)
- **Sensors**: on (from scope classic)
- **Learnings**: on (from scope classic)
- **Summary Confirmation**: off (from scope classic)
- **Plan Approval**: on (from scope classic)
- **Collaborators**: off (from scope classic)

## Workspace State
- **Project Root**: .
- **Languages**: TypeScript
- **Frameworks**: Vite, React
- **Build System**: npm (package.json)

## Execution Plan Summary
- **Total Stages**: 18
- **Completed**: 12
- **In Progress**: functional-design

## Runtime State
- **Revision Count**: 0
- **Construction Checkpoints**: enabled
- **Construction Iteration**: unit-major
- **Construction Execution**: serial

- **Construction Verification Command**: npm run verify

- **Unit Ownership**: solo

- **Skeleton Stance**: scope-dependent










































































































## Phase Progress
<!-- Status values: Pending, Active, Verified, Skipped -->

- **Initialization**: Verified
- **Ideation**: Skipped
- **Inception**: Verified
- **Construction**: Active
- **Operation**: Skipped

## Stage Progress
<!-- Checkbox states: [ ] not started, [-] in progress, [?] awaiting approval (gate open), [R] revising (user rejected gate), [x] completed, [S] skipped via --stage/--phase jump -->

### INITIALIZATION PHASE
- [x] workspace-scaffold — EXECUTE
- [x] workspace-detection — EXECUTE
- [x] state-init — EXECUTE

### IDEATION PHASE
- [ ] intent-capture — SKIP
- [ ] market-research — SKIP
- [ ] feasibility — SKIP
- [ ] scope-definition — SKIP
- [ ] team-formation — SKIP
- [ ] rough-mockups — SKIP
- [ ] approval-handoff — SKIP

### INCEPTION PHASE
- [x] reverse-engineering — EXECUTE
- [x] practices-discovery — EXECUTE
- [x] requirements-analysis — EXECUTE
- [x] user-stories — EXECUTE
- [x] refined-mockups — EXECUTE
- [x] domain-design — EXECUTE
- [x] units-generation — EXECUTE
- [x] contract-design — EXECUTE
- [x] delivery-planning — EXECUTE

### CONSTRUCTION PHASE
- [-] functional-design — EXECUTE
- [ ] nfr-requirements — EXECUTE
- [ ] nfr-design — EXECUTE
- [ ] infrastructure-design — EXECUTE
- [ ] code-generation — EXECUTE
- [ ] build-and-test — EXECUTE
- [ ] ci-pipeline — SKIP

### OPERATION PHASE
- [ ] deployment-pipeline — SKIP
- [ ] environment-provisioning — SKIP
- [ ] deployment-execution — SKIP
- [ ] observability-setup — SKIP
- [ ] incident-response — SKIP
- [ ] performance-validation — SKIP
- [ ] feedback-optimization — SKIP

## Current Status
- **Lifecycle Phase**: CONSTRUCTION
- **Current Stage**: functional-design
- **Next Stage**: nfr-requirements
- **Status**: Running
- **Last Updated**: 2026-11-08T07:46:45Z

- **Construction Autonomy Mode**: autonomous

## Session Resume Point
- **Last Completed Stage**: delivery-planning
- **Next Action**: Execute Functional Design
- **Pending Artifacts**: none
