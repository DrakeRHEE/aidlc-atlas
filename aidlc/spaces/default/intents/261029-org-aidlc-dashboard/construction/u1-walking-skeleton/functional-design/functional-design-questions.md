# 기능 설계 — U1 걷는 뼈대 — 질문

> 입력: `inception/units-generation/unit-of-work.md`(U1 정의), `inception/units-generation/unit-of-work-story-map.md`(U1 행: US1.1, US1.4, US1.8, US2.2), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`(C1, C2 기본 경로, C13, C14 일부).
>
> U1은 **데모 기록 → 수집 → 조직 → 프로젝트 → 팀 → 인텐트 목록**을 명령 한 번으로 띄우는 가장 얇은 버전입니다. 이미 정해진 것(데이터 모드 전환·감사 기록·관리자 지정은 뒤 단위, `127.0.0.1` 전용, Host·Origin 검사)은 묻지 않습니다. 기술 스택은 다음 단계(NFR)에서 정합니다.

## Q1. [제품] 뼈대의 최소 데모 기록 규모

A. 조직 2개 + 미분류 1개, 프로젝트 3개(그중 1개는 원격 없음 → 미분류), 팀(스페이스) 4개(한 프로젝트에 2개), 인텐트 6개(진행 중·완료 섞음, 인텐트 없는 팀 1개). 모두 실제 AI-DLC 2.x 형식(인텐트 목록 + 상태 파일). 이 묶음은 U7에서 시연 규모로 늘림 (제안)
B. 조직 1개, 프로젝트 1개, 팀 1개, 인텐트 2개 — 가장 작게
C. Not yet defined
X. Other (please specify)

[Answer]: X — A로 하되, 지금 진행중인 이 인텐트도 데모에 넣을까함 ㅋㅋ 실제 프로젝트인거지

## Q2. [아키텍처] 데모 프로젝트를 서로 다른 프로젝트로 구별하는 방법

데모 기록 폴더들은 모두 이 저장소(`aidlc-atlas`) 안에 있어서, Git 원격 주소로 프로젝트를 정하면 데모 프로젝트 3개가 전부 "aidlc-atlas" 하나로 합쳐집니다.

A. 워크스페이스 루트에 작은 표식 파일(`atlas-workspace.json`, 예: `{ "remote": "https://github.com/demo-platform/orders" }`)이 있으면 그 주소를 Git 원격보다 우선함. 데모·실제 모드 모두 같은 규칙이라 "데모 폴더를 실제처럼 등록해도 같은 화면"(AC1.4.2)이 지켜지고, 원격이 없는 실제 워크스페이스에도 쓸 수 있음. 표식 파일 형식은 읽기 계약(C14)에 더함 (제안)
B. 데모 모드에서만 데모 목록 파일에 주소를 적음 — 실제 모드로 등록하면 하나로 합쳐짐(AC1.4.2를 못 지킴)
C. 데모 워크스페이스마다 별도 Git 저장소(중첩 저장소)를 만듦 — 저장소 관리가 복잡해짐
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [제품] 뼈대의 첫 화면

대시보드는 U3에서 만듭니다.

A. 왼쪽에 조직 → 프로젝트 → 팀 탐색 트리, 오른쪽에 고른 곳의 인텐트 목록 표. 인텐트를 누르면 인텐트 상세 머리(이름, 플랜, 상태, 현재 단계, 시작일, 단계 진행). 첫 화면은 전체 인텐트 목록 (제안)
B. 첫 화면은 조직 카드 목록, 눌러서 한 단계씩 들어감
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [아키텍처] 기본 포트(4780)가 이미 쓰이고 있을 때

A. 띄우지 않고 "포트 4780이 사용 중입니다. `ATLAS_PORT`로 다른 포트를 지정하세요"를 알리고 끝냄. 시연 때 주소가 바뀌지 않음 (제안)
B. 다음 빈 포트로 자동으로 띄우고 주소를 알림
C. Not yet defined
X. Other (please specify)

[Answer]: A

## 답변 해석 (Q1)

- 이 인텐트를 데모에 넣는 방법: 기록을 **복사하지 않고**, 이 저장소 자신(`aidlc-atlas` 루트의 `aidlc/`)을 데모 출처 목록에 하나 더 넣어 그대로 읽는다. 작업이 진행되면 데모 화면도 함께 바뀌는 "살아 있는 실제 프로젝트"가 된다.
- 이 기록은 이미 저장소에 커밋되는 AI-DLC 기록이라 새로 커밋하는 데이터가 없다. 그래서 금지 규칙("실제 사내 데이터를 저장소에 커밋하지 않는다")과 부딪히지 않는다고 본다.
- 이 프로젝트의 조직은 Git 원격(`github.com/DrakeRHEE/aidlc-atlas`)으로 자동 매핑된다(`DrakeRHEE`).
- 자동 시험은 이 살아 있는 기록에 기대지 않는다. 기록이 계속 바뀌므로 시험은 고정된 데모 기록만 쓴다.
- 이 기록의 Git 작성자(요청자 본인)는 U3에서 사람으로 연결될 때 화면에 보인다. 요청자가 실제 이름이 보여도 된다고 앞서(러프 목업 단계) 답했다.

## Consolidated Summary Confirmation

- 데모 기록: 고정 데모 3개 프로젝트(조직 2개 + 원격 없는 미분류 1개, 팀 4개, 인텐트 6개, 인텐트 없는 팀 1개, 실제 2.x 형식)에 더해, 이 저장소 자신의 기록(지금 이 인텐트)을 복사 없이 그대로 읽는 출처 하나. 조직은 `DrakeRHEE`로 자동 매핑. 자동 시험은 고정 데모 기록만 씀 (Q1)
- 프로젝트 구별: 워크스페이스 루트의 `atlas-workspace.json`의 `remote`가 있으면 Git 원격보다 우선. 데모·실제 모드 같은 규칙. 읽기 계약(C14)에 이 파일을 더함 (Q2)
- 첫 화면: 왼쪽 조직 → 프로젝트 → 팀 탐색 트리, 오른쪽 인텐트 목록. 인텐트를 누르면 상세 머리. 첫 화면은 전체 인텐트 목록 (Q3)
- 포트: 4780이 쓰이면 띄우지 않고 `ATLAS_PORT`로 바꾸라고 알리고 끝냄 (Q4)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
