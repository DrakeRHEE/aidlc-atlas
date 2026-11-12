# 코드 요약 — u37-style-foundation

> 입력: 승인된 `code-generation-plan.md`(Testing Contract test-after)와 `unit-test-instructions.md`, 기능 설계(`functional-spec.md`·`rules.md`·`frontend-components.md`), NFR 요구·설계, 인프라 설계, 검토 지적(`construction/nfr-design/memory.md`, `construction/infrastructure-design/memory.md`).
> 커밋·푸시는 하지 않았다. 단위 체크포인트 뒤 `cicd-pipeline.md` 3절대로 한다.

## 1. 결정

| 결정 | 내용 | 근거 |
|---|---|---|
| 토큰 두 파일 | `tokens.css`(진입, `main.tsx`에서 semantic-colors.css 바로 뒤)와 `tokens.ts`(시험만 읽음). 표 객체 안에 `id: 'atlas-token-table-v1'`. 금지 문자열 2개 | BR371.1·371.2, NFR8.373 |
| 판정 함수 | `style-rules.ts`: `checkCss`·`checkSource`·`checkFile`이 `Finding[]`를 돌려준다. 주석을 같은 길이의 빈칸으로 바꾸고(줄 유지), TS는 문자열·템플릿·정규식 글자를 따로 읽는다. 인라인 style은 `style={{}}`, 조건식 안의 객체, `style={이름}`, `CSSProperties` 상수를 본다 | BR372.1·373.1·374.1·375.2·375.3, LC4 |
| 그래프 지연 분리 | `LazyDecisionGraph.tsx`(U30 `LazyPlace`), 그룹 `decision-graph`(priority −2), 그래프 CSS를 `graph/graph.css`로 옮김. 공용 툴팁 `.u4-gantt-tooltip`은 u4.css에 남김 | 성능 설계 1절, NFR8.372 |
| 색 변수 | `STYLE_THEME_VALUES`(shell 7, tooltip 3, 그림 중립 5, 데이터 중립 2, 사람 레인 8, 초점 링·시연 강조)를 `ALL_THEME_VALUES` 뒤에 둔다. 두 모드 값이 같은 14개는 `:root`에만 있다 | BR374.1 |
| 초점 링 | `--atlas-focus-ring` = `colorBorderItemFocused` `#006ce0`/`#42b4ff`. visual-kit 시간 초점(라이트 값 같음)과 u7 패널 제목 초점(`#0972d3` → `#006ce0`)이 함께 쓴다 | FD 4절 "초점·강조" |
| 시간 툴팁 | visual-kit 시간 툴팁은 두 모드 모두 어두운 칩이었으므로 값을 바꾸지 않으려고 shell 변수(`--atlas-shell-bg`·`-text`)를 쓴다. `--atlas-tooltip-*`는 U4 툴팁(라이트·다크)에만 쓴다 | 겉모양 유지 |
| 품질 탭 | 리뷰 = `--atlas-g-data-neutral`, NOT-READY = `delta.bad` 그래픽, 지적 = `verdict.unverified` 그래픽(status low, 주의). 테마별 표가 없어져 `useShell` 가져오기가 빠졌다 | BR374.4 |
| 내보내기 흰 바탕 | `theme-values.ts`의 `EXPORT_BACKGROUND`. render.ts는 지연 청크다 | FD 4절 |
| 이모지 → 아이콘 | 상태 의미 세 개(`trace.deferred`·`verdict.unverified` → `status-pending`, `trace.unit-not-found` → `status-warning`)는 glyph를 null로 두고 `icon`을 갖는다. `StatusBadge`가 글리프 자리에 작은 `Icon`(aria-hidden)을 그린다. 읽기 문제 배지는 `icon` 속성으로 경고 아이콘을 받는다. `AdoptionBadge`는 `ADOPTION_ICONS`로 version-diff에 경고 아이콘을 그린다 | BR375.3, Q4 A·Q5 A |
| 히어로 숫자 | display 32/40 → 컨테이너 폭 211px 이하에서 metric 24/30. W(32) = 212(28px 실측 184.06을 비례), 바닥 `min-inline-size` = W(24) 159px. 단위는 body·normal | BR373.3 |
| 컨테이너 간격 | React 19에서 Cloudscape SpaceBetween은 프래그먼트를 펼치지 않는다(`flattenChildren`). 비용 화면(`hasCost` 묶음)과 사람 화면(`view` 묶음)의 프래그먼트를 `SpaceBetween size="l"`로 바꿨다. e2e로 20px를 확인했다 | BR372.4 |
| 그래프 글자 | `SMALL_TEXT_PX = 12`(축 눈금·레인 이름·레인 요약). 점 안 글자는 U41 몫 | FD 3.3 |

## 2. 측정 (진입 묶음, gzip level 9)

| 시점 | 로컬 Node 26 | Node 22 | 한도 대비 여유(Node 22) |
|---|---|---|---|
| 전(U30 뒤, 바뀌지 않은 트리) | 708,412B | 708,993B | 617B |
| 그래프 분리 뒤 | 700,580B (−7,832) | 701,071B (−7,922) | 8,539B |
| 후(토큰·색·값 교체까지) | 701,283B (+703) | 701,788B (+717) | 7,822B |

- 판정: Node 22 701,788B ≤ 709,393B(목표 = 전 + 400B)라 목표 안이다. 전보다 −7,205B다. 한도(709,610B)는 바꾸지 않았다.
- 분리 뒤에서 후까지 늘어난 양(+717B)은 기능 설계 추정 +450~600B보다 조금 크다. 그래프 분리가 이를 덮는다.
- `decision-graph` 경로: 분리 직후 9,266B/9,279B(Node 26/22), 후 9,270B/9,289B(2파일: JS·CSS), 한도 30,720B. 정적 도달 없음.

| 다른 청크 경로 | 전(Node 22) | 후(Node 22, export는 Node 26 괄호) |
|---|---|---|
| export path(report-export + render) | 130.8 KB | 132.7 KB (131.5 KB). render가 theme-values.ts를 가져와 +1.8 KB. 한도 150 KB |
| cost-charts | 50,937 | 로컬 50,833 |
| report-charts | 8,452 | 로컬 8,476 |
| explorer-panel | 2,770 | 로컬 2,802 |
| governance-plugins | 15,429 | 로컬 15,463 |
| plugin-spread | 560 | 로컬 560 |
| value-insights | 7,356 | 로컬 7,322 |
| delta-chip | 915 | 로컬 912 |
| empty-states | 1,957 | 로컬 1,937 |

## 3. 색 실측값과 고정 최솟값

굳힌 hex로 다시 쟀고(U28 ΔE 도우미 CIE76, U5 `contrastRatio`), 소수 넷째(대비)·셋째(ΔE) 자리에서 내림한 값을 시험 기대값으로 고정했다. 기준 3:1·ΔE 10 위의 실측 최소이고, 기준을 낮춘 값이 아니다.

| 항목 | 실측 | 고정 최솟값 |
|---|---|---|
| 사람 레인 대비 라이트(Blue1300 `#529ccb`) | 3.010099 | 3.0100 |
| 사람 레인 대비 다크 | 3.732413 | 3.7324 |
| 사람 레인 8색끼리 ΔE | 16.622948 | 16.622 (NFR 문서의 16.623은 올림 값) |
| 플러그인과 ΔE | 23.011859 | 23.011 (NFR 문서의 23.012는 올림 값) |
| 의미 색과 ΔE(person-6 ↔ phase.inception 라이트) | 10.079248 | 10.079 |
| 모델 4번 대비 | 7.042 / 8.696 | ≥ 3 |
| 모델 4번 ΔE: 다른 모델 / 에이전트 / 사람 / 의미 색 | 23.615 / 10.840 / 11.504 / 10.766 | ≥ 10 |
| 모델 4번 다크 ↔ 상태 medium 다크 | 11.514 | ≥ 10 (충돌 해소) |
| 데이터 중립 대비 | 9.444 / 8.229 | ≥ 3 |
| 데이터 중립 ↔ 의미 색 최소 ΔE | 15.041 | ≥ 10 |
| shell 글자 / 경고 글자 / 스위치(on) on `#0f141a` | 18.497 / 12.934 / 9.903 | 4.5 / 4.5 / 3 |
| 스위치 ↔ 컨스트럭션 ΔE | 47.28 / 53.75 | ≥ 10 |
| 사람 레인 2 ↔ 인셉션 ΔE | 101.55 / 88.11 | ≥ 10 |

## 4. 시험

- 단위 한정: `npx vitest run --project server tests/u37-style-foundation` 8파일 48개, `npx vitest run --project web tests/u37-style-foundation` 2파일 12개, 모두 통과. e2e `npx playwright test tests/e2e/u37-style-foundation` 4개 통과.
- 경로 커버리지(`npx vitest run --coverage tests/u37-style-foundation`): `tokens.ts` 줄 100%(10/10), `style-rules.ts` 줄 100%(281/281), 구문 99.42%, 분기 97.19%. 단위 한정 실행이라 전역 80%는 13.43%로 미달로 나온다. 안내대로 시험 실패가 아니다.
- 회귀: 기준선 표의 단위 폴더 실행 104파일 617개 통과, 그래프 관련 e2e(u4·u11·u27·u7) 28개는 고치지 않고 통과. 시연 강조 3초 창과 청크 로딩이 겹치는 u7 시연 3장면 e2e도 녹색이다.
- `npm run lint` 통과(ESLint 경계 메시지 41개 그대로).
- `npm run verify`: 끝까지 통과(마지막 단계 check:bundle까지 실행됨). 단위·통합 372파일 2,302개(기준선 362파일 2,242개, +60), 줄 97.05%(기준선 96.98%), e2e 165개(기준선 161개, +4). PATH_TARGETS 53곳 모두 95% 이상.

새 시험 파일: `server/tokens.test.ts`(5), `kebab.test.ts`(4), `style-rules.test.ts`(18), `static-styles.test.ts`(3), `helper-imports.test.ts`(2), `person-colors.test.ts`(7), `new-colors.test.ts`(6), `check-bundle-graph.test.ts`(3), `web/lazy-decision-graph.test.tsx`(6), `web/icons.test.tsx`(6), e2e `spacing.spec.ts`(4).

## 5. 기준선 단언 수 전/후 (`grep -o 'expect(' <파일> | wc -l`)

| 시험 파일 | 전 | 후 | 바뀐 기대값과 이유 |
|---|---|---|---|
| u10 vitest-config | 84 | 84 | PATH_TARGETS 51 → 53 |
| u10 semantic-colors | 37 | 37 | 모델 4번 토큰 10 → 45. 겹침 범위에 person·model-4 추가. CSS 블록 비교에 STYLE 변수(두 모드 같은 값은 :root만). 글리프 없는 의미에 아이콘 셋 추가 |
| u10 status-badge | 14 | 14 | 바뀌지 않음(✕ 글리프 시험만 있음) |
| u28 meaning-colors | 17 | 17 | 허용 목록 2 → 0. 반복 단언 4개(`expect(` 기준)를 대체 단언 4개로: 옛 값 `#c33d69`·`#2ea597`이 화면 파일에 없음 2, 둘이 여전히 의미 색임 2. 가짜 위반 목록에 GraphParts `#c33d69` 추가 |
| u28 check-bundle-theme-values | 18 | 18 | 금지 문자열 1 → 2. theme-values를 가져오는 소스 0 → render.ts 1(지연 export 경로, FD 4절) |
| u28 agent-colors (표 밖) | 24 | 24 | 모델 4번 토큰 10 → 45 |
| u13 check-bundle-charts | 17 | 17 | 가짜 매니페스트에 decision-graph 청크 추가 |
| u14 settings-menu | 21 | 21 | "▶ 시연 시작" → "시연 시작" |
| u14 parts (표 밖) | 27 | 27 | reduced-motion 블록의 `animation: none` 대신 "visual-kit.css 규칙에 animation·@keyframes·transition 없음"(깜빡임 자체를 지움) |
| u14 kind-badge | 14 | 14 | 바뀌지 않음(PointDetail을 직접 그림) |
| u16 format | 30 | 30 | 요약 글에서 ⚠ 제거 |
| u16 plugins-tabs (표 밖) | 44 | 45 | 배지 글자 "⚠ 버전 다름" → " 버전 다름", 경고 아이콘(svg) 존재 단언 1 추가 |
| u16 project-cell (표 밖) | 10 | 10 | ⚠ 제거 |
| u18 metric-card | 40 | 40 | 히어로 28/24/20 → display/metric 두 단계(211px), 바닥 133 → 159, 단위 0.6em → body, 칩 앞 6px → xxs |
| u18 card-replacements (표 밖) | 24 | 24 | ⚠ 제거 |
| u12 demo-start | 10 | 10 | ▶ 문구 |
| u12 onboarding-card | 16 | 16 | 바뀌지 않음(가짜 슬롯 글자) |
| u19 guide-running | 37 | 37 | ▶ 문구 |
| u7 guide / i18n / role | 45 / 9 / 22 | 45 / 9 / 22 | ▶ 문구 |
| u7 scenes | 17 | 17 | 바뀌지 않음(선택자 문자열만) |
| u4 detail | 26 | 26 | 첫 그래프 점 수 단언을 `waitFor`로(지연 청크) |
| u4 graph, u11 graph-a11y, graph-zoom, u27 graph-labels | 22, 22, 26, 37 | 같음 | 바뀌지 않음(그래프를 직접 그림) |
| u9 trace-tab | 22 | 23 | "⚠ 읽기 문제 3" → "읽기 문제 3", 배지의 경고 아이콘 존재 단언 1 추가 |
| u9 status-meaning | 24 | 24 | 바뀌지 않음 |
| u20 not-yet-surfaces (표 밖) | 22 | 22 | ⚠ 제거 |
| u6 slots (표 밖) | 19 | 19 | ⚠ 제거 |
| u5 format (표 밖) | 34 | 35 | `BAR_COLORS`가 테마별 hex에서 var() 한 쌍으로 바뀜. var() 값 단언 1 추가, 3:1은 theme-values의 데이터 중립·바탕 값으로 계속 확인 |
| u25 static-check (표 밖) | 6 | 6 | 색 정규식이 `var(--atlas-space-*/font-*)`(색 아님)를 빼도록 좁힘 |
| e2e u4 decisions / u11 detail-tabs / graph-zoom / u27 feed-graph | 45 / 40 / 6 / 48 | 같음 | 바뀌지 않음(Playwright 찾기가 이미 기다림) |
| e2e u7 demo | 37 | 37 | ▶ 문구 |
| e2e u14 polish | 42 | 42 | ▶ 문구 |
| e2e u16 adoption (표 밖) | 38 | 38 | ⚠ 제거 |
| e2e u6 governance (표 밖) | 52 | 52 | ⚠ 제거 |
| e2e u21 spread-polish (표 밖) | 24 | 24 | ▶ 문구 |
| e2e u18 dashboard (표 밖) | 44 | 44 | 값 글자 크기 {28,24,20} → {32,24}. 경계 탐침 400/185/158/133 → 400/212/211/133(32/32/24/24) |
| e2e u25 report-chips (표 밖) | 34 | 34 | 숫자–칩 간격 6px → 4px(xxs, BR372.3) |

## 6. Step 1의 그래프 시험 목록

- 그래프를 직접 그림: `tests/u4-decisions-time/web/graph.test.tsx`, `tests/u11-intent-detail/web/graph-a11y.test.tsx`, `graph-zoom.test.tsx`, `tests/u27-feed-graph/web/graph-labels.test.tsx`, `tests/u14-polish-fixes/web/kind-badge.test.tsx`(PointDetail).
- 등록 자리를 거침: `tests/u4-decisions-time/web/detail.test.tsx`(1곳 `waitFor`), e2e `u4-decisions-time/decisions`, `u11-intent-detail/detail-tabs`·`graph-zoom`, `u27-feed-graph/feed-graph`, `u7-demo/demo`(모두 그대로 통과).
- 선택자 문자열만: `tests/u7-demo/web/scenes.test.ts`, `tests/u11-intent-detail/server/demo-first-a.test.ts`.

## 7. 범위 밖 목록 (deferred-backlog 후보)

- 이미 있던 값 겹침 둘: `trace.in-progress` 글자 `#006ce0`/`#42b4ff` = 상호작용 파랑(초점 링도 같은 값), `#0f141a`가 모드를 가로질러 본문 글자 라이트 = 배지 고정 글자 다크.
- 점 안 글자(7·9·11px, U41). 다크에서 밝은 사람 레인 색 위의 흰 글자도 U41이 함께 본다.
- 알약 모양 조작 요소(U39), 절감 카드 display-l(U39).
- 기능 설계의 둥근 모서리와 AC5.1.5·AC5.2.5·AC5.3.1 캡처 표 확인은 Build and Test 몫이다.
- 외부 코드 리뷰 3장 항목(팀 관행 Q10 A)은 손대지 않았다.

## 8. 편차

1. **기능 설계 목록 밖 인라인 값 한 곳.** 판정 함수가 `u9-traceability/TraceTree.tsx`의 들여쓰기 `${(level - 1) * 20}px`를 찾았다. `calc(var(--atlas-space-l) * n)`으로 바꿨고 값(20px 단위)은 같다.
2. **설정 버튼 아이콘.** Cloudscape `ButtonDropdown`의 `iconName`은 아이콘 전용 변형에만 적용된다. 그래서 글자 "설정"을 지키려고 버튼 안에 `<Icon name="settings" />`를 두었다. 상단 시연 버튼은 기본 HTML 버튼이라 `<Icon name="caret-right-filled" />`를 앞에 두었고, 첫 화면 안내 버튼은 계획대로 `iconName`을 쓴다(시연 중에는 아이콘 없음).
3. **줄 높이.** 배지·칩의 `line-height: 20px`(높이 20px, BR375.1)와 간트 끝 글자 20px(막대 높이)는 레이아웃 높이라 그대로 두었다. 히트맵 칸의 줄 높이도 칸 높이 그대로다. 정적 시험은 줄 높이를 보지 않는다.
4. **추가된 단언과 시험.** 계획 밖으로 `web/icons.test.tsx`(6), U9 trace-tab·U16 plugins-tabs의 아이콘 존재 단언 각 1, U5 format 1을 더했다. 기호가 아이콘으로 옮겨 간 뒤에도 그 뜻을 계속 확인하려는 것이다.
5. **U28 theme-values 가져오기 단언.** render.ts가 `EXPORT_BACKGROUND`를 가져오므로 "가져오는 소스 0개"가 "render.ts 하나"가 됐다(FD 4절대로). 이 때문에 export 경로가 약 1.8 KB 늘었다. 한도 150 KB 안이다.
6. **U25 정적 시험 정규식.** 토큰 변수가 색으로 잘못 걸려서 색 정규식에서 `--atlas-space-*`·`--atlas-font-*`를 뺐다. 색 변수는 계속 잡는다.
7. **작업 중 규칙 위반 둘.** (a) `DecisionGraph.tsx`의 값 교체 한 번을 편집 도구가 아니라 `node -e`로 썼다. 결과 차이는 사람이 읽고 확인했다. (b) `npm run verify` 한 번을 출력 파일로 보냈다가 곧 멈추고 그 파일(`verify.err`)을 지운 뒤 다시 돌렸다.
8. **실측 도구.** 기준선 e2e(`npm run test:e2e`)를 돌릴 때 Playwright가 `test-results/`를 비우면서 git이 무시하던 `test-results/u37-palette/pick.ts`·`pick2.ts`가 지워졌다. 색 값은 시험 안에서 U28 도우미로 다시 쟀다(3절).
