# CI 설정 — AIDLC Atlas

> 입력: U1~U8 `infrastructure-design/cicd-pipeline.md`(작업, 관문, 무료 시간), `construction/build-and-test/{build-and-test-summary.md, test-results.md, build-instructions.md}`, 이 단계의 `ci-pipeline-questions.md`(Q1 A, Q2 A), team.md(Way of Working, Testing Posture, Deployment).

## 흐름

1. 작업 단위가 끝나면 이 컴퓨터에서 `npm run verify`(+ 네트워크가 되면 `npm run audit`)가 통과해야 `main`에 반영한다. **병합을 막는 관문은 이 로컬 검사다**(Q1 A).
2. `main`을 `origin`(GitHub `DrakeRHEE/aidlc-atlas`)에 푸시하면 GitHub Actions가 같은 검사를 다시 돈다(병합 뒤 확인용).
3. Actions가 실패하면 다음 작업을 반영하기 전에 고친다(`main`에 바로 고치는 커밋, fix-forward). 실패한 동안에는 시연 태그를 붙이지 않는다.
4. Actions가 `main`에서 통과하면 시연 태그를 붙인다. 첫 태그는 `v0.1.0`(Q2 A).

## 워크플로 파일

`.github/workflows/ci.yml`

| 작업 | 실행 조건 | 단계 |
|---|---|---|
| `verify (Node 22)`, `verify (Node 24)` | `main` 푸시, 수동 실행(`workflow_dispatch`) | 체크아웃 → Node 설치(npm 캐시, 키 = `package-lock.json`) → `npm ci` → Playwright 브라우저(Playwright 버전을 키로 캐시, 캐시가 있어도 시스템 라이브러리는 설치) → `npm run verify` → 실패하면 `playwright-report/`·`test-results/`를 7일 보관 |
| `dependency check` | 같음 | Node 24 → `npm ci` → `npm run audit`(높음 이상이면 실패) |

- `permissions: contents: read`(최소 권한), 비밀 값 없음.
- `concurrency`: 같은 브랜치에 새 푸시가 오면 진행 중인 실행을 취소(무료 시간 절약).
- Action 고정: GitHub 공식 Action만 쓰고 주 버전 태그로 고정(`actions/checkout@v7`, `actions/setup-node@v7`, `actions/cache@v6`, `actions/upload-artifact@v7`, 2026-11-04 최신 주 버전). 외부 Action은 없다.
- `CI=true`(GitHub 기본)에서 끝-끝 시간 단언은 2배 여유(U1~U8 시험).
- Node 22 호환: 이 단계에서 로컬 Node 22.23.4로 Vitest 801개를 돌려 모두 통과했다. 끝-끝·린트는 Node 24 로컬 결과로 보고, CI의 Node 22 작업이 첫 확인이다.

## 첫 실행 결과 (2026-11-04)

| 실행 | 커밋 | verify Node 22 | verify Node 24 | dependency check | 원인과 조치 |
|---|---|---|---|---|---|
| 41845450934 | 94cdcaf | 실패 | 실패 | 통과 | U3 5MB 주석 판정 154ms(기준 100ms, CI 2배 여유가 시험에 빠짐) → 시험에 2배 여유. U2 동기화 메모리 272MB(기준 150MB, 설계의 2배 가정이 Linux에서 약 5.4배) → 요청자 결정으로 기대치 6배·상한 150MB |
| 41848045452 | 56771c2 | 실패 | 실패 | 통과 | U3 판정 289·325ms(2배 여유로도 넘음) → 코드에서 주석 본문을 `indexOf`로 건너뜀(여전히 한 번 훑는 선형, 정규식 없음), 13ms → 1ms 미만 |
| 41850235047 | 6c14079 | 통과 | 실패 | 통과 | U2 메모리 300.09MB(기준 300MB, 실행마다 272~300MB로 흔들림) → 요청자 결정으로 예산 8배·상한 120MB(1GB 약속 유지) |
| 41853112218 | c7ae2cc | 통과(약 10분) | 통과(약 10분) | 통과(16초) | 모두 통과 → `v0.1.0` 태그(Q2 A) |

실제 시간: 푸시 한 번 약 21분(verify 둘 + dependency check), 무료 2,000분에서 한 달 약 90번 푸시까지 된다.

## 산출물 저장소

없다. 로컬 실행 앱이라 컨테이너 이미지·패키지를 만들지 않는다(team.md Deployment). 시연 버전은 Git 태그로 구분하고, 시연 컴퓨터에서 태그를 체크아웃해 `npm ci && npm start`.

## 무료 실행 시간

비공개 저장소 GitHub Free, Linux 월 2,000분. 어림: 푸시 한 번 약 21~29분(`verify` 두 개 + `dependency check`). 한 달 사용량이 1,600분을 넘으면 `verify`의 Node 22를 주 1회 수동 실행으로 돌린다(U1 설계). 첫 실행 뒤 실제 시간으로 다시 적는다.

## 되돌리기

워크플로 파일을 되돌리면 된다(검사만 하고 아무것도 배포하지 않음). 앱 되돌리기는 직전 태그 체크아웃.

## team.md 문구

team.md Code Style의 "린트·포맷 검사는 GitHub Actions에서 돌고, 실패하면 병합(`main` 반영)을 막는다"는 실제와 다르다(병합은 로컬 검사가 막고 Actions는 병합 뒤 확인). 요청자가 문구를 고치기로 했다(Q1 A). 고친 문구는 이 단계의 승인 때 learnings 기록으로 team.md에 남긴다(직접 고치지 않음).

## Assumptions & Open Questions

None.
