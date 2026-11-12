# 도메인 설계 질문 — 상황 브리핑과 화면 스타일 규격

> 입력: `inception/requirements-analysis/requirements.md`(FR1~FR13, NFR11 경계 제약), `inception/user-stories/stories.md`(US1~US13), `inception/refined-mockups/mockups.md`·`interaction-spec.md`(검사 순서 1.5, 새 부품 10개), 코드 지식 베이스 `aidlc/spaces/default/codekb/aidlc-atlas/architecture.md`·`component-inventory.md`(커밋 `6efaec8`), 확정 팀 관행 `inception/practices-discovery/team-practices.md`(새 코드는 `u<n>-<이름>` 폴더, 바깥 모델 클라이언트는 전용 모듈 한 곳, ESLint 경계).
>
> brownfield다. 기존 앱은 모듈러 모놀리스이고, 서버 단위는 앞 번호 단위의 문(door)만 쓸 수 있다(record-reader → snapshot → reread → U3 → U4·U5·U6 → U7·U8 → U9 → U10). 화면 쪽 전달은 자리(slot) 등록이 선례다. 스타일 작업(US5·US6·US9·US12)은 기존 구성 요소의 변경이라 새 경계를 묻지 않는다. 아래는 새 구성 요소의 경계와 소유에서 요청자가 정해야 하는 넷이다.

## Questions

## Q1. [아키텍트] 특이점과 브리핑의 서버 코드를 어느 단위 폴더에 둘까요?

> 근거: 특이점은 U4(대기·경과·변경 요청·승인·지적), U5(비용), U9(추적 끊김)와 스냅샷(승인 대기 상태, deferred-backlog "결정 필요" 행, 오래됨)을 읽는다. 브리핑의 사실 묶음은 여기에 U6(거버넌스)·U10(가치 지표)을 더한다(FR2.1). 서버 단위는 앞 번호 단위의 문만 쓸 수 있다. 팀 관행은 새 코드를 `u<n>-<이름>` 폴더에 두고, 바깥 모델 클라이언트는 전용 모듈 한 곳에서만 가져오도록 ESLint로 막는다.

A. (추천) 새 단위 폴더 `src/server/u11-briefing/`(특이점·사실 묶음·검증·Bedrock 연결·브리핑 서비스)와 `src/web/u11-briefing/`(브리핑 카드·특이점 목록·모달·팀 상황 카드)를 만든다. — 추천 이유: U3~U10의 문을 모두 써야 하므로, 의존 방향 규칙상 가장 뒤 번호인 새 단위만 막힘 없이 들어갑니다. 바깥 모델 의존을 한 폴더에 가두면 ESLint 경계("Bedrock SDK는 `u11-briefing/` 안 한 파일에서만")가 단순해집니다.
B. 특이점은 `u8-reports-analytics`(병목 분석 옆)에, 브리핑만 새 `u11-briefing`에 둔다. — 특이점이 분석과 가까워 보이지만, U8은 U9(추적)보다 앞 번호라 추적 끊김을 읽으면 의존 방향 규칙을 깹니다.
C. 둘 다 `u10-value-insights` 안에 둔다. — 의존 방향은 맞지만, 가치 지표 단위에 바깥 모델 연결과 다른 관심사가 섞이고 U10이 커집니다.
X. Other (please specify)

[Answer]: A

## Q2. [아키텍트] 새 서버 구성 요소를 몇 개로 나눌까요?

> 근거: 순수 파일 셋(특이점 판정 FR1.6, 사실 묶음 FR2.5, 응답 검증 FR3.3)은 경로별 95% 목표가 걸린다. Bedrock이 꺼져 있어도 특이점은 보여야 한다(FR1.4). 생성 요청에는 검사 순서(샘플 → 꺼짐 → 캐시 → 동의 → 횟수 → 토큰 → 미리보기 → 보내기, interaction-spec 1.5), 동시 요청 합치기, 횟수 세기, 로그 규칙이 걸린다. 기존 앱은 판정 규칙을 순수 파일로 떼고 문 파일이 입력을 모아 부르는 모양이다(`u6 adoption/judge.ts`, `u9 trace-state.ts`).

A. (추천) 여섯으로 나눈다: AnomalyDetector(입력 모으기 + 순수 판정), FactPackBuilder(순수), BriefingVerifier(순수), BedrockGateway(바깥 모델 어댑터, 시험은 가짜로 바꿈), BriefingService(검사 순서·캐시·합치기·횟수·로그·샘플), BriefingSettingsStore(설정·동의 저장). — 추천 이유: 브리핑이 꺼져도 특이점이 돌도록 AnomalyDetector가 브리핑에 의존하지 않습니다. 순수 셋이 따로 있어 95% 목표의 소유가 분명합니다. 바깥 호출은 BedrockGateway 하나에만 있어 가짜로 바꾸기 쉽습니다(팀 관행 Q5 A).
B. 셋으로 나눈다: AnomalyDetector, BriefingService(사실 묶음·검증·설정 포함), BedrockGateway. — 구성 요소는 적지만 순수 규칙이 서비스 안에 숨어, 경계가 파일 수준 약속으로만 남습니다.
C. 둘로 나눈다: AnomalyDetector와 Briefing(모델 호출 포함). — 가장 단순하지만, 바깥 모델 클라이언트를 한 모듈에 가두는 경계가 구성 요소 안쪽 규칙이 됩니다.
X. Other (please specify)

[Answer]: A

## Q3. [아키텍트] 브리핑 설정·동의·횟수·캐시를 어디에 어떻게 저장할까요?

> 근거: 앱이 쓰는 곳은 앱 데이터 폴더(app-settings 섹션 파일, 원자적 쓰기)와 Git 복제본뿐이다. 기준선(U23)도 섹션 파일로 저장했다. 브리핑 결과는 앱 데이터 폴더에 캐시한다(FR3.5). 캐시는 범위·언어마다 늘어나는 여러 항목이다. 옛 버전(`v0.4.0`)이 새 파일을 무시해야 되돌리기가 안전하다(팀 관행 Deployment).

A. (추천) 설정과 동의는 섹션 `briefing`(실제 모드만, Q7 A — 샘플 모드는 설정 없음)에 둔다. 기간별 횟수는 섹션 `briefing-usage`에 둔다. 캐시는 앱 데이터 폴더 아래 `briefings/` 폴더에 항목마다 파일 하나로 둔다. 쓰기는 모두 app-settings의 원자적 쓰기를 거친다. — 추천 이유: 작은 값(설정·동의·횟수)은 기존 섹션 패턴 그대로입니다. 캐시는 항목이 늘어도 한 파일을 통째로 다시 쓰지 않고, 보관 기간이 지난 항목만 지우기 쉽습니다. 옛 버전은 모르는 섹션과 폴더를 그냥 무시합니다.
B. 캐시까지 모두 섹션 파일로 둔다(`briefing`, `briefing-usage`, `briefing-cache`). — 가장 단순하지만, 캐시 섹션이 커지고 항목 하나를 쓸 때마다 섹션 전체를 다시 씁니다.
X. Other (please specify)

[Answer]: A

## Q4. [아키텍트] 브리핑 캐시 키에 snapshotId를 넣을까요?

> 근거: 요청서는 캐시 키를 "snapshotId + 사실 묶음 해시"로 적었다. 그런데 5분 자동 다시 읽기는 내용이 같아도 새 snapshotId를 만든다(코드 지식 베이스 architecture "바뀐 것 없는 다시 읽기에도 새 snapshotId"). 요구사항의 통과 조건은 "같은 내용이면 자동 다시 읽기 뒤에도 다시 부르지 않음"이고, 키 규칙이 요청서와 달라지면 그 이유를 기록하기로 했다(FR3.5). 사실 묶음 해시는 같은 내용이면 같다(FR2.5).

A. (추천) snapshotId를 넣지 않는다. 키는 범위 + 언어 + 사실 묶음 해시 + 모델 + 지시문 판(버전)이다. 스냅샷은 바꾸지 않는다. 요청서와 다른 이유는 decisions.md와 FD에 기록한다. — 추천 이유: 사실 묶음 해시가 내용을 정확히 덮으므로 통과 조건을 그대로 만족합니다. 스냅샷과 다른 모든 캐시의 동작을 건드리지 않아 기존 응답 모양·시험이 바뀌지 않습니다(NFR5). 모델이나 지시문이 바뀌면 키가 갈려 낡은 결과가 섞이지 않습니다.
B. 스냅샷에 내용 지문을 더해, 내용이 같으면 다시 읽기 뒤에도 snapshotId를 유지한다. 키는 요청서대로 snapshotId + 해시다. — 모든 서버 캐시와 화면 재요청에도 이득이지만, 다시 읽기 관리자와 기존 캐시·시험 전체에 걸친 범위 확장입니다(코드 지식 베이스가 개선 기회로만 적은 일).
X. Other (please specify)

[Answer]: A

## Assumptions & Open Questions

- [assumption] 화면 쪽 전달은 선례대로 자리 등록이다. 브리핑 카드는 팀 상세(web-u3)와 인텐트 요약 탭(web-u4)의 새 자리에, 조직 요약 줄과 팀 상황 줄은 대시보드(web-u3)의 새 자리에 등록한다. 자리 주인은 새 단위를 가져오지 않는다. 설정의 브리핑 부분만 web-u2 설정 화면에 직접 둔다(U23 기준선 선례).
- [assumption] 가명표는 사실 묶음을 만드는 쪽(FactPackBuilder)이 만들고 서버 메모리에만 둔다. 실명으로 되돌리는 일은 브리핑 응답을 화면에 보내기 직전에 서버가 한다(AC2.3.4). 캐시에는 가명 상태로 저장한다(interaction-spec 1.5).
- [assumption] 용어집(FR11)은 `src/shared/` 아래 한 곳(ko·en)이다. 서버는 사실 묶음에 용어 id를 싣고, 화면은 같은 id로 풀이를 보인다(US11.2).
- [assumption] 공통 헬퍼 둘은 기존 구성 요소가 맡는다: `withStableSnapshot()`은 snapshot, `useResource`는 app-shell이다(FR8).
- [assumption] 읽기 견고성(FR7)은 기존 구성 요소의 변경이다: 마지막 정상 데이터 유지와 부분 커서는 reread-manager·snapshot, 크기 상한과 끝 N KB 검증은 record-reader, 로그는 server-entry다.
