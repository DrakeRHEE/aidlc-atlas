# 비기능 설계 — U1 걷는 뼈대 — 질문

> 입력: `construction/u1-walking-skeleton/nfr-requirements/`(성능·보안·확장·신뢰성·관측 요구, 기술 스택), `construction/u1-walking-skeleton/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C1, C9, C13).
>
> 앞 단계에서 대부분의 설계가 정해졌습니다. 서버 하나와 메모리 안의 스냅샷 한 벌, 출처마다 10초 제한, Git 미실행, Host·Origin 검사, CSP가 그것입니다. 남은 선택은 로그 모양 하나입니다.

## Q1. [관측] 터미널 로그의 모양

Fastify는 기본으로 한 줄짜리 JSON 로그(pino)를 씁니다.

A. 사람이 터미널에서 볼 때(대화형 터미널)는 읽기 쉬운 한 줄 글로, GitHub Actions나 파일로 내보낼 때는 JSON 한 줄로 자동 전환 (제안)
B. 언제나 JSON 한 줄 — 기계가 읽기 쉽지만 시연 중 터미널에서 읽기 어려움
C. 언제나 읽기 쉬운 글
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- 로그 모양: 대화형 터미널에서는 읽기 쉬운 한 줄 글, GitHub Actions·파일로 내보낼 때는 JSON 한 줄로 자동 전환 (Q1)
- 나머지는 비기능 요구에서 정한 대로 설계에 옮김: 서버 하나 + 메모리 안의 스냅샷 한 벌(시작 때 한 번 읽음), 출처마다 10초 제한, Git 미실행(`.git/config` 글자 읽기), Host·Origin 검사, CSP와 보안 헤더, 20개씩 쪽 나눔

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
