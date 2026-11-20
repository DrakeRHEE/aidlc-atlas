# AI-DLC State Tracking

## Project Information
- **Project**: AIDLC Atlas가 숫자를 보여주는 데서 한 걸음 나아가 "지금 어떤 상황이고 무엇을 봐야 하는가"를 말해 주고, 화면 전체가 하나의 디자인 규격으로 정돈되게 만드는 인텐트야. 세 가지를 한다: (1) 스페이스·인텐트별 특이점을 서버 규칙으로 찾고 Amazon Bedrock의 Claude가 그 사실만으로 브리핑을 만든다, (2) 스타일 가이드대로 화면 전체를 스타일링한다, (3) 브리핑이 믿을 수 있는 데이터 위에 서도록 읽기 견고성 문제를 고친다. ## 먼저 읽을 참고 자료 (이미 조사·실측해 둔 입력이다) - aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-12-style-guide.md 화면 스타일 가이드. 원칙 P1~P5, 토큰(간격 7단계·글자 7단계·색 역할 4가지), 부품 규격 SG-1~SG-43, 17개 화면 실측 관찰과 적용 규칙, 검증 방법. SG 규칙은 확정 요구다. - aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md Bedrock 브리핑의 확인된 사실(계정에서 쓸 수 있는 모델 프로필, 클라이언트 후보 두 가지, 기본 프로필이 관리자 권한이라는 점)과 설계 원칙 7가지. - aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-12-code-review.md 외부 코드 리뷰. 2장 CR-1~CR-7은 이번 범위, 3장은 범위 밖(손대지 말고 deferred-backlog로). - aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md "인텐트 261109-value-metrics에서 미룬 항목" 표. Bedrock 브리핑, U28 범위 밖 색 정리, 나머지 빈 상태 약 27곳은 이번에 처리한다. "결정 필요" 두 행은 대신 결정하지 않는다. 세 참고 자료의 "확인된 사실·관찰·규칙"은 재조사하지 말고 그대로 받아라. "열린 질문"만 Functional Design·NFR Design에서 확인해라. 같은 폴더의 2026-11-07-*, 2026-11-09-* 파일은 이전 인텐트들의 입력 자료다. 수치가 낡았고, 2026-11-09-intent-prompt.md의 "Bedrock 브리핑 제외"와 "새 실행 의존 금지"는 이 인텐트가 대체한다. 이번 인텐트의 근거로 쓰지 마라. ## 범위 (우선순위 순) ### Must 1. 특이점 감지(LLM 없음): 서버가 기존 값만으로 인텐트·스페이스별 특이점을 규칙으로 찾는다 (오래 머문 단계, 긴 사람 대기, 반복된 변경 요청, 비용이 튀는 인텐트, 추적 끊김, 실명 승인자 없는 승인, 처리 안 된 리뷰 지적, 결정 대기 항목). 특이점마다 id·종류·심각도·대상· 근거 값·상세 화면 링크. Bedrock을 꺼도 화면에 보인다. 2. 브리핑 사실 묶음: 스페이스 하나 또는 인텐트 하나의 사실을 구조화 JSON으로, 사실마다 id. 기록 원문(질문·답변·문서 본문)은 넣지 않는다. 3. Bedrock 브리핑 생성과 검증: 사실 묶음만 보내 구조화 출력으로 받는다(한 줄 요약, 상태 판정, 주요 안건 3~5개, 특이점 설명, 다음 결정). 문장마다 근거 fact id. 서버가 근거 id와 숫자를 대조해 맞지 않는 문장은 버리고 버린 수를 보인다. 사용자가 누를 때만 생성, snapshotId+사실 묶음 해시로 캐시, 생성 시각·모델·추정 비용 표시. ko/en. 4. 외부 전송 동의와 통제: 기본 꺼짐, 실제 모드는 처음 켤 때 동의 화면과 보낼 사실 묶음 미리보기, 사람 이름·이메일 기본 가명, 자격 증명은 AWS SDK 기본 체인(설정에는 프로필 이름·리전만), 토큰·생성 횟수 상한, 로그에는 토큰 수·비용·결과 코드만. 필요한 IAM 권한 (bedrock:InvokeModel 하나)과 전용 프로필 만드는 법을 README에 적는다. 5. 스타일 기반: 스타일 가이드 2장 토큰(간격·글자)을 한 파일로 만들고, 직접 쓴 색 값을 두 파일 밖에서 없애고(SG-7, AC9.1.1 허용 목록 0개), 남은 색 충돌을 정리한다(SG-9). 정적 시험으로 hex·font-size·간격 값을 막는다(가이드 6장 1). 6. 공통 부품 스타일링: 페이지 틀(SG-13~16 — 최대 폭 전 화면, 좁은 상단 표시줄, 샘플 안내 배너 교체), 히어로 카드·델타 칩(SG-17~21), 배지 두 무게(SG-22~23), 인텐트 상세 머리 가로 단계 띠(SG-24), 표(SG-25~28), 브리핑 카드(SG-40~43). 7. 읽기 견고성: 코드 리뷰 CR-1(실패한 출처의 마지막 정상 데이터 유지 + 오래됨 표시), CR-2(실패한 출처의 커서 유지), CR-3·CR-4(파일 크기 상한, 감사 파일 앞부분 검증 방식), CR-5(로그 정리). 8. 공통 헬퍼: CR-6(웹 공통 useResource, TWIN FILE 두 쌍과 U4·U6 use-load 이전), CR-7(서버 withStableSnapshot). 새 특이점·브리핑 코드는 처음부터 이 헬퍼를 쓴다. 동작·응답 모양은 바꾸지 않는다. ### Should 9. 화면별 적용: 스타일 가이드 4장 표의 화면별 규칙 — 대시보드 재배치, 인텐트 요약·타임라인· 의사결정 탭, 보고(내보내기 메뉴, 히트맵), 비용(도넛과 표 중복 정리, 비중 막대), 추적, 플러그인, 사람, 조직 탐색, 설정. 차트 규격 SG-29~34, 버튼 SG-35~37, 피드 SG-38. 10. 스페이스 상태 카드: 스페이스마다 진행 중·완료·막힘 수와 가장 심각한 특이점 1개. 11. 용어 풀이: "사람 차례", "사람 N시간 → M시간 분량 · ×K", "자동화율" 등 지표 이름 옆 한 줄 풀이(펼침). 브리핑도 같은 용어집을 쓴다. ### Could 12. 나머지 빈 상태 약 27곳에 빈 상태 규격(SG-39). 13. 브리핑을 보고 내보내기(Markdown·PDF)에 포함, 직전 브리핑과의 차이 표시. ## 제외 (이번에 하지 않음, 끝날 때 deferred-backlog에 남겨라) - 코드 리뷰 3장 전부: 기능 기준 폴더 재구성, eslint·vitest 설정 축소, 번들 예산 방식 변경과 라우트 지연 로딩, 큰 파일 분리, 시험 선택자 정리 등. 팀 관행을 바꾸는 일이라 별도 refactor 인텐트의 Practices Discovery부터 다룬다. - 브리핑에 기록 원문 넣기, 대화형 질의(채팅), 자동 주기 생성, 알림 발송. - deferred-backlog의 "결정 필요" 두 행(U26 R-11, U23 절감 0 이하 근거)을 대신 결정하는 것 — 특이점 목록에 "결정 대기"로 보이기만 한다. ## 제약 (그대로 유지) - 읽기 전용: 출처 폴더에 쓰지 않는다. 127.0.0.1 바인딩, Host·Origin 검사, 토큰 값 미저장. Bedrock 호출은 서버에서만, 브라우저 CSP connect-src 변경 없음. - 기존 숫자의 의미·계산 규칙·API 응답 모양 불변. 특이점·브리핑은 새 API로만 더한다. 기록 해석은 src/server/record-reader/, 시간은 src/shared/time-rules/, 비용은 src/server/u5-cost/ledger/, 거버넌스 판정은 src/server/u6-governance/rules/ 안에만. - 새 실행 의존은 서버 전용 Bedrock 클라이언트 하나만 허용한다(@anthropic-ai/bedrock-sdk의 Mantle 클라이언트 또는 @aws-sdk/client-bedrock-runtime — NFR Design에서 의존 크기와 npm audit을 실측해 하나로 정하고 근거를 남겨라). 진입 묶음에 들어가면 안 되며 check-bundle 금지 문자열 검사로 막는다. 새 폰트·아이콘 팩·차트·CSS 라이브러리는 금지. 진입 묶음 한도 709,610B 유지 — 스타일링 때문에 넘치면 지연 청크로 나눈다. - 모델 기본값은 Claude Opus 5.5(global.anthropic.claude-opus-5-5), 설정에서 바꿀 수 있게. effort는 명시해서 보내고 기본값은 샘플 사실 묶음으로 품질·비용을 실측해 정한다. - U19 마스터-디테일·U17 간트 묶기·U18 카드 규격의 구조는 다듬기만 한다. - 기록과 모델 응답에서 온 글자는 React 글자 자식으로만(마크다운·HTML 렌더 금지). - 시험은 Bedrock을 부르지 않는다(가짜 클라이언트, e2e도 가짜 응답). 실제 호출 확인은 요청자가 승인한 수동 검증 1회. 샘플 모드는 AWS 없이 고정 샘플 브리핑(demo-guide.json 패턴). - 접근성: axe 심각·중대 0건, 색만으로 구분 금지, 키보드 조작, ko·en, 라이트·다크. 엷은 배지·칩 대비 4.5:1 이상을 시험으로 확인. - npm run verify 통과, 커버리지 기준(PATH_TARGETS 포함) 유지. 새 순수 파일(특이점 규칙, 사실 묶음, 응답 검증, 토큰 정의)은 경로 목표 95% 이상. - Build and Test 기록에 스타일 가이드 6장의 화면 캡처 전/후 표를 남긴다(샘플 모드만). - 실제 사내 데이터는 시험·시연·캡처 데이터로도 저장소에 넣지 않는다. ## 범위 제안 Must 1~8, Should 9~11, Could 12~13. 일정이 부족하면 Could부터 빼고, 그다음 Should 10·11. Must 5(토큰·색 기반)를 화면 작업(Must 6, Should 9)보다 먼저 끝내고, Must 1(특이점)을 Must 3(Bedrock)보다 먼저 끝낸다.
- **Project Description Source**: project-description.json
- **Project Type**: Brownfield
- **Project Type Source**: workspace scan
- **Scope**: classic
- **Start Date**: 2026-11-12T08:46:55Z
- **Question Id**: 49528d46
- **State Version**: 8
- **Active Agent**: aidlc-architect-agent
- **Worktree Path**:
- **Bolt Refs**:
- **Practices Affirmed Timestamp**: 2026-11-12T10:10:41Z

## Scope Configuration
- **Stages to Execute**: 0.1 (workspace-scaffold), 0.2 (workspace-detection), 0.3 (state-init), 2.1 (reverse-engineering), 2.2 (practices-discovery), 2.3 (requirements-analysis), 2.4 (user-stories), 2.5 (refined-mockups), 2.6 (domain-design), 2.7 (units-generation), 2.8 (contract-design), 2.9 (delivery-planning), 3.1 (functional-design), 3.2 (nfr-requirements), 3.3 (nfr-design), 3.4 (infrastructure-design), 3.5 (code-generation), 3.6 (build-and-test)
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
- **Last Updated**: 2026-11-20T02:01:20Z

- **Construction Autonomy Mode**: autonomous

## Session Resume Point
- **Last Completed Stage**: delivery-planning
- **Next Action**: Execute Functional Design
- **Pending Artifacts**: none
