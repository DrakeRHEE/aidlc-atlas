# 전달 파이프라인 — U39 u39-screens-shell-dashboard

> 입력: `construction/u39-screens-shell-dashboard/nfr-design/performance-design.md`(진입 측정 세 지점, 넘칠 때 규칙, e2e 계획과 어림), `security-design.md`(SC-1~SC-6, A-1~A-7), `logical-components.md`(LC1~LC16, 2절 시험 배치), `inception/domain-design/components.md`, `construction/u39-screens-shell-dashboard/functional-design/functional-spec.md`(5절 시험 이동 표), `inception/contract-design/contract-summary.md`, 지금 설정(`.github/workflows/ci.yml`: verify·e2e 두 작업, Node 22·24, 각 45분 제한, `3eb0914`), U33 푸시 실행 43687248812(verify Node 22 19분 43초·Node 24 18분 15초, Vitest Duration 1,031.1초·946.7초. e2e Node 22 17분 42초·Node 24 12분 58초, 199개 16.5분·11.5분, `gh run view --log`).

CI 설정 파일은 바꾸지 않는다.

## 1. 파이프라인 모양 (지금 그대로)

1. 로컬에서 `npm run verify`를 돌린다.
2. `npx -y node@22 scripts/check-bundle.mjs`로 진입과 청크를 다시 잰다.
3. `main`에 작업 단위 커밋과 기록 커밋을 하나씩 만들고, 두 커밋을 **한 번에** `origin`에 푸시한다. 따로 푸시하면 `concurrency: cancel-in-progress` 때문에 앞 실행이 취소된다(U38 실행 43394601874 선례). 그때 판정은 뒤 실행으로만 한다.
4. GitHub Actions 다섯 작업(verify 둘, e2e 둘, 의존 검사)이 녹색이어야 한다. 실패하면 다음 단위 커밋 전에 `CI fixes: ...`로 고친다.

## 2. 단계와 판정 기준

| 단계 | 명령 | 이 단위에서 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 코드를 고치기 전 `npm test`, `npm run test:e2e`, `npm run build` + check-bundle(Node 26·22) | 시험 수(2,906 통과 + 2 건너뜀 = 2,908, CI 로그 표기 그대로)·줄 커버리지(97.2%)·e2e 수(199), 진입 "전" Node 22 705,405B, `value-insights` 경로, `grep -c "message:" eslint.config.js`(52), PATH_TARGETS 67, functional-spec.md 5절 표의 파일마다 `expect(` 수 | 기준선이 녹색이 아니면 손대지 않고 알린다 |
| 러너 등록 | `vitest.config.ts` server·web include | 단위 한정 명령이 빈 폴더에서 "no test files", 시험을 쓴 뒤 실제로 찾음 | 고친다 |
| 진입 측정 2 | 폭 훅·`top-bar-items.ts`·빈 inline 알림 자리만 넣고 build + check-bundle(Node 26·22) | 어림 약 +250B. +500B를 넘으면 매니페스트로 원인 | 측정이라 실패가 없다 |
| 린트·형식 | `npm run lint` | 경계 메시지 52 그대로, 기존 경계 시험 녹색 | 고친다 |
| 타입 | `npm run typecheck` | `topBarItems`, 넓힌 `ShellNotice` | 고친다 |
| 시험+커버리지 | `npm test` | 새 시험, 옮긴 기존 시험(단언 수 유지), 줄 80%, 새 순수 파일 둘 95%(`npx vitest run --coverage tests/u39-screens-shell-dashboard`), 고친 공유 경로(U3 `onboarding.ts` 등)는 소유 단위 실행에서 기존 목표 | 기준을 낮추지 않는다 |
| perf | `npm test` 안의 perf 프로젝트(9파일) | 그대로 녹색 | 한도를 올리지 않는다 |
| e2e | `npm run test:e2e` | 199개 + U39 명세(폭 행렬, 키보드, axe 5묶음 × 두 테마, 배치, 샘플 안내, 시연 장면 1). 대시보드 3초 첫 표시와 U21 900px 시연 단추 시험 그대로 | 고친다 |
| 묶음 | `npm run check:bundle` + Node 22 | 진입 ≤ 709,610B, 증가 ≤ +1,400B(목표), 청크 한도 안, 정적 도달 없음 | +1,400B 초과: 주별 표 청크를 임시로 빼 순효과를 잰다. −200B 이상이면 쓰고, 아니면 문구·CSS를 줄인다. 그 뒤 +1,800B 이하면 이유와 뒤 단위 몫 조정을 적고 진행, 넘으면 멈추고 묻는다 |
| CI | GitHub Actions | 다섯 작업 녹색, 각 작업 45분 안. 이 단위의 새 시험이 verify·e2e 어느 작업도 1분 넘게 늘리지 않음(NFR9.392). 작업 총시간은 실행마다 크게 흔들린다(같은 실행에서 e2e Node 22 17분 42초와 Node 24 12분 58초, U31 푸시 Node 24 36분 28초). 그래서 1분 판정은 총시간 비교로 하지 않는다. **새 시험의 시간 합**으로 한다. e2e는 U39 명세의 Playwright 항목별 시간 합이고, verify는 Vitest 출력의 새 시험 파일 시간 합이다. 둘 다 두 Node 가운데 긴 쪽이다. **푸시 전 어림:** e2e는 performance-design.md 4절의 값이다(불러오기 11회, 약 58초). 로컬 실측(명세 항목별 시간 합)이 60초를 넘으면 푸시 전에 명세를 둘로 나눈다. verify는 새 파일의 로컬 시간 합을 적기만 하고, 판정은 푸시 뒤 CI 로그로 한다(로컬 대 CI 배수의 근거가 없어 배수를 쓰지 않음). 총시간(U33 푸시 기준 Vitest Duration Node 22 1,031.1초·Node 24 946.7초, e2e Node 22 16.5분·Node 24 11.5분)은 참고로 deferred-backlog CI 시간 행에 더한다 | `CI fixes:` 커밋. 작업 하나가 38분을 넘으면 다음 단위 전에 요청자에게 묻는다 |

## 3. 커밋과 되돌리기

- 작업 단위 커밋은 `u39-screens-shell-dashboard: …`이고, 기록 커밋은 `aidlc: 261112-briefing-style-guide U39 records — …`다.
- 작업 단위 커밋에는 코드·시험·설정과 README의 샘플 안내 문구가 든다.
- 기록 커밋에 함께 넣는 것:
  - 이 단위의 기록 폴더 `construction/u39-screens-shell-dashboard/`, `aidlc-state.md`, 감사 파일, 단계 일기(`construction/<stage>/memory.md`)
  - 이 단위가 바꾼 인셉션 문서 `inception/units-generation/unit-of-work.md`(U39 경계 변경 메모)
  - `aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md` CI 시간 행에 U33 푸시 시간을 더한다(실행 43687248812, 나눈 뒤 첫 단위 푸시).
- 넣지 않는 것: `.DS_Store`, `aidlc/.aidlc-subagent-inflight`, `.aidlc-scratch/`, `aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md`(계정 정보가 있어 요청자에게 묻기 전에는 커밋하지 않음). 이 넷은 `.gitignore`에 없어 `git status`에 `??`로 뜬다. 막는 것은 절차뿐이다. `coverage/`는 이미 git이 무시한다.
- 커밋은 경로를 하나씩 지정해 만든다. 폴더 단위로 담는 것은 이 단위의 기록 폴더 하나와 새 시험 폴더뿐이다. 커밋 직전에 두 가지를 대조한다. (1) `git diff --cached --name-only`에 넣지 않는 넷이 없다. (2) `git status --short`의 `??` 목록이 넣지 않는 넷뿐이다(폴더를 담은 뒤에도 같은 대조로, 폴더 안의 뜻밖의 파일을 찾음). 커밋 메시지는 `-m`으로 넘긴다(heredoc 쓰지 않음).
- 되돌리기는 infrastructure-specification.md 4절이다.

## 4. 비밀 값과 환경

새 비밀 값, 환경 변수, AWS 권한이 없다. GitHub Actions에는 지금처럼 AWS 자격 증명이 없다. 시험은 바깥 모델·네트워크를 부르지 않는다. e2e의 가짜 응답은 `page.route`로 그 페이지 안에서만 쓰고, 서버 설정을 바꾸지 않는다.
