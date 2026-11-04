# 기능 설계 — U3 계층과 사람 — 질문

> 입력: `inception/units-generation/unit-of-work.md`(U3 정의), `inception/units-generation/unit-of-work-story-map.md`(U3 행: US2.1~US2.9), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`(FR2, FR3, FR4), `inception/domain-design/components.md`, `inception/domain-design/decisions.md`(ADR-005, ADR-006), `inception/contract-design/contract-summary.md`(C2, C4, C10, C11, C13), U2 코드 생성 요약(`construction/u2-ingestion/code-generation/code-summary.md`).
>
> 이미 정해진 것은 묻지 않습니다: 사람 연결 순서(매핑표 → 최초 Git 작성자 → 미확인, ADR-006), 봇 판별 기본 규칙("[bot]", "bot@", "noreply"), 조직 자동 매핑(호스트/소유자, 미분류), 매핑표·조직 지정은 앱 전용 데이터 폴더의 `people-mapping`·`org-assignments` 구역에 저장(C10), 숫자 자리는 다른 단위가 채움(C13), 인텐트 목록 20개씩.

## Q1. [데이터] 데모 데이터의 사람을 어떻게 보여줄지

U2를 만들며 확인한 사실: 데모 워크스페이스(`demo/workspaces/*`)는 각자 Git 저장소가 아니라 이 저장소 안의 폴더입니다. 그래서 데모 감사 기록 파일의 "최초 Git 작성자"는 나오지 않고(이유: 저장소 아님), 그대로 두면 데모의 모든 결정자가 "미확인"으로 보입니다. 시연 이야기(누가 어느 단계에서 결정했나)를 보여주려면 데모용 사람 정보가 필요합니다.

A. 저장소에 **데모 전용 매핑표** `demo/people-mapping.json`을 둠 — 지어낸 사람(이름, `example.com` 이메일)과 데모 클론 ID를 연결. 데모 모드에서만 읽고, 사용자가 저장한 실제 매핑표와 섞지 않음. 데모 결정자는 "kim@ (매핑표)"처럼 보임. 일부 클론은 일부러 연결하지 않아 "미확인" 레인과 매핑표 화면도 시연할 수 있게 함 (제안)
B. 데모 워크스페이스마다 시험 안에서 Git 저장소를 만들어 지어낸 작성자로 커밋 — "kim@ (git)" 경로를 그대로 보여주지만, 앱을 켤 때마다 저장소를 만들어야 하고 저장소 안에 중첩 Git 저장소가 생김
C. 데모에서는 사람 연결을 하지 않음 — 결정자가 모두 "미확인"
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [업무 규칙] 관리자 조직 지정의 범위

AC2.3.3은 미분류 프로젝트를 조직에 지정하는 경우만 말합니다. 실제로는 Git 조직 이름이 회사 조직과 다른 경우(예: `github.com/acme-sandbox`인데 실제로는 Platform 조직)도 있습니다.

A. **모든 프로젝트**의 조직을 관리자가 바꿀 수 있음(미분류 + 자동 매핑된 것). 바꾼 프로젝트는 "관리자 지정"으로 보이고 [자동으로 되돌리기]로 원래대로 돌림. 지정할 조직은 기존 조직 목록에서 고르거나 새 이름을 만듦 (제안)
B. **미분류 프로젝트만** 지정할 수 있음(스토리 그대로). 자동 매핑된 프로젝트는 바꿀 수 없음
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [업무 규칙] 관리자가 만든 조직과 자동 조직의 관계

관리자가 미분류 프로젝트를 "Platform"으로 지정했는데, 자동 매핑된 `github.com/platform` 조직(이름 "platform")이 이미 있을 수 있습니다.

A. 관리자가 **목록에서 기존 조직을 고르면 그 조직에 합침**. 새 이름을 입력하면 호스트 없는 **관리자 조직**(`admin/<이름>`)을 새로 만듦. 이름이 비슷해도 자동으로 합치지 않음(AC2.3.4의 "다른 호스트의 같은 이름은 따로"와 같은 원칙) (제안)
B. 이름이 같으면(대소문자 무시) 자동으로 합침
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [업무 규칙] 같은 사람의 여러 이메일 묶기

AC2.9.2는 매핑표에서 두 이메일을 한 사람으로 묶는 경우를 말합니다.

A. **관리자가 매핑표에서 직접 묶을 때만** 한 사람이 됨. 자동으로는 묶지 않되, 같은 Git 이름(대소문자·공백 무시)을 가진 서로 다른 이메일은 매핑표 화면에 "같은 사람일 수 있음" 제안으로 보여줌(누르면 묶기) (제안)
B. 같은 Git 이름이면 자동으로 묶음 — 편하지만 동명이인을 잘못 합칠 수 있음
C. 자동 제안 없이 수동만
D. Not yet defined
X. Other (please specify)

[Answer]: A
