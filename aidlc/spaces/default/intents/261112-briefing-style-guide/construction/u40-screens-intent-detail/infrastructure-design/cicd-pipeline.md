# 전달 파이프라인 — U40 u40-screens-intent-detail

> 입력: `construction/u40-screens-intent-detail/nfr-design/performance-design.md`(진입 측정 세 단계, 간트 청크, KPI 높이 고정, e2e 묶음 B1~B6 어림 약 49초), `security-design.md`, `logical-components.md`(2절 시험 배치·이동), `inception/domain-design/components.md`, `construction/u40-screens-intent-detail/functional-design/functional-spec.md`(5절 시험 이동 표), `inception/contract-design/contract-summary.md`, 지금 설정(`.github/workflows/ci.yml`: verify·e2e 두 작업, Node 22·24, 각 45분 제한, `3eb0914`; `playwright.config.ts` `workers: 1`), U39 푸시 실행 43784589617(verify Node 22 13분 01초·Node 24 18분 10초, e2e Node 22 15분 55초·Node 24 15분 30초).

CI 설정 파일은 바꾸지 않는다.

## 1. 파이프라인 모양 (지금 그대로)

1. 로컬에서 `npm run verify`를 돌린다.
2. `npx -y node@22 scripts/check-bundle.mjs`와 `npx -y node@24 scripts/check-bundle.mjs`로 진입과 청크를 다시 잰다.
3. `main`에 작업 단위 커밋과 기록 커밋을 하나씩 만들고, 두 커밋을 **한 번에** `origin`에 푸시한다. 따로 푸시하면 `concurrency: cancel-in-progress` 때문에 앞 실행이 취소된다. 그때 판정은 뒤 실행으로만 한다.
4. GitHub Actions 다섯 작업(verify 둘, e2e 둘, 의존 검사)이 녹색이어야 한다. 실패하면 다음 단위 커밋 전에 `CI fixes: ...`로 고친다.

## 2. 단계와 판정 기준

| 단계 | 명령 | 이 단위에서 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 코드를 고치기 전 `npm test`, `npm run test:e2e`, `npm run build` + check-bundle(Node 26·22·24) | 시험 수(2,988)·줄 커버리지(97.17%)·e2e 수(212), 진입 "전" Node 22·24 707,177B, `decision-graph`·`value-insights` 경로, 경계 메시지 52, PATH_TARGETS 69, 이동 대상 시험 파일마다 `expect(` 수(functional-spec.md 5절, logical-components.md 2절, NFR9.403 목록). **머리 카드 높이 기준선**(1440×900, BR401.4): 샘플 서버(`npm run test:e2e`가 띄우는 4781과 같은 설정)를 띄우고 Playwright로 한 번 잰다. 대상은 `IntentDetailHeader`의 Container 요소(지금 첫 `Container` 루트)의 `boundingBox().height`다. 일회용 명세는 `.aidlc-scratch/` 아래에 두고 재고 나서 지운다(커밋 제외 목록 그대로). 값은 코드 요약에 적는다 | 기준선이 녹색이 아니면 손대지 않고 알린다 |
| 러너 등록 | `vitest.config.ts` 두 프로젝트 | 순수 `.ts` 시험(`axis-ticks.test.ts`, `phase-progress.test.ts`)은 **server 프로젝트**의 `tests/u40-screens-intent-detail/web/**/*.test.ts` 줄에 더한다(U22·U24·U25·U27 선례). 화면 `.tsx` 시험은 **web 프로젝트**가 잡는다. 확인은 둘이다. `.ts` 시험 하나와 `.tsx` 시험 하나가 각각 실제로 잡히는지 본다. 개수 시험(`tests/u10-visual-kit/server/vitest-config.test.ts`, PATH_TARGETS 69 → 71)도 함께 고친다 | 고친다 |
| 진입 측정 1 | 먼저 vite 규칙 `gantt`와 `CHART_CHUNKS`의 `gantt` 항목을 더한다. 그 뒤 간트만 머리/몸통으로 나눈 빌드 + check-bundle(Node 26·22·24) | 진입 감소 바이트, `gantt` 청크 경로 줄(바이트), 정적 도달 없음. 감소가 2,000B보다 작으면 원인을 재서 요청자에게 알림(NFR8.403) | 측정이라 실패가 없다 |
| 린트·형식 | `npm run lint` | 경계 메시지 52 그대로, 기존 경계 시험 녹색(NFR11.401) | 고친다 |
| 타입 | `npm run typecheck` | MetricCard 새 속성, 새 자리 id, `GanttBody` 속성 | 고친다 |
| 샘플 기록 | `npm run demo:audit:check` | 그대로(이 단위는 데모 기록을 바꾸지 않음) | 고친다 |
| 시험+커버리지 | `npm test` | 새 시험, 옮긴 기존 시험(단언 수 유지, NFR5.401), 줄 80%, 새 순수 파일 둘 95%(`npx vitest run --coverage tests/u40-screens-intent-detail`), 고친 공유 경로는 소유 단위 단독 실행에서 95%(U17 `gantt-groups.ts`, U9 `tree-model.ts`, U24 `insights-view.ts`, U18 `MetricCard.tsx`), check-bundle 청크 시험(NFR9.401) | 기준을 낮추지 않는다 |
| 시험 항목(화면·정적) | `npm test` 안 | (1) 단계 띠는 고정 id만 그리고 기록 이름 글자가 DOM에 없다(NFR2.401). (2) U37 정적 스타일 시험이 새 CSS(`gantt.css`, 단계 띠, 피드 머리, KPI)를 훑고 허용 목록은 빈 배열이다(NFR2.403). (3) 진입 CSS에 간트 전용 클래스가 없고 `u4-gantt-tooltip`·피드 클래스는 있다(NFR8.406). (4) 페이즈마다 화면 읽기 글자가 하나다(NFR3.403). (5) 기존 페이즈·중립 색 대비 시험이 녹색이다(NFR3.404). (6) 피드 줄 머리의 계산 굵기 400과 요소 순서(NFR3.405). (7) 그래프 눈금의 `title`(NFR3.406). (8) 간트 자리 시험 id·콘솔 인자·다시 시도 뒤 포커스(NFR3.408). (9) 새 문구 ko·en 쌍과 지운 키(NFR4.401). (10) 실패 격리: 간트 청크 실패, 칸 하나 실패, 모르는 페이즈(NFR6.401) | 고친다 |
| perf | `npm test` 안의 perf 프로젝트(9파일) | 그대로 녹색 | 한도를 올리지 않는다 |
| e2e | `npm run test:e2e` | 212개 + U40 명세 약 8개 = 약 220개. U40 명세의 묶음과 axe 횟수는 B1 머리·요약 값(2), B2 칸 상태(2), B3 타임라인(2), B4 의사결정 먼저 + 툴팁 스타일(2), B5 조직 탐색 상세 판(2), B6 간트 불러오는 중(1, NFR3.407)이고, 합은 11회(NFR3.401)다. 그 밖에 재기 둘(900px, 응답 지연 높이, NFR1.402)과 키보드(NFR3.402)가 있다. 그래프 다시 그리기 시간(`graph-zoom.spec.ts`, NFR1.401), 간트·그래프 키보드, 타임라인을 여는 기존 명세(NFR9.403 목록)는 그대로 녹색이어야 한다 | 고친다 |
| 묶음 | `npm run check:bundle` + Node 22·24 | 진입 ≤ 709,610B(도구 판정), **이 단위의 판정선은 Node 22·24 진입 ≤ 707,677B**(기준 707,177B + 500B, NFR8.401). 이 판정선은 도구가 막지 않으므로 기록으로 대조한다. 기준과 이후 측정은 모두 같은 Node로 잰다. 로컬 Node 26 값은 참고만 한다. `gantt` ≤ 16,384B, `decision-graph`·`value-insights` ≤ 30,720B, 정적 도달 없음(NFR8.402·8.405) | 707,677B 초과: NFR8.403 순서(문구 키 지우기 → 단계 띠 글자 아이콘은 이미 씀 → 피드 지연 청크를 요청자에게 물음) |
| CI | GitHub Actions | 다섯 작업 녹색, 각 작업 45분 안. 이 단위의 새 시험이 verify·e2e 어느 작업도 1분 넘게 늘리지 않음(NFR9.402). **판정은 푸시 뒤 CI의 새 시험 시간 합이다.** e2e는 U40 명세의 Playwright 항목별 시간 합, verify는 Vitest 출력의 새 시험 파일 시간 합이고, 둘 다 두 Node 가운데 긴 쪽이다. 1분을 넘으면 `CI fixes:`로 겹치는 확인을 화면 시험으로 옮겨 줄이고 요청자에게 알린다. **푸시 전 어림:** 로컬 실측 합에 U39의 CI/로컬 비(U39 코드 요약의 로컬 명세 시간과 푸시 실행 43784589617의 같은 명세 시간)를 곱한다. 그 값이 60초를 넘으면 푸시 전에 줄인다(`workers: 1`이라 명세를 나눠도 줄지 않음). verify는 새 파일의 로컬 시간 합을 적기만 한다. 작업 총시간은 참고로 deferred-backlog CI 시간 행에 더한다 | `CI fixes:` 커밋. 작업 하나가 38분을 넘으면 다음 단위 전에 요청자에게 묻는다 |

## 3. 커밋과 되돌리기

- 작업 단위 커밋은 `u40-screens-intent-detail: …`이고, 기록 커밋은 `aidlc: 261112-briefing-style-guide U40 records — …`다.
- 작업 단위 커밋에는 코드·시험·설정(`vite.config.ts`, `scripts/check-bundle.mjs`, `vitest.config.ts`)이 든다.
- 기록 커밋에 함께 넣는 것:
  - 이 단위의 기록 폴더 `construction/u40-screens-intent-detail/`, `aidlc-state.md`, 감사 파일, 단계 일기(`construction/<stage>/memory.md`)
  - 이 단위가 바꾼 인셉션 문서 `inception/units-generation/unit-of-work.md`(U40 경계·이름 변경 메모)와 `inception/contract-design/contract-summary.md`(C59 색인 행 "여섯", yaml의 `intent.detail.leverage` 줄, 변경 메모)
  - 코드 요약에 적을 측정(NFR8.404·NFR12.401): 진입 전/후(Node 22·24, 참고 Node 26), `gantt` 청크 바이트, 남는 여유와 뒤 단위 몫 표, 머리 카드 높이 기준선과 새 높이, 1440·900px KPI 칸 폭과 보조 줄 자르기 없음, 새 시험 시간 합, 다섯 밖 페이즈 이름 확인 결과, 기대값 이동표
  - `aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md` CI 시간 행에 U39 푸시 시간을 더한다(실행 43784589617).
- 넣지 않는 것: `.DS_Store`, `aidlc/.aidlc-subagent-inflight`, `.aidlc-scratch/`, `aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md`(계정 정보가 있어 요청자에게 묻기 전에는 커밋하지 않음). 이 넷은 `.gitignore`에 없어 `git status`에 `??`로 뜬다. 막는 것은 절차뿐이다. `coverage/`·`test-results/`는 이미 git이 무시한다.
- 커밋은 경로를 하나씩 지정해 만든다. 폴더 단위로 담는 것은 이 단위의 기록 폴더 하나와 새 시험 폴더뿐이다. 커밋 직전에 두 가지를 대조한다. (1) `git diff --cached --name-only`에 넣지 않는 넷이 없다. (2) `git status --short`의 `??` 목록이 넣지 않는 넷뿐이다. 커밋 메시지는 `-m`으로 넘긴다(heredoc 쓰지 않음).
- 되돌리기는 infrastructure-specification.md 4절이다.

## 4. 비밀 값과 환경

새 비밀 값, 환경 변수, AWS 권한이 없다. GitHub Actions에는 지금처럼 AWS 자격 증명이 없다. 시험은 바깥 모델·네트워크를 부르지 않는다. e2e의 가짜 응답과 청크 붙잡기는 `page.route`로 그 페이지 안에서만 쓰고, 서버 설정을 바꾸지 않는다.
