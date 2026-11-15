# 전달 파이프라인 — U33 u33-briefing-thread

> 입력: `construction/u33-briefing-thread/nfr-design/performance-design.md`(진입 첫 측정과 구간 규칙, 재료 모으기 첫 측정, perf 새 파일, `briefing` 청크), `security-design.md`(SC-1~SC-9, 2절 ESLint 경계, S1~S10), `reliability-design.md`(e2e 서버 둘), `observability-design.md`(O1~O5), `logical-components.md`(LC1~LC16, 3절 시험 배치), `inception/domain-design/components.md`, `construction/u33-briefing-thread/functional-design/functional-spec.md`(8절 시험 범위), `inception/contract-design/contract-summary.md`, 지금 설정(`.github/workflows/ci.yml` verify 제한 45분, `package.json` scripts, `playwright.config.ts`), U31 푸시 실행 43617951909(Node 22 23분 5초: Vitest Duration 612.9초, e2e 193개 11.0분 / Node 24 36분 28초: Vitest Duration 986.3초, e2e 17.3분, `gh run view --log`).

CI 설정 파일(`.github/workflows/ci.yml`)은 바꾸지 않는다. e2e 서버 둘은 `playwright.config.ts` 안의 변화라 CI 명령은 그대로다.

**변경(2026-11-15, 코드 생성 뒤 요청자 결정 A):** 푸시 전 어림이 약 37분 20초로 37분 문턱을 넘었다. 그래서 요청자가 e2e를 나누기로 정했다. U33 커밋보다 먼저 `CI fixes:` 커밋 `3eb0914`로 `ci.yml`을 고쳐 푸시했다.

- `verify`(Node 22·24)는 린트, 타입, 샘플 기록, 시험+커버리지, 빌드, 묶음을 단계별로 돌린다.
- 새 `e2e`(Node 22·24)는 Chromium을 깔고 `npm run test:e2e`를 돌리며, 실패 보고서를 올린다.
- 두 작업 모두 `timeout-minutes: 45`이고 올리지 않았다. 의존 검사는 그대로다.
- 로컬 `npm run verify`는 그대로 모든 검사를 한 번에 돈다.
- 아래 2절 CI 행의 "작업 시간"은 이제 두 작업 가운데 긴 쪽이다.

## 1. 파이프라인 모양 (지금 그대로)

1. 로컬에서 `npm run verify`를 돌린다.
2. `npx -y node@22 scripts/check-bundle.mjs`로 진입·`briefing`·`anomalies`를 다시 잰다.
3. `main`에 작업 단위 커밋과 기록 커밋을 하나씩 만들고 `origin`에 푸시한다.
4. GitHub Actions 세 작업이 녹색이어야 한다. 실패하면 다음 단위 커밋 전에 `CI fixes: ...`로 고친다.

## 2. 단계와 판정 기준

| 단계 | 명령 | 이 단위에서 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 코드를 고치기 전 `npm test`, `npm run test:e2e`, `npm run build` + check-bundle(Node 26·22) | 시험 수(2,689)·줄 커버리지(97.17%)·e2e 수(193), 진입 "전" Node 22 705,342B, `anomalies` 3,453B, 바뀔 시험 파일의 `expect(` 수, `grep -c "message:" eslint.config.js`(50), PATH_TARGETS 62, perf include 줄 8개(폴더 7개와 `trace-scale.test.ts`) | 기준선이 녹색이 아니면 손대지 않고 알린다 |
| 첫 측정 둘 | (1) 빈 `BriefingSlot` + `prefix` 인자로 build + check-bundle(Node 26·22). (2) 실제 U4 슬롯으로 2,000 인텐트 `timeline()` + `aggregateOf` cold 한 번 | 진입 몫(판정 Node 22). 재료 모으기 예산(cold 600ms) 안인지 | 측정이라 실패가 없다. (1)이 +300B를 넘으면 performance-design.md 6절, (2)가 넘으면 3절의 대안(`scopeRuns`)으로 간다 |
| 러너 등록 | `vitest.config.ts` server·web include, perf include, server exclude | 단위 한정 명령이 빈 폴더에서 "no test files", 시험을 쓴 뒤 실제로 찾음 | 고친다 |
| 묶음 등록 | `vite.config.ts`의 `briefing` 그룹과 `isAnomaliesModule`의 폴더 빼기, `scripts/check-bundle.mjs`의 `BRIEFING_*` 상수·`CHART_CHUNKS`·`ENTRY_FORBIDDEN_TEXTS` 두 줄, `check-bundle.d.mts`, U13 check-bundle 시험의 목록 기대값(단언 수 유지) | build + check-bundle에서 `briefing path` 줄이 나오고 "not reached statically from index.html"이 통과 | 고친다 |
| e2e 서버 등록 | `playwright.config.ts` `webServer` 배열(4781 그대로, 4782 새, infrastructure-specification.md 4절의 명령) | 4782 health가 응답하고 U33 명세가 그 서버에서 카드를 띄움. 차례 실행은 설치된 Playwright 1.64.1 코드로 확인했다(배열의 서버마다 설정 작업을 만들어 하나씩 `await`, 검토 확인). 시작 로그의 `briefing-fake-enabled`는 `stdout: 'pipe'`라 여기서 보지 않고 서버 시험 O4가 맡는다 | Playwright를 올리면 차례 실행을 다시 확인한다. 차례가 아니면 두 번째 명령이 첫 서버 health를 기다리게 한다 |
| 린트·형식 | `npm run lint` | 경계 메시지 50 → 52, `withBedrockBoundary` 뒤에도 기존 경계가 그대로 걸림(기존 경계 시험 녹색) | 고친다 |
| 타입 | `npm run typecheck` | 계약 더하기(LC1), 특이점 서비스 선택 인자 | 고친다 |
| 시험+커버리지 | `npm test` | 새 시험(S1~S10, O1~O5, 신뢰성), U32 시험 그대로 녹색, 줄 80%, 새 순수 파일 다섯 95%(`npx vitest run --coverage tests/u33-briefing-thread`), 공유 경로(`anomalies/service.ts`)는 U32 한정 실행에서 기존 목표 | 기준을 낮추지 않는다 |
| perf | `npm test` 안의 perf 프로젝트(8 → 9, 새 `briefing.perf.test.ts` 하나) | performance-design.md 5절 표(CI 2배). 기존 8개는 한도와 결과가 바뀌지 않음 | 한도를 올리지 않는다. 예열·중앙값·재는 구간 정리로 측정을 안정시킨다 |
| e2e | `npm run test:e2e` | 193개 + U33 명세(4782): 만들기 → 카드, 열어 두기만 → ready 그대로, 근거 펼침 키보드, axe 0건 라이트·다크(ready·generating·done), `watchProblems` | 고친다 |
| 묶음 | `npm run check:bundle` + Node 22 | 진입 ≤ 709,610B(한도), 증가 ≤ +300B(목표), `briefing` 경로 ≤ 16,384B, `anomalies` ≤ 16,384B, 정적 도달 없음, 진입 금지 글자 0 | 진입: +300B 이하 진행. 넘으면 매니페스트로 새 진입 모듈을 찾아 옮기고, 그 뒤 +600B 이하면 이유를 적고 진행, 넘으면 멈추고 묻는다 |
| CI | GitHub Actions | 세 작업 녹색, verify 시간(45분 안). **Node 24가 U31 푸시에서 36분 28초였다.** 38분을 넘으면 제한을 올리지 않고 e2e 나누기를 요청자와 정한다. 이 단위의 새 시험이 verify를 1분 넘게 늘리지 않음(NFR9.332). 비교는 두 구간이다. 기준선은 U31 푸시 Node 22의 Vitest Duration 612.9초와 e2e 11.0분이다(Node 24는 986.3초·17.3분). **푸시 전 어림(검토 Minor).** Node 24 기준선 36분 28초에 두 값을 더한다. 하나는 새 e2e 수 × 5.4초(17.3분 ÷ 193)이고, 다른 하나는 새 시험 파일의 로컬 Vitest 시간 × 1.6(Node 24 986.3초 ÷ Node 22 612.9초)이다. 어림이 37분을 넘으면 푸시 전에 요청자에게 e2e 나누기를 묻는다. 어림과 실측은 코드 요약에 적고, 푸시 뒤 실측을 deferred-backlog CI 시간 행에 더한다. 판정은 두 Node 가운데 긴 쪽으로 한다 | `CI fixes:` 커밋. 실측이 38분을 넘으면 다음 단위 전에 요청자에게 묻는다. 시간 제한 값은 올리지 않는다 |

## 3. 커밋과 되돌리기

- 작업 단위 커밋은 `u33-briefing-thread: …`이고, 기록 커밋은 `aidlc: 261112-briefing-style-guide U33 records — …`다.
- 작업 단위 커밋에는 코드·시험·설정과 README 안내가 든다. 안내 내용은 브리핑 캐시 폴더 `briefings/`와 손으로 지우는 법, 시험 전용 변수가 샘플 모드에서만 듣는다는 점이다.
- 기록 커밋에 함께 넣는 것:
  - 이 단위의 기록 폴더 `construction/u33-briefing-thread/`, `aidlc-state.md`, 감사 파일, 단계 일기(`construction/<stage>/memory.md`)
  - 이 단위가 바꾼 인셉션 문서 둘(`user-stories/stories.md`의 AC3.2.2·AC3.4.2 변경 메모, `contract-design/contract-summary.md`의 C50·C54·C56 변경 메모)
  - `aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md`의 CI 시간 행에 U31 푸시 시간을 더한다(실행 43617951909: Node 22 23분 5초·Vitest 612.9초·e2e 11.0분, Node 24 36분 28초·986.3초·17.3분).
- 넣지 않는 것: `.DS_Store`, `aidlc/.aidlc-subagent-inflight`, `.aidlc-scratch/`, 요청자의 인텐트 설명 문서 `aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md`(계정 정보가 있어 요청자에게 묻기 전에는 커밋하지 않음, 지금까지와 같음). 이 파일들은 추적되지 않고 `.gitignore`에도 걸리지 않는다. 그래서 `git add -A`나 `git add aidlc`가 쓸어 담는다(검토 확인).
- **커밋은 경로를 하나씩 지정해 만든다.** `git add`에는 위 목록과 각 파일 경로만 넘긴다. 커밋 직전에 `git diff --cached --name-only`를 넣지 않는 목록과 대조한다. `.DS_Store`를 `.gitignore`에 넣는 일은 U33과 상관없으므로, 요청자가 원할 때만 따로 한다.
- 되돌리기는 infrastructure-specification.md 6절이다.

## 4. 비밀 값과 환경

새 비밀 값과 AWS 권한이 없다. 새 환경 변수는 시험 전용 `ATLAS_E2E_FAKE_BRIEFING` 하나이고, 비밀 값이 아니다. `playwright.config.ts`의 두 번째 서버 명령에만 들어간다. GitHub Actions에는 지금처럼 AWS 자격 증명을 두지 않는다. 시험은 바깥 모델·네트워크를 부르지 않는다. 서버 시험은 가짜 포트를 쓰고, 캐시 시험은 임시 앱 데이터 폴더(시험마다 새로 만들고 지움)를 쓴다.
