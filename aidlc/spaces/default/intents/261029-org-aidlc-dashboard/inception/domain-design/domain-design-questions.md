# 구성 요소 설계 — 질문

> 입력: `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md`, `inception/practices-discovery/team-practices.md`, `inception/refined-mockups/mockups.md`(C18 그래프, C19 버전 표시). 배포 형태(한 프로그램인지 여러 개인지)와 기술 스택은 다음 단계에서 정하므로 묻지 않습니다.
>
> 참고로 확인한 사실: 플러그인 적용 상태는 저장소에 커밋되는 프로젝트 설정(`.claude/settings.json`의 enabledPlugins, `<하니스 폴더>/tools/data/harness.json`의 plugins 선택)과, 이 컴퓨터에만 있는 설치 기록(`~/.claude/plugins/installed_plugins.json`)으로 나뉩니다.

## 제안하는 구성 요소 (Q1의 A안)

| 구성 요소 | 하는 일 |
|-----------|---------|
| SourceRegistry | 데이터 출처(로컬 폴더, Git 호스팅 저장소) 등록, 원격 주소 정규화와 프로젝트 동일성 판정, Git 호스팅 내려받기 |
| RecordReader | AI-DLC 2.x 기록 해석(상태, 감사, 인텐트 목록, 리뷰, 규칙, 문서 카탈로그, 버전 표식, 플러그인 설정), 깨진 줄·잘린 줄 처리, 다시 읽기 일정 |
| OrgDirectory | 조직 → 프로젝트 → 스페이스(팀) → 인텐트 계층과 조직 매핑(자동 + 관리자 지정, 미분류) |
| PeopleResolver | 기기·클론 ID → 사람 연결(매핑표 → 최초 Git 작성자 → 미확인), 여러 이메일 묶기 |
| DecisionTimeline | 단계 진행, 의사결정 이벤트, 경과·대기 시간 계산, 참여자별 의사결정 그래프 데이터 |
| CostLedger | 단계 완료 기록의 토큰·비용 합산(인텐트·팀·프로젝트·조직), 하니스별 "정보 없음" |
| GovernanceCatalog | 사내 도구·플러그인 카탈로그 관리, 프로젝트별 플러그인 적용 상태, 참고 사내 문서 |
| DemoDataset | 실제 기록과 같은 형식의 데모 기록 묶음과 데이터 모드 전환 |
| DemoGuide | 시연 8장면 정의와 진행 |
| ReportExporter (Should) | 기간 요약과 PDF·CSV·Markdown·PNG 내보내기 |
| AppSettings | 앱 전용 데이터 폴더의 설정·관리 정보 저장(언어, 테마, 주기, 매핑표 등) |
| WebUI | 화면(S1~S10)과 상호작용 |

## Q1. [아키텍처] 구성 요소 나누기

A. 위 표처럼 12개로 나눔 — 규칙이 많은 곳(출처, 해석, 사람, 시간 계산)을 따로 떼어 각각 시험하기 쉽게 (제안)
B. 4개로 크게 묶음 — 수집(출처+해석), 모델(계층+사람), 분석(시간+비용+거버넌스), 화면
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [아키텍처] 경과·대기 시간과 그래프 데이터를 어디서 계산할지

A. DecisionTimeline이 계산하고 화면은 받은 데이터를 그리기만 함 — 계산 규칙을 데모 데이터로 시험하기 쉬움 (제안)
B. 화면이 원시 이벤트를 받아 직접 계산
C. Not yet defined
X. Other (please specify)

[Answer]: B

## Q3. [아키텍처] 플러그인 적용 상태를 판정하는 근거

A. 저장소에 커밋된 프로젝트 설정으로 "켜짐 / 선택됨·꺼짐 / 미적용"을 판정하고, 이 컴퓨터의 설치 기록은 로컬 프로젝트에만 "이 컴퓨터에 설치됨"으로 덧붙임 (제안)
B. 이 컴퓨터의 설치 기록까지 있어야만 판정 (Git 호스팅 출처는 "확인 불가")
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [제품] AI-DLC 버전 표시(C19)의 우선순위

화면 상세 설계에서 추가한 기능입니다. 현재 버전 읽기는 간단하지만, 인텐트별 버전 추정은 Git 이력을 따져야 해 손이 더 갑니다.

A. 프로젝트의 현재 버전 표시는 Must, 인텐트별 추정 버전은 Should (제안)
B. 둘 다 Must
C. 둘 다 Should
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q5. [아키텍처] 다시 읽기 방식

A. 매번 전체 기록을 다시 읽어 화면용 데이터를 새로 만듦 — 시연 규모(인텐트 100개 이하)라 단순하고 틀릴 일이 적음 (제안)
B. 바뀐 파일만 골라 다시 읽음 — 빠르지만 복잡
C. Not yet defined
X. Other (please specify)

[Answer]: B

## Consolidated Summary Confirmation

- 구성 요소: 12개로 나눔 — SourceRegistry, RecordReader, OrgDirectory, PeopleResolver, DecisionTimeline, CostLedger, GovernanceCatalog, DemoDataset, DemoGuide, ReportExporter(Should), AppSettings, WebUI (Q1)
- 시간 계산: 경과·대기 시간과 의사결정 그래프 데이터는 화면(WebUI)에서 계산. DecisionTimeline은 단계·이벤트 원시 데이터(시각, 종류, 사람, 단계)를 넘김. 계산 규칙 테스트는 화면 쪽에 둠 (Q2)
- 플러그인 상태: 저장소에 커밋된 프로젝트 설정으로 켜짐/선택됨·꺼짐/미적용을 판정하고, 이 컴퓨터의 설치 기록은 로컬 프로젝트에만 덧붙임 (Q3)
- 버전 표시(C19): 프로젝트의 현재 버전은 Must, 인텐트별 추정 버전은 Should (Q4)
- 다시 읽기: 바뀐 파일만 골라 다시 읽음 (Q5)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
