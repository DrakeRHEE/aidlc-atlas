# 비기능 요구 — U1 걷는 뼈대 — 질문

> 입력: `construction/u1-walking-skeleton/functional-design/`(functional-spec.md, rules.md), `inception/requirements-analysis/requirements.md`(NFR1~NFR11), `inception/contract-design/contract-summary.md`(C1, C12 열린 질문), 팀 작업 방식(team.md: 표준 포매터·린터, 테스트 후작성, 줄 커버리지 80%, 로컬 + GitHub Actions 검사, `127.0.0.1`).
>
> 이 단계에서 **기술 스택**을 정합니다. 정해진 조건은 셋입니다. 화면은 Cloudscape(React 전용 디자인 시스템)를 씁니다. 시간 계산 모듈을 서버와 화면이 함께 쓰려면 둘이 같은 언어여야 합니다(C12). 실행은 명령 한 번입니다. 성능·보안·로그 목표는 요구사항(NFR1, NFR2, NFR6)에서 이미 정해졌으므로, U1에 맞춰 숫자로 옮기고 따로 묻지 않습니다.

## Q1. [기술] 기술 스택

A. **TypeScript 한 언어로 서버와 화면** — 서버: Node.js 22 LTS + Fastify, 화면: React + Vite + Cloudscape, 시험: Vitest(커버리지 포함), 린트·포맷: ESLint + Prettier, 패키지: npm. 실행은 `npm start` 하나(화면을 빌드해 서버가 함께 띄움). C12의 공유 모듈 조건을 그대로 만족 (제안)
B. Python 서버(FastAPI) + React 화면 — 서버와 화면 언어가 달라 C12의 대안 계약(기간 요약 시간도 화면에서 계산)으로 바꿔야 함. 실행 준비가 두 갈래(Python, Node)
C. TypeScript이지만 Node.js 대신 Bun 런타임 — 빠르고 도구가 한데 묶였지만 Cloudscape·Vite와 함께 쓴 사례가 Node보다 적음
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [품질] 끝-끝 시험(브라우저로 실제 화면 확인)

걷는 뼈대의 검증은 "앱을 띄워 데모 데이터의 계층 목록이 보임"을 실제로 보여줘야 합니다.

A. Playwright로 브라우저 시험 몇 개 — 앱을 띄우고 탐색 트리 → 인텐트 목록 → 상세 머리를 실제로 눌러 확인. 처음 한 번 브라우저 내려받기(수백 MB)가 필요하고, GitHub Actions에서도 돎 (제안)
B. 브라우저 없이 API 수준까지만 — 앱을 띄워 JSON API가 계층을 돌려주는지만 확인. 화면은 단위 시험(컴포넌트 렌더링)으로만 확인
C. Not yet defined
X. Other (please specify)

[Answer]: A

## 답변 메모

- 이 컴퓨터의 Node.js는 v26.13.0, npm은 11.20.0이다. 그래서 "Node.js 22 LTS"를 **최소 버전**으로 둔다(`engines: >=22`). GitHub Actions는 지금의 LTS 줄(24)에서 돌린다. 22·24·26 모두에서 같은 명령이 돌아야 한다.

## Consolidated Summary Confirmation

- 기술 스택: TypeScript 한 언어. 서버 Node.js(최소 22, CI는 LTS 24, 이 컴퓨터 26) + Fastify, 화면 React + Vite + Cloudscape, 시험 Vitest(커버리지 포함), 린트·포맷 ESLint + Prettier, 패키지 npm. 실행은 `npm start` 하나. 시간 계산 모듈을 서버·화면이 함께 쓸 수 있어 C12 원래 계약 유지 (Q1)
- 끝-끝 시험: Playwright로 앱을 띄워 탐색 트리 → 인텐트 목록 → 상세 머리를 실제로 눌러 확인. 로컬과 GitHub Actions 모두 (Q2)
- 나머지 목표는 요구사항에서 옮김: 첫 화면 3초·화면 전환 1초(NFR1), `127.0.0.1`·Host·Origin 검사·비밀 값 미기록(NFR2), 한 출처 실패가 전체를 멈추지 않음(NFR6), 줄 커버리지 80%(NFR9), 명령 한 번 실행(NFR10)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
