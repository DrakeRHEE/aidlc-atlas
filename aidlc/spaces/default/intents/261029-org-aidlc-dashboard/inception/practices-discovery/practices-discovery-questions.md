# 작업 방식 정리 — 질문

> 입력: 리드 초안 `team-practices.md`, `discovered-rules.md`, `evidence.md`(이 폴더). 새 프로젝트라 조직 기본값(`aidlc/spaces/default/memory/org.md`)을 제안 답으로 씁니다.

## Q1. [개발] 코드를 `main`에 합치는 방식

혼자 개발하므로 리뷰어 없이도 기록이 깔끔하게 남는 방식을 고릅니다.

A. 작업 단위마다 짧은 브랜치 → 끝나면 커밋 하나로 합쳐(스쿼시) `main`에 병합 (제안)
B. 작업 단위마다 GitHub 풀 리퀘스트(PR)를 열어 그 화면에서 병합
C. 브랜치 없이 `main`에 직접 커밋
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [개발] GitHub(`origin`)에 올리는 시점

A. 작업 단위를 병합할 때마다 (제안)
B. 하루 끝에 한 번
C. 시연 직전에만
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [개발] 얇은 끝-끝 조각 먼저 만들기

얇은 끝-끝 조각을 먼저 만들까요? 걷는 뼈대(walking skeleton)란 처음부터 끝까지 한 번은 실제로 돌아가는 가장 얇은 버전을 먼저 만들어, 부품들이 이어지는지 증명한 뒤에 실제 기능을 채우는 방식입니다.

A. 예 — 데모 데이터 → 수집 → 조직·프로젝트·스페이스·인텐트 목록 화면 하나를 로컬에서 명령 한 번으로 띄우기 (제안)
B. 예, 단 첫 조각 내용은 다르게 (적어 주세요)
C. 아니오 — 기능 순서대로 바로 만들기
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [품질] 테스트를 쓰는 시점

A. 기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성 (제안, 테스트 후작성)
B. 테스트를 먼저 쓰고 구현 (TDD)
C. 섞어서 — 수집·해석 코드는 테스트 먼저, 화면은 구현 뒤
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q5. [품질] 테스트 기준의 엄격함

MVP 플랜은 기본으로 줄 커버리지 80% 이상과 병합 전 자동 검사를 요구합니다.

A. 줄 커버리지 80% 이상 + 병합 전 로컬 검사 + GitHub에 올리면 GitHub Actions에서 같은 검사 재실행 (제안)
B. A와 같되 80%는 수집·집계 코드에 적용하고 화면은 주요 흐름 테스트로 대신
C. 더 높은 기준 (적어 주세요)
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q6. [운영] 첫 버전을 "배포했다"고 보는 기준

첫 버전은 로컬 실행이라 서버 배포가 없습니다.

A. `main` 최신 상태를 문서화된 명령 한 번으로 로컬에서 띄울 수 있음 + 시연용 버전에 태그(예: `v0.1.0`) (제안)
B. A에 더해 다른 사람에게 나눠줄 형태(컨테이너 이미지 등)까지 준비
C. 태그 없이 `main`만 사용
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q7. [보안] 로컬 앱의 접속 범위

실제 사내 기록(사람 이름, 의사결정, 비용)을 다루므로 기본은 이 컴퓨터에서만 열리게 하는 것을 제안합니다.

A. 이 컴퓨터에서만 접속 (`127.0.0.1`) (제안)
B. 시연 때 같은 네트워크의 다른 기기에서도 접속 허용
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q8. [개발] 언어·도구 선호

A. 기술 스택은 다음 단계들에서 정하고, 그 언어의 표준 포매터·린터(예: TypeScript면 Prettier + ESLint)를 설정 파일로 두어 GitHub Actions에서 검사 (제안)
B. 지금 언어·도구를 지정 (적어 주세요)
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q9. [개발] 코드 안의 주석·이름 언어

A. 코드 주석·식별자는 영어, 기획·설계 문서는 한국어 (제안)
B. 주석도 한국어
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q10. [제품] 반드시 지킬 일 / 절대 하면 안 되는 일

있으면 강제 규칙(ALWAYS / NEVER)으로 기록합니다. 예: "실제 사내 데이터는 절대 저장소에 커밋하지 않는다".

A. 예시 규칙을 그대로 기록 — 실제 사내 데이터는 절대 저장소에 커밋하지 않는다
B. 다른 규칙이 있음 (적어 주세요)
C. None — 없음
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- 병합: 작업 단위마다 짧은 브랜치 → 스쿼시로 `main`에 병합, 병합할 때마다 GitHub에 올림 (Q1, Q2)
- 첫 조각: 데모 데이터 → 수집 → 조직·프로젝트·스페이스·인텐트 목록 화면을 명령 한 번으로 로컬에서 띄우는 얇은 끝-끝 조각부터 (Q3)
- 테스트: 구현 뒤 같은 작업 단위 안에서 작성, 줄 커버리지 80% 이상 + 병합 전 로컬 검사 + GitHub Actions 재검사 (Q4, Q5)
- 배포: 문서화된 명령 한 번으로 로컬 실행 + 시연용 태그(v0.1.0), 이 컴퓨터(127.0.0.1)에서만 접속 (Q6, Q7)
- 코드 스타일: 기술 스택은 다음 단계에서 정하고 그 언어의 표준 포매터·린터를 설정 파일로 두어 GitHub Actions에서 검사, 코드 주석·이름은 영어, 문서는 한국어 (Q8, Q9)
- 강제 규칙: 실제 사내 데이터는 절대 저장소에 커밋하지 않는다 (Q10)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
