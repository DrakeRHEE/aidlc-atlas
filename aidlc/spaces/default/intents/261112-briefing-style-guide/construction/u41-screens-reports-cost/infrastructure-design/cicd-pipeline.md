# 전달 파이프라인 — U41 u41-screens-reports-cost

> 입력: `construction/u41-screens-reports-cost/nfr-design/performance-design.md`(진입 측정 세 단계, 청크 표, 히트맵 색 표, e2e 묶음 B1~B6 어림 로컬 12~15초), `security-design.md`(점 글자 색 표), `logical-components.md`(2절 시험 배치·이동), `inception/domain-design/components.md`, `construction/u41-screens-reports-cost/functional-design/functional-spec.md`(5절 시험 이동 표), `inception/contract-design/contract-summary.md`, 지금 설정(`.github/workflows/ci.yml`: verify·e2e 두 작업, Node 22·24, 각 45분 제한; `playwright.config.ts` `workers: 1`), CI 기준(U40 CI 수정 실행 43819534899: verify Node 22 19분 43초·Node 24 14분 55초, e2e Node 22 18분 57초·Node 24 13분 8초, 모두 통과).

CI 설정 파일은 바꾸지 않는다.

## 1. 파이프라인 모양 (지금 그대로)

1. 로컬에서 `npm run verify`를 돌린다(`lint`·`typecheck`·`demo:audit:check`·`test`·`test:e2e`·`check:bundle`).
2. `npx -y node@22 scripts/check-bundle.mjs`와 `npx -y node@24 scripts/check-bundle.mjs`로 진입과 청크를 다시 잰다.
3. `main`에 작업 단위 커밋과 기록 커밋을 하나씩 만들고, 두 커밋을 **한 번에** `origin`에 푸시한다(`cancel-in-progress`).
4. GitHub Actions 다섯 작업(verify 둘, e2e 둘, 의존 검사)이 녹색이어야 한다. 실패하면 다음 단위 커밋 전에 `CI fixes: ...`로 고친다.

## 2. 단계와 판정 기준

| 단계 | 명령 | 이 단위에서 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 코드를 고치기 전 `npm test`, `npm run test:e2e`, `npm run build` + check-bundle(Node 26·22·24) | 시험 수(3,064)·줄 커버리지(97.17%)·e2e 수(219), 진입 "전" Node 22·24(`93f5283` 뒤 실측. 교차 확인: U40 기록은 CI 수정 전 703,554B이고, CI 수정이 한국어 문구를 줄여 그보다 수십 B 작아야 함. 그래서 판정선은 704,354B 이하인 "실측 + 800B"), `report-charts`·`cost-charts`·`decision-graph` 경로, 경계 메시지 52, PATH_TARGETS 71, 이동 대상 시험 파일마다 `expect(` 수(functional-spec.md 5절, logical-components.md 2절) | 기준선이 녹색이 아니면 손대지 않고 알린다 |
| 러너 등록 | `vitest.config.ts` 두 프로젝트 | server 프로젝트에 `tests/u41-screens-reports-cost/web/**/*.test.ts`, web 프로젝트에 `tests/u41-screens-reports-cost/web/**/*.test.tsx`를 더한다. `.ts` 하나와 `.tsx` 하나가 각각 실제로 잡히는지 확인한다. 개수 시험(`tests/u10-visual-kit/server/vitest-config.test.ts`, PATH_TARGETS 71 → 72)도 함께 고친다 | 고친다 |
| 진입 측정 1 | 히트맵 색 토큰(두 모드)만 넣은 빌드 + check-bundle(Node 26·22·24) | 토큰 몫(어림 약 200B). 300B를 넘으면 원인을 적는다 | 측정이라 실패가 없다 |
| 린트·형식 | `npm run lint` | 경계 메시지 52 그대로(NFR11.411), 기존 경계 시험 녹색 | 고친다 |
| 타입 | `npm run typecheck` | `useShellTheme`, `cost-view.ts`, 지연 자리 셋의 내보내기 | 고친다 |
| 샘플 기록 | `npm run demo:audit:check` | 그대로(데모 기록을 바꾸지 않음) | 고친다 |
| 시험+커버리지 | `npm test` | 새 시험, 옮긴 기존 시험(단언 수 유지, NFR5.411), 줄 80%, 새 순수 파일 `cost-view.ts` 95%(`npx vitest run --coverage tests/u41-screens-reports-cost`), U13 소유 `heat-model.ts`·`donut-slices.ts`는 U13 단독 실행에서 95%(NFR9.411) | 기준을 낮추지 않는다 |
| 시험 항목(화면·정적·대비) | `npm test` 안, 파일은 `tests/u41-screens-reports-cost/web/` | (1) 내보내기 드롭다운 상황 여섯·포털·자리 없음·포커스(NFR3.412) — `export-dropdown.test.tsx`. (2) `<synthetic>` 글자 자식, 정확 일치(NFR2.411) — `cost-view.test.ts`(이름은 U5 `format.test.ts`에 더함)와 `cost-containers.test.tsx`. (3) U37 정적 시험이 새 CSS를 훑고 허용 목록 빈 배열(NFR2.414) — 기존 `tests/u37-style-foundation/server/static-styles.test.ts`. (4) 히트맵 단계 색 대비: 배경 ≥ 3.0, 단계 1 ≥ 3.1, 이웃 ≥ 1.3, 글자 ≥ 4.5(두 모드, NFR3.413) — `contrast.test.ts`. (5) 점 글자 아홉 × 두 모드 ≥ 4.5(NFR3.414) — `contrast.test.ts`. (6) 히트맵 칸 `title` 위치·포커스 줄 `aria-hidden`(NFR3.415) — `heatmap.test.tsx`. (7) h2 수·이름, 비중 표 머리 없음(NFR3.416) — `cost-containers.test.tsx`, `heatmap.test.tsx`. (8) 막대 `aria-hidden`·순위 비중 글자(NFR3.417) — `ranking.test.tsx`. (9) 새 문구 ko·en 쌍과 지운 키(NFR4.411) — `messages.test.ts`. (10) 실패 격리: 청크 실패에도 비중 표, 히트맵 실패·빈 상태에 토글 없음, 요약 실패에 드롭다운 비활성(NFR6.411) — `cost-containers.test.tsx`, `heatmap.test.tsx`, `export-dropdown.test.tsx`. (11) 그래프 시험은 `ShellProvider` 없이도 녹색(`useShellTheme`) — 기존 U4·U11·U27·U37·U40 그래프 시험과 `mark-text.test.tsx`. (12) 단위 한정 실행 등록 — `tests/u10-visual-kit/server/vitest-config.test.ts`에 U40처럼 U41 한정 실행 시험을 더함 | 고친다 |
| perf | `npm test` 안의 perf 프로젝트(9파일) | 그대로 녹색 | 한도를 올리지 않는다 |
| e2e | `npm run test:e2e` | 219개 + U41 명세의 시험 6개(B1~B6) = 225개. U41 명세의 묶음과 axe는 performance-design.md 5절이다(B1 보고 6, B3 비용 기본 2, B4 비용 표 보기 2, B6 `unpriced-only` 2, 합 12, NFR3.411). NFR 요구 NFR9.412의 어림(불러오기 약 7회·axe 10회)은 NFR 설계에서 불러오기 6회·axe 12회로 바뀌었다(히트맵 표 보기 axe를 두 테마로 더하고 불러오기를 하나 합침). B5는 900px와 긴 이름 가짜 응답으로 폭 판정을 한다(NFR9.414: 분모 `clientWidth`, 분자 막대 열 머리 폭, 비율 ≥ 0.6, 가로 스크롤 `scrollWidth - clientWidth ≤ 1`). 실패 메시지에는 폭·언어·잰 비율·`clientWidth`·`scrollWidth` 숫자를 넣는다. **글꼴에 덜 기대는 배치**: 순위의 인텐트·맥락 칸과 비중 표의 이름 칸은 CSS `overflow-wrap: anywhere`(새 클래스, 간격·글자 값 없음)를 써서, 줄바꿈 없는 긴 이름도 칸 안에서 넘어가게 한다. 그래서 다른 열의 최소 내용 폭이 글꼴 폭에 덜 달려, 막대 열 60%가 리눅스 글꼴에서도 유지될 가능성이 높다. 비용 차트 1초·히트맵 100ms(NFR1.44·1.45, NFR1.411), 비중 표를 기다리던 기존 명세(NFR9.413)는 그대로 녹색이어야 한다 | 고친다 |
| 묶음 | `npm run check:bundle` + Node 22·24 | 진입 ≤ 709,610B(도구 판정), **이 단위의 판정선은 Node 22·24 진입 ≤ 기준선 + 800B**(기준선은 위 "기준선" 단계의 Node 22·24 숫자, NFR8.411). 이 판정선은 도구가 막지 않으므로 기록으로 대조한다. 기준과 이후 측정은 같은 Node로 잰다. 로컬 Node 26은 참고만 한다. `report-charts` ≤ 10,905B, `cost-charts` ≤ 153,600B, `decision-graph` ≤ 30,720B, 정적 도달 없음(NFR8.413) | 판정선 초과: NFR8.412와 performance-design.md 1절의 줄이는 순서. 그래도 넘으면 멈추고 묻는다 |
| CI | GitHub Actions | 다섯 작업 녹색, 각 작업 45분 안. 이 단위의 새 시험이 verify·e2e 어느 작업도 1분 넘게 늘리지 않음(NFR9.412). **판정은 푸시 뒤 CI의 새 시험 시간 합이다.** e2e는 CI 로그의 Playwright 목록 줄(`✓ … (시간)`) 가운데 U41 명세 줄의 시간 합이고, verify는 Vitest 출력의 새 시험 파일별 시간 합이다. 작업 전체 시간은 판정에 쓰지 않는다(같은 코드에서도 Node 24 e2e가 13분 8초와 19분 49초로 흔들림). 1분을 넘으면 `CI fixes:`로 겹치는 확인을 화면 시험으로 옮겨 줄이고 요청자에게 알린다. **푸시 전 어림:** 로컬 실측 합 × 2.73(U39·U40의 CI/로컬 비)이 60초를 넘으면 푸시 전에 줄인다(`workers: 1`이라 명세를 나눠도 줄지 않음). **폭 판정(NFR9.414)은 CI 글꼴이 판정한다.** 로컬 통과는 판정이 아니다. 이 컴퓨터에는 리눅스 글꼴로 푸시 전에 재는 길이 없다(Docker를 새로 들이지 않음). 그래서 위 `overflow-wrap` 배치로 위험을 줄이고, CI에서 폭 판정이 실패하면 기준을 낮추지 않고 `CI fixes:` 한 번으로 열 내용·줄바꿈을 고치는 것을 예상 경로로 둔다 | `CI fixes:` 커밋. 작업 하나가 38분을 넘으면 다음 단위 전에 요청자에게 묻는다 |

## 3. 커밋과 되돌리기

- 작업 단위 커밋은 `u41-screens-reports-cost: …`이고, 기록 커밋은 `aidlc: 261112-briefing-style-guide U41 records — …`다.
- 작업 단위 커밋에는 코드·시험·설정(`vitest.config.ts`)이 든다. `vite.config.ts`·`scripts/check-bundle.mjs`는 새 청크가 없어 바뀌지 않을 것으로 본다(바뀌면 함께).
- 기록 커밋에 함께 넣는 것:
  - 이 단위의 기록 폴더 `construction/u41-screens-reports-cost/`, `aidlc-state.md`, 감사 파일, 단계 일기(`construction/<stage>/memory.md`, 이 단위의 단계별 `memory.md`)
  - 이 단위가 바꾼 인셉션 문서 `inception/units-generation/unit-of-work.md`(U41 경계 변경 메모, 이미 고침)
  - U40 코드 요약의 CI 수정 메모(`construction/u40-screens-intent-detail/code-generation/code-summary.md` 편차 11의 변경 줄, 이미 고침)
  - `aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md` CI 시간 행의 U40 푸시(실행 43814210392, e2e 실패)와 CI 수정(실행 43819534899) 시간(이미 더함). U41 자신의 푸시 시간은 같은 푸시에서 알 수 없으므로 U42 기록 커밋에서 더한다.
  - 코드 요약에 적을 측정(NFR8.414·NFR12.411): 진입 전/후와 측정 1(Node 22·24, 참고 Node 26), 세 청크 바이트, 남는 여유와 뒤 단위 몫 표, 히트맵 단계 색 대비 표, 점 글자 색 대비 표, 1440·900px 막대 열 비율(보통·긴 이름), 새 시험 시간 합과 CI/로컬 비, 가짜 응답 이름 목록(NFR2.415), 기대값 이동표
- 넣지 않는 것: `.DS_Store`, `aidlc/.aidlc-subagent-inflight`, `.aidlc-scratch/`, `aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md`(계정 정보가 있어 요청자에게 묻기 전에는 커밋하지 않음). `coverage/`·`test-results/`·`playwright-report/`는 이미 git이 무시한다.
- 커밋은 경로를 하나씩 지정해 만든다. 폴더 단위로 담는 것은 이 단위의 기록 폴더 하나와 새 시험 폴더뿐이다. 커밋 직전에 세 가지를 대조한다. (1) `git diff --cached --name-only`에 넣지 않는 넷이 없다. (2) `git status --short`의 `??` 목록이 넣지 않는 넷뿐이다. (3) 두 커밋 뒤 `git status --short`에 목록 밖 ` M` 줄이 없다(빠뜨린 변경이 없음). 커밋 메시지는 `-m`으로 넘긴다(heredoc 쓰지 않음).
- 되돌리기는 infrastructure-specification.md 4절이다.

## 4. 비밀 값과 환경

새 비밀 값, 환경 변수, AWS 권한이 없다. GitHub Actions에는 지금처럼 AWS 자격 증명이 없다. 시험은 바깥 모델·네트워크를 부르지 않는다. e2e의 가짜 응답은 `page.route`로 그 페이지 안에서만 쓰고, 서버 설정을 바꾸지 않는다.
