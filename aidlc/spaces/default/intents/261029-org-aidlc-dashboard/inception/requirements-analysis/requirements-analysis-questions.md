# 요구사항 분석 — 질문

> 입력: `ideation/intent-capture/intent-statement.md`, `ideation/feasibility/feasibility-assessment.md`, `ideation/scope-definition/scope-document.md`, `ideation/rough-mockups/wireframes.md`, `inception/practices-discovery/team-practices.md`. 이미 정한 것은 다시 묻지 않고, 요구사항으로 쓰려면 아직 빈 곳만 묻습니다.

## Q1. [제품] 다룰 데이터 규모

성능 목표(화면이 몇 초 안에 떠야 하는지)를 정하려면 한 번에 다룰 규모를 알아야 합니다.

A. 시연 규모 — 조직 3~5개, 프로젝트 10개 안팎, 인텐트 100개 이하
B. 중간 규모 — 프로젝트 50개, 인텐트 1,000개 이하
C. 큰 규모 — 프로젝트 200개 이상, 인텐트 5,000개 이상
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [제품] 기록을 다시 읽는 시점

AI-DLC 기록은 작업할 때마다 바뀝니다. 앱이 최신 상태를 언제 반영할지 정합니다.

A. 앱을 켤 때 한 번 + 화면의 "다시 읽기" 버튼
B. A에 더해 몇 분마다 자동으로 다시 읽기
C. 폴더가 바뀌면 바로 반영 (파일 변경 감지)
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q3. [아키텍처] Git 저장소 기록을 가져오는 방법

첫 버전은 로컬 실행입니다. Git 호스팅에 있는 기록을 어떻게 읽을지 정합니다.

A. 사용자가 저장소를 이 컴퓨터에 내려받아(clone) 두면, 앱은 그 로컬 폴더만 읽음
B. 앱이 Git 호스팅에 접속해 저장소를 직접 내려받고 갱신 (접근 토큰 필요)
C. 둘 다 — 로컬 폴더 읽기 기본, Git 호스팅 접속은 선택
D. Not yet defined
X. Other (please specify)

[Answer]: C

## Q4. [아키텍처] 앱에서 입력한 관리 정보의 저장 위치

사람 매핑표, 조직 매핑 수정, 플러그인 카탈로그는 앱에서 입력하는 정보이고 실제 사내 정보가 섞일 수 있습니다(금지 규칙: 실제 사내 데이터는 저장소에 커밋하지 않음).

A. 이 컴퓨터의 앱 전용 데이터 폴더에 저장 (저장소 밖, 앱을 다시 켜도 유지)
B. 저장소 안 파일로 저장해 함께 관리 (데모 데이터일 때만)
C. 저장하지 않음 — 앱을 끄면 사라짐
D. Not yet defined
X. Other (please specify)

[Answer]: A — 지금은 앱 전용 데이터 폴더에.. 하지만 나중에는 권한에 따라 수정하고 이는 클라우드 위의 서버에 저장.

## Q5. [제품] 보고서 내보내기 형식

보고 화면과 내보내기(C11, Should)의 형식을 정합니다. (select all that apply)

A. PDF (경영진 보고용)
B. CSV (표 데이터를 엑셀 등에서 다시 가공)
C. Markdown (위키·컨플루언스에 붙여넣기)
D. 이미지(PNG) (발표 자료에 넣기)
E. Not yet defined
X. Other (please specify)

[Answer]: A, B, C, D

## Q6. [아키텍처] 여러 Git 조직에 걸친 프로젝트의 조직 매핑

프로젝트가 `repos.json`으로 여러 저장소를 묶고, 그 저장소들이 서로 다른 Git 조직(그룹)에 있을 때 어느 조직에 넣을지 정합니다(리뷰 지적 R-15).

A. 첫 번째(주) 저장소의 Git 조직으로 자동 매핑
B. 가장 많은 저장소가 속한 Git 조직으로 자동 매핑
C. "미분류"로 두고 관리자가 지정할 때까지 기다림
D. Not yet defined
X. Other (please specify)

[Answer]: C

## Q7. [아키텍처] 지원할 AI-DLC 기록 버전

AI-DLC 기록 형식은 버전마다 조금씩 다릅니다. 지금 이 프로젝트는 2.11.2입니다.

A. 지금 쓰는 2.x 형식만 지원하고, 모르는 형식은 "읽지 못한 기록"으로 표시
B. 이전 버전 형식까지 지원
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q8. [제품] 자동으로 다시 읽는 주기

Q2에서 자동 주기 읽기를 고르셨습니다. 시연 규모(Q1)에서는 짧은 주기도 부담이 적습니다.

A. 1분마다
B. 5분마다
C. 15분마다
D. 설정에서 바꿀 수 있게 (기본 5분)
X. Other (please specify)

[Answer]: D

## Consolidated Summary Confirmation

- 규모: 시연 규모 — 조직 3~5개, 프로젝트 10개 안팎, 인텐트 100개 이하 (Q1)
- 다시 읽기: 앱을 켤 때 + "다시 읽기" 버튼 + 자동 주기 읽기, 주기는 설정에서 바꿀 수 있고 기본 5분 (Q2, Q8)
- Git 수집: 로컬 폴더 읽기가 기본, Git 호스팅에 접속해 직접 내려받기는 선택(접근 토큰은 코드 밖에 보관) (Q3)
- 관리 정보(사람 매핑표, 조직 매핑 수정, 플러그인 카탈로그): 지금은 이 컴퓨터의 앱 전용 데이터 폴더(저장소 밖)에 저장. 권한에 따른 수정과 클라우드 서버 저장은 이후 인텐트 (Q4)
- 내보내기: PDF, CSV, Markdown, 이미지(PNG) 모두 (Q5)
- 여러 Git 조직에 걸친 프로젝트: "미분류"로 두고 관리자가 지정 (Q6)
- 지원 기록 버전: 현재 2.x만, 모르는 형식은 "읽지 못한 기록"으로 표시 (Q7)

Does this all look correct before I generate the requirements artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
