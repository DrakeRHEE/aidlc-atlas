# 사용자 스토리 — 계획과 질문

> 입력: `inception/requirements-analysis/requirements.md`(FR1~FR16, NFR1~NFR11), `inception/practices-discovery/team-practices.md`. 요구사항 리뷰에서 수락한 위험 R-01~R-06(인수 기준 빈칸, 프로젝트·사람 식별 규칙 등)은 이 단계의 Given/When/Then 인수 기준으로 채웁니다.

## 스토리 계획 (제안)

- **형식**: "As a [페르소나], I want [목표], so that [가치]" + Given/When/Then 인수 기준 3~6개, INVEST 기준.
- **ID**: 스토리 `US{그룹}.{순번}`, 인수 기준 `AC{그룹}.{순번}.{번호}`. 요구사항 ID(FR/NFR)와 연결.
- **우선순위**: 요구사항의 MoSCoW를 따름(Must FR1~FR13, Should FR14~FR15, Could FR16).

## Q1. [제품] 스토리를 나누는 기준

A. 시연 이야기 기준 — 기반(수집·설정·데모), 추적, 성과, 거버넌스, 시연·보고 그룹으로 묶음 (제안)
B. 기능(FR 그룹) 기준 — FR1~FR16을 그대로 그룹으로
C. 페르소나 기준 — 사람별로 묶음
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [제품] 페르소나 구성

의도 정의서에서 사용자 6유형(교육자, 경영진/조직장, 팀 리더, 확산 담당, 감사, 개발자)이 나왔습니다.

A. 6명 모두 페르소나로 두고, 교육자(요청자)를 주 페르소나로 (제안)
B. 4명으로 압축 — 교육자, 리더(경영진+팀 리더), 확산 담당, 감사(개발자는 리더에 포함)
C. 교육자 1명만 (시연 중심)
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [개발] 스토리 크기

A. 하루~사흘 분량의 작은 스토리 약 30개 (제안)
B. 일주일 분량의 큰 스토리 약 15개
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [아키텍처] 같은 프로젝트를 두 번 등록했을 때 (요구사항 리뷰 R-02)

같은 저장소를 두 폴더에 등록하거나, 로컬 폴더와 Git 호스팅으로 모두 등록하면 같은 인텐트가 두 번 집계될 수 있습니다.

A. 같은 원격 주소(원격이 없으면 같은 실제 경로)면 같은 프로젝트로 보고 하나로 합침. 관리 정보는 원격 주소(없으면 경로)를 키로 저장 (제안)
B. 두 번째 등록을 거부하고 "이미 등록된 프로젝트입니다"로 안내
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q5. [아키텍처] 감사 기록 파일의 작성자가 여럿이거나 불분명할 때 (요구사항 리뷰 R-03)

A. 매핑표 우선 → 없으면 그 파일을 처음 커밋한 작성자 → 봇 계정이거나 이력이 없으면(얕은 복제 포함) "미확인". 한 사람의 여러 이메일은 매핑표에서 한 사람으로 묶음. 그래프의 "상위 8명"은 의사결정 수 순 (제안)
B. A와 같되 처음이 아니라 가장 많이 커밋한 작성자
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- 나누는 기준: 시연 이야기 기준 — 기반(수집·설정·데모), 추적, 성과, 거버넌스, 시연·보고 그룹 (Q1)
- 페르소나: 6명 모두(교육자, 경영진/조직장, 팀 리더, 확산 담당, 감사, 개발자), 교육자(요청자)가 주 페르소나 (Q2)
- 크기: 하루~사흘 분량의 작은 스토리 약 30개 (Q3)
- 중복 등록: 같은 원격 주소(없으면 같은 실제 경로)면 같은 프로젝트로 합치고, 관리 정보도 이 키로 저장 (Q4)
- 작성자 규칙: 매핑표 우선 → 처음 커밋한 작성자 → 봇·이력 없음은 "미확인", 여러 이메일은 매핑표에서 한 사람으로 묶음, 그래프 상위 8명은 의사결정 수 순 (Q5)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
