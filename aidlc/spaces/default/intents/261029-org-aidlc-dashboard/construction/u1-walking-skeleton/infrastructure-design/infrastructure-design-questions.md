# 인프라 설계 — U1 걷는 뼈대 — 질문

> 입력: `construction/u1-walking-skeleton/nfr-design/`(논리 구성 요소, 보안·신뢰성·관측 설계), `construction/u1-walking-skeleton/nfr-requirements/tech-stack-decisions.md`(명령, Node 22·24 CI), 팀 작업 방식(team.md: 로컬 실행만, 클라우드 자원 없음, `main` 병합 뒤 GitHub에 푸시해 GitHub Actions에서 같은 검사, 시연은 태그 `v0.1.0`).
>
> 이번 인텐트는 로컬 실행이라 클라우드 자원(서버, 데이터베이스, 네트워크)이 없습니다. 인프라는 "이 컴퓨터에서 띄우는 방법"과 "GitHub Actions 검사"뿐입니다. 남은 선택은 하나입니다. 실제 GitHub Actions 파일은 뒤의 CI Pipeline 단계에서 만듭니다.

## Q1. [인프라] GitHub Actions에서 검사를 돌릴 운영체제

이 컴퓨터는 macOS입니다.

A. Linux(ubuntu-latest)만 — 가장 빠르고 무료 사용량을 적게 씀. macOS 차이(경로 대소문자, 파일 감시 등)는 병합 전 로컬 검사(이 컴퓨터)가 잡음 (제안)
B. Linux + macOS — 두 운영체제 모두 확인. macOS 실행은 느리고 무료 사용량을 10배로 셈
C. Not yet defined
X. Other (please specify)

[Answer]: X — 질문이 있어 나 깃헙 공짜버전인데 동작하니? 문제 없다면 A로 할래

## 답변 메모 (Q1)

- 저장소 `DrakeRHEE/aidlc-atlas`는 **비공개(private)**다(`gh repo view`로 확인). GitHub Free의 비공개 저장소도 GitHub Actions를 쓸 수 있고, 매달 무료 실행 시간이 주어진다(Linux 기준 2,000분, macOS는 1분을 10분으로 셈). 정확한 한도는 GitHub 설정 > Billing에서 확인한다.
- 어림: 푸시 한 번에 Node 22·24 두 가지 `verify`(Playwright 포함) 약 10~12분 + audit 약 1분. 이번 인텐트의 푸시를 30번 안팎으로 보면 약 400분이라 무료 한도 안이다.
- 한도에 가까워지면 Node 22 검사를 `main` 푸시 때만 돌리는 식으로 줄인다. 한도를 넘기면 그달 남은 기간 Actions가 멈추지만 병합 전 로컬 검사는 그대로 돈다.
- 문제가 없으므로 요청자 답대로 A(Linux만)로 정한다.

## Consolidated Summary Confirmation

- CI 운영체제: GitHub Actions는 Linux(ubuntu-latest)만. macOS 차이는 병합 전 로컬 검사(이 컴퓨터)가 잡음. 비공개 저장소의 GitHub Free 무료 실행 시간(Linux 2,000분/월) 안에서 충분 (Q1)
- 인프라 범위: 클라우드 자원 없음. 이 컴퓨터에서 `npm start`로 띄우고, GitHub Actions가 푸시마다 `npm run verify`(Node 22·24)와 `npm run audit`를 돌림. 시연은 태그 `v0.1.0`, 되돌리기는 직전 태그·커밋

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
