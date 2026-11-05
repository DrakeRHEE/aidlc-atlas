# 근거 (Practices Discovery)

> 작성: `aidlc-pipeline-deploy-agent`(리드, 혼자 작업 — 이번 범위는 Collaborators off라 지원 에이전트 검토와 기여 파일이 없다). 다시 실행(re-run)이며 기존 프로젝트(brownfield)다. 기준 커밋 `b4cb37940b37b5c6bff4e3844ded7fcf42c8e57e`. 초안 2026-11-04T16:40:42Z, 통합 2026-11-05T01:22:20Z.

## 1. 살펴본 것

| 출처 | 본 내용 |
|---|---|
| `aidlc/spaces/default/memory/team.md` | 다섯 구역(Way of Working, Walking Skeleton, Testing Posture, Deployment, Code Style)을 지금 확정된 기준으로 삼음. Code Style 끝의 2026-11-04 학습 줄(`cid` 주석 포함)은 그대로 옮김 |
| `aidlc/spaces/default/memory/project.md` | Forbidden 1건(실제 사내 데이터 커밋 금지), Mandated `None.` |
| `aidlc/spaces/default/memory/org.md` | 기본값 비교용(트렁크·스쿼시, 병합 시 스테이징 배포, 범위별 시험 기준) |
| `.claude/scopes/aidlc-classic.md` | `skeleton: off`, `review_cap: advisory`. 이번 인텐트 상태 파일: 운영 단계 4.1~4.7과 CI Pipeline(3.7) 건너뜀, Test Strategy `Standard` |
| `git log --oneline`, `git tag`, `git branch -a`, `git worktree list` | `main`에 커밋 7개(모두 Junghwan Rhee, 2026-11-04~05), 태그 `v0.1.0`(커밋 `c7ae2cc`), 브랜치는 `main`과 `origin/main`뿐, 워크트리는 메인 하나. 병합 커밋 없음 |
| 이전 인텐트 `261029-org-aidlc-dashboard` 기록 | 감사 기록에 `WORKTREE_*` 사건 0건. 상태 파일 `Construction Verification Command: npm run verify`, `Construction Autonomy Mode: autonomous` |
| `.github/workflows/ci.yml` | `main` 푸시·수동 실행. `verify` 작업(Node 22·24 행렬, Playwright chromium 캐시, `npm run verify`, 실패 시 보고서 7일 보관), `dependencies` 작업(`npm run audit` = `npm audit --audit-level=high`). 머리 주석: 병합은 로컬 `verify` 통과 뒤, 이 작업은 사후 확인(fix-forward) |
| `package.json` | 버전 `0.1.0`, Node `>=22`. `start` = build + serve, `verify` = lint → typecheck → demo:audit:check → test(커버리지) → test:e2e → check:bundle |
| `vitest.config.ts` | 프로젝트 4개(server, git, memory, web), v8 커버리지, 전체 줄 80%, 경로별 95% 다섯 곳. 주석에 "team.md Testing Posture 기준, 낮추지 않음" |
| `playwright.config.ts` | 실제 빌드 + `npm run serve`를 `127.0.0.1`에서, 임시 데이터 폴더, `ATLAS_DEMO_SELF=off`, chromium, ko-KR, CI에서 `forbidOnly` |
| `eslint.config.js`, `.prettierrc` | ESLint flat config에 모듈 경계·읽기 전용·보안 규칙 다수. Prettier `singleQuote`, `trailingComma: all`, `printWidth: 100` |
| 코드 지식 베이스 `aidlc/spaces/default/codekb/aidlc-atlas/` | `code-structure.md`(폴더 배치, 단위 U1~U8), `technology-stack.md`(TypeScript, Fastify, React 19, Cloudscape — 차트 부품 미사용, Vite, Vitest, Playwright), `dependencies.md`(CI의 `npm audit`, 차트는 새 패키지 없이 가능, 차트 묶음 크기는 `check:bundle`이 안 봄), `code-quality-assessment.md`(시험 파일 142개·e2e 8개, 병합 전 로컬 verify, 색 하드코딩·날짜 형식 중복 등 이번 인텐트 관련 신호, axe는 지금 serious·critical만 실패로 셈), `architecture.md`(프로세스 하나, `127.0.0.1` 상수 바인딩, CSP, 기록 해석은 record-reader만), `business-overview.md`(샘플/실제 데이터 모드, 이 저장소 자신의 기록을 샘플 모드에서 읽음) |
| `.claude/tools/aidlc-state.ts` `handlePracticesPromote` | 승격 도구가 Forbidden·Mandated 규칙을 더할 때, 끝의 `(affirmed <날짜>)`를 뗀 글자가 project.md에 이미 있으면 건너뛴다. 초안의 Forbidden 줄은 project.md의 기존 줄과 글자 단위로 같음을 확인했다 |
| `practices-discovery-questions.md` | 확인 질문 5개와 답(Q1 A, Q2 A, Q3 B, Q4 A, Q5 A) |

## 2. 확인 질문의 결정

| 질문 | 답 | 반영 |
|---|---|---|
| Q1 작업 단위마다 브랜치(워크트리)를 계속 쓸까 | A — `main`에 바로 커밋, 작업 단위가 끝날 때마다 작업 단위 이름의 커밋 하나 | Way of Working: 워크트리·스쿼시 병합 문구를 "`main` 직접 커밋, 작업 단위당 커밋 하나, 브랜치는 요청 때만"으로 바꿈. 푸시 규칙, `develop`·`release/*` 없음, 태그로 버전 구분은 유지 |
| Q2 이번에도 얇은 끝-끝 조각을 먼저 만들까 | A — 아니오, 작업 단위마다 `npm run verify`로 확인 | Walking Skeleton: 뼈대는 새로 만드는 작업(`skeleton: on`)에만, 이미 돌아가는 앱을 고칠 때(`skeleton: off`, 예 `classic`)는 만들지 않고 작업 단위마다 `npm run verify`. 자동/검토 선택은 Construction 시작 때 |
| Q3 axe 실패 등급 | B — 모든 등급 0건(minor·moderate·serious·critical), 밝은·어두운 테마 모두 | Testing Posture에 줄 추가. 기존 e2e 8개는 지금 serious·critical만 거르므로(`code-quality-assessment.md`) Construction에서 시험 설정을 넓히고 기존 화면의 가벼운 위반도 고쳐야 할 수 있다 |
| Q4 시연 태그 | A — `v0.2.0` (기본값 제시, 다른 이름 없음) | Deployment: "다음 시연 태그는 `v0.2.0`", 태그는 GitHub Actions가 통과한 커밋에만(조정자 지시로 함께 반영) |
| Q5 화면 변경으로 기존 시험 기대값이 바뀔 때 | A — 이유를 코드 요약에 남기고 기대값만 고침, 단언 수는 줄이지 않음 | Testing Posture에 줄 추가(초안의 비슷한 줄을 이 답으로 바꿈) |

## 3. team.md에서 그 밖에 고친 곳

| 구역 | 고친 곳 | 이유 |
|---|---|---|
| Testing Posture | Methodology evidence에서 "약 한 달 일정"(첫 인텐트 전용)을 빼고 "U1~U8을 이 방식으로 끝냄"을 더함. "도구는 기술 스택 단계에서 정한다" → 실제 도구(Vitest, Playwright, axe). 두 겹 검사를 실제 명령(`npm run verify`, Node 22·24, `npm audit`)으로 구체화. 경로별 95%도 낮추지 않음 | 스택이 정해졌고 설정 파일에 기준이 있음 |
| Deployment | "이 범위(`mvp`)는 운영 단계 전체를 건너뛴다" → 범위 이름 없이 "운영 단계 작업은 두지 않는다". "이번 인텐트" → "지금/우리". 실행 명령 `npm start` 명시 | 인텐트 전용 문구 제거 |
| Code Style | "기술 스택은 다음 단계에서 정한다" → 실제 설정(TypeScript, Prettier, ESLint flat config). "린트·형식 검사는 GitHub Actions에서 돌고 실패하면 병합을 막는다" → "커밋 전 로컬 `npm run verify`에 들어 있고 실패하면 `main`에 반영하지 않는다, Actions는 푸시 뒤 다시 돈다". 구조 규칙을 린트로 강제한다는 줄 추가. 2026-11-04 학습 줄은 표시와 `cid` 주석까지 한 글자도 바꾸지 않음 | 기존 문구가 학습 줄·`ci.yml`과 어긋났음(GitHub Free 비공개 저장소는 병합을 막을 수 없음) |
| 전체 | 이전 인텐트 질문 번호 표시(Q1·Q2·Q5~Q9)를 지움. 이번 질문에서 정한 줄에는 이번 번호(Q1~Q5)를 달고, Forbidden 규칙의 `(Q10)`은 규칙 글자를 바꾸지 않으려고 남김 | 이전 번호와 이번 번호가 섞여 근거를 잘못 짚지 않게 |

## 4. 강제 규칙

- Mandated: 새 강제 조건 없음 → `None.`. project.md의 기존 `None. (affirmed 2026-10-31)`과 글자가 같아 승격 때 더해지지 않는다.
- Forbidden: 실제 사내 데이터 커밋 금지 규칙을 글자 그대로 유지했다. 승격 도구는 같은 글자의 규칙을 건너뛰므로 project.md에 중복 줄이 생기지 않고, 기존 줄과 그 날짜(2026-10-31)가 그대로 효력을 가진다. `## Forbidden`을 `None.`으로 두면 도구가 `None.`을 규칙 한 줄로 보고 project.md Forbidden 아래에 더하게 되므로 그렇게 하지 않았다.

## 5. 남은 불확실성

- 커버리지 실제 수치는 보지 않았다(`coverage/`는 무시 대상). 기준값만 확인했다.
- 원격 GitHub Actions 실행 결과는 확인하지 않았다. 커밋 `56771c2`("CI fixes")로 보아 한 번 실패 후 고친(fix-forward) 이력이 있다. 태그는 통과한 커밋에만 붙이므로 `v0.2.0` 전에 실행 결과 확인이 필요하다.
- Code Style의 학습 줄(2026-11-04)은 "로컬에서 `main`에 병합"이라고 말하지만, Q1 뒤로는 브랜치 없이 `main`에 바로 커밋한다. 뜻(병합 전 검사 = 로컬 `verify`)은 같아 그대로 두었다. 문구를 맞추려면 학습 절차로 따로 고쳐야 한다.
- Q3(axe 모든 등급)은 기존 화면에도 적용되므로 작업량이 늘 수 있다. 요구사항·설계 단계에서 이 기준을 요구사항으로 옮겨야 한다.
- 이번 범위가 CI Pipeline(3.7)을 건너뛰므로, 차트 도입 뒤 묶음 크기 검사(`check:bundle`)를 넓힐지는 설계 단계에서 다룰 일이다(`dependencies.md`).
