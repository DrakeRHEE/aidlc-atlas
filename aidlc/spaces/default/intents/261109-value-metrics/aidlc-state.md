# AI-DLC State Tracking

## Project Information
- **Project**: AIDLC Atlas가 "AI-DLC를 도입하면 조직에 무슨 도움이 되는지"를 실제로 말하게 만드는 인텐트야. 가치 파생 지표를 더하고 화면을 다듬는다. ## 먼저 읽을 참고 자료 (이미 조사·실측해 둔 입력이다) - aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-09-value-visibility.md 현재 화면이 가치를 못 보여주는 이유 4가지(실측 근거 포함), AWS 공식 소스 3종의 가치 주장 정리, 파생 지표 제안과 데이터 출처. AWS 공식 KPI 체계는 존재하지 않음을 확인했으니 다시 찾지 마라. - aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-09-ui-beautify.md 1600×1000 실제 모드 실측의 화면 문제 7가지(보고 비교 카드 글자 겹침 버그 포함)와 뷰티파이 아이디어, 하지 말 것 목록. 두 자료의 "확정 사실"은 재조사하지 말고 그대로 받아라. "열린 질문"만 Functional Design에서 확인해라. ## 이번 인텐트가 푸는 문제 이 앱의 존재 목적은 AI-DLC 도입의 조직 차원 가치를 보여주는 것인데, 지금 화면은 활동 지표(경과 시간·비용·결정 수)를 기준 없이 나열해서 "그래서 좋다는 건가?"에 답하지 못한다. 데이터는 이미 서버가 다 계산하고 있다. 이번 인텐트는 (1) 기존 값을 재조합한 가치 파생 지표(지렛대·절감 추정·보증)를 더하고, (2) 그 주장이 돋보이도록 화면을 다듬는다. 기존 지표의 의미·계산 규칙·API 응답 모양은 바꾸지 않는다 — 파생 지표는 새 필드·새 API로만 더한다. ## 범위 (우선순위 순) ### Must 1. 지렛대 지표: 사람 차례 시간 대 전체 경과를 "사람 N시간으로 M시간 분량 진행"으로 뒤집어 보이고, 결과물 규모(완료 인텐트·단위 수, 상위/하위 FR, NFR Met — 전부 기존 서버 값)를 분자로 함께 보인다. 대시보드 히어로와 인텐트 상세 요약에 적용. 2. 기준선 설정과 절감 추정 카드: 설정에 조직 기준선(엔지니어 시간당 환산 단가 등)을 입력받아 절감 추정을 보인다. 입력 전에는 안내 문구, 항상 "추정" 표기와 계산 근거 펼침(기존 비용 카드의 추정 근거 패턴 재사용). 실제/샘플 분리는 기존 카탈로그 패턴. 3. 대시보드 리드 문장: "최근 8주: 1명 · 인텐트 6건 완료 · 사람 개입 4% · $2.9K · 결정 907건 전부 추적 가능" 형태의 자동 생성 한 문장(템플릿 조합, LLM 아님). ko/en. 4. 거버넌스 보증 카드: 결정 추적률 + 실명 승인자 비율 + 리뷰 지적 처리율(GATE_APPROVED dispositions, U4가 이미 읽음) + 요구사항 사슬 연결률(U9/U20)을 한 카드로 묶어 긍정 주장 형태로. 각 항목에서 해당 상세 화면 링크. 5. 델타 칩 규격: 전주/전기간 대비 변화를 한 가지 칩 규격(방향이 아니라 좋고 나쁨 기준 색, 긴 단서는 펼침)으로 만들어 보고 "직전 기간 대비" 6카드와 대시보드 히어로에 적용한다. 이것으로 보고 비용 카드 글자 겹침 버그(브리프 1.1)를 함께 고친다. 6. 추적 화면의 "추적 도입 전" 구분을 실제 모드에도: 추적 기록이 아예 없는 인텐트가 "0/8 · 끊김 160"으로 실패처럼 보이지 않게 상태 배지를 앞세우고 끊김 수의 시각 무게를 낮춘다. 판정 규칙은 Functional Design에서 확인(브리프 열린 질문 4). ### Should 7. 대시보드 2단 구성: 리드 문장 + 히어로(델타 칩) + 아래 2열 그리드(최근 의사결정 | 보증 카드 + 컴팩트 조직 목록). 본문 최대 폭을 정해 1600px 이상에서 비어 보이지 않게 한다. 8. 의사결정 그래프·피드 가독성: 겹치는 단계 라벨 정리(툴팁/페이즈 밴드), 피드의 같은 종류 연속 이벤트 접기(승인·변경 요청·지적 처리는 항상 개별 표시, U17 fold 패턴). 9. 색 체계 정리: 결정 종류·페이즈·플러그인 단계의 의미 고정 색을 화면 간 통일, 비용 화면의 인접 도넛 두 개가 같은 팔레트를 쓰지 않게. Cloudscape 토큰 안에서. ### Could 10. 빈 상태 규격 통일(긍정적 비어 있음은 ✓ 톤 문구), 숫자 표기 다듬기(히어로 금액 센트 생략, 시간의 일 단위 병기). 11. build-and-test 기록의 시험 수·커버리지 읽기 — 한국어 md 표 파싱이라 깨지기 쉬우니(브리프 3.5) 보수적으로만. 어려우면 deferred-backlog로. ## 제외 (이번에 하지 않음, 끝날 때 deferred-backlog에 남겨라) - Bedrock 연동 경영 브리핑 생성 — 외부 전송 설계 결정이 필요하고 이번 파생 지표가 먼저 있어야 말할 내용이 생긴다. 별도 인텐트로 요청할 예정. ## 제약 (그대로 유지) - 읽기 전용: 출처 폴더에 쓰지 않는다. 127.0.0.1 바인딩, Origin·Host 검사, 토큰 값 미저장, 로그에 개인정보·원문 금지. - 기존 숫자의 의미·계산 규칙·API 응답 모양 불변(파생 지표는 추가만). 기록 형식 해석은 src/server/record-reader/, 시간은 src/shared/time-rules/, 비용은 src/server/u5-cost/ ledger/, 거버넌스 판정은 src/server/u6-governance/rules/ 안에만. - U19 마스터-디테일·U17 간트 묶기·U18 카드 규격을 재구성하지 않는다 — 다듬기만. - 새 실행 의존·차트 라이브러리·폰트 도입 금지. 번들 한도 유지(진입 709,610B). - 접근성: axe 심각·중대 0건, 색만으로 구분 금지, 키보드 조작, ko·en 모두, 라이트·다크 모두. - 기록에서 온 글자는 React 글자 자식으로만. npm run verify 통과, 커버리지 기준 유지. - 샘플 모드도 같은 기능이 보여야 한다: 샘플 기준선 값과 샘플 리드 문장이 나오게 demo 설정을 함께 챙겨라(demo-guide.json의 기존 패턴). ## 범위 제안 Must 1~6, Should 7~9, Could 10~11. 일정이 부족하면 Could부터 뺀다.
- **Project Description Source**: project-description.json
- **Project Type**: Brownfield
- **Project Type Source**: workspace scan
- **Scope**: classic
- **Start Date**: 2026-11-09T01:42:22Z
- **Question Id**: 8b2067ce
- **State Version**: 8
- **Active Agent**: aidlc-quality-agent
- **Worktree Path**:
- **Bolt Refs**:
- **Practices Affirmed Timestamp**: 2026-11-09T05:42:49Z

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
- **Completed**: 17
- **In Progress**: none

## Runtime State
- **Revision Count**: 4
- **Construction Checkpoints**: enabled
- **Construction Iteration**: unit-major
- **Construction Execution**: serial

- **Construction Verification Command**: npm run verify

- **Unit Ownership**: solo

- **Skeleton Stance**: scope-dependent






























































































- **Active Unit**: u29-test-metrics

- **Unit Stage**: functional-design

- **Unit State**: in-progress

## Phase Progress
<!-- Status values: Pending, Active, Verified, Skipped -->

- **Initialization**: Verified
- **Ideation**: Skipped
- **Inception**: Verified
- **Construction**: Verified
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
- [x] functional-design — EXECUTE
- [x] nfr-requirements — EXECUTE
- [x] nfr-design — EXECUTE
- [S] infrastructure-design — EXECUTE
- [x] code-generation — EXECUTE
- [x] build-and-test — EXECUTE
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
- **Current Stage**: build-and-test
- **Next Stage**: none
- **Status**: Completed
- **Last Updated**: 2026-11-11T01:21:39Z

- **Construction Autonomy Mode**: autonomous

## Session Resume Point
- **Last Completed Stage**: build-and-test
- **Next Action**: Workflow complete
- **Pending Artifacts**: none
