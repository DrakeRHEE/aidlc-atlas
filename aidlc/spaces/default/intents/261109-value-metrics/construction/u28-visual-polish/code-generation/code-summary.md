# 코드 요약 — u28-visual-polish

> 방식: test-after(층마다 구현한 뒤, 같은 작업 단위 안에서 그 층의 시험을 쓰고 돌림). 범위 `classic`, 시험 전략 `Standard`.
> 이번 시도는 되돌아온 뒤 다시 승인된 계획으로 했다. 앞선 시도는 Step 2에서 멈췄다. 처음 고른 에이전트 조합(범주 21·26·30·32·34·36·38·40)에서 범주 40 라이트 `#cc5f21`이 `colorChartsStatusMedium`과 값이 같았기 때문이다. 요청자가 NFR 요구 Q2 A로 조합을 다시 골랐다(NFR3.282). Step 1의 편집은 그 시도 때 이미 작업 트리에 들어가 있었다. 이번에 계획과 맞는지 확인하고 명령을 다시 돌린 뒤 체크했다. 앞선 시도에서 색 코드는 쓰지 않았다.

## 1. 단계별로 만든 것

| Step | 내용 |
|---|---|
| 1 | `vitest.config.ts`: u28 include(server `server/**/*.test.ts`·`web/**/*.test.ts`, web `web/**/*.test.tsx`)와 PATH_TARGETS 신설 1곳(`src/web/app-shell/empty-states/empty-state-places.ts`, 95%, 소유 u28)을 확인했다. 설정 시험은 47 → 48로 바꾸고 U28 단위 실행 시험을 더했다. 다시 돌려 16/16 통과, U28 폴더는 "no tests"로 끝났다 |
| 2 | `colors.ts`: `TOKENS`에 8개 토큰을 더했다. 값은 설치된 테마에서 BR80.3 도우미로 읽었다. `ColorRange`에 `'agent'`를 더했고, `AGENT_COLORS`(`--atlas-g-agent-1..8`, NFR3.282 순서)는 `ALL_THEME_VALUES` 끝에 넣었다. `agentColor(index)`를 만들었고(0~7은 그 색, 그 밖은 중립), `modelAgentColor`와 함께 내부 `paletteColor` 하나를 쓴다. 기존 이름(`'model-agent'`·`MODEL_AGENT_COLORS`·`modelAgentColor`)은 그대로 두고 주석으로 "이제 모델만"이라고 적었다. `semantic-colors.css`에 라이트·다크 각 8줄을 더했다. visual-kit `index.ts`로 `agentColor`를 내보낸다. 세 가족 행은 바꾸지 않았다 |
| 3 | ΔE 도우미 `tests/u28-visual-polish/helpers/delta-e.ts`는 보안 설계 3절의 상수 그대로다. 새 시험은 `agent-colors.test.ts`(9)와 `meaning-colors.test.ts`(4)다. U10 `semantic-colors.test.ts`는 "한 토큰 한 범위"·대비 반복에 agent를 넣고, 겹침 시험을 plugin·agent 두 범위로 넓혔다(같은 모드, 비교 상대는 다른 모든 그래픽 값과 모델 9색) |
| 4 | `share-colors.ts`: `ShareSide`, `NAMED_COLORS_BY_SIDE {model: 9, agent: 8}`, `sideColor`를 더했다. `shareColorIndex`·`shareColors`는 `side` 인자를 받고, 기본값 `'model'`이면 결과가 지금과 같다. `charts/donut-slices.ts`의 `donutSlices(rows, total, side = 'model')`도 같은 개수·색 규칙을 쓴다. `ShareBars`·`CostShareDonut`은 `side`가 필수 prop이고, `CostPage`·`CostCharts`가 각 쪽을 넘긴다 |
| 5 | `tests/u28-visual-polish/web/share-colors.test.ts`(4)를 새로 썼다. 소유 폴더 `tests/u13-cost-report-charts/web/donut-slices.test.ts`에는 에이전트 쪽 시험 3개를 더했다. `share-bars-color.test.tsx`는 기대값을 옮겼다(아래 표) |
| 6 | `empty-state-places.ts`(순수): 열한 자리, 제목 규칙(`own`/`fallback`), 설명 키, 긍정 여부, `emptyStateContent`(모르는 id나 문구가 없으면 null)를 담았다. `empty-state-messages.ts`: ko·en 15키(새 제목 4 + 설명 11), 접두사 `u1.shell.empty.`, 기능 명세 3절 문구 그대로다 |
| 7 | `empty-state-places.test.ts`(5), `empty-state-messages.test.ts`(4): ko·en 쌍, 빈 값 없음, 접두사, 셸·visual-kit·모든 등록 화면 문구와 키 겹침 0을 확인한다 |
| 8 | `LazyEmptyState.tsx`(진입): 대체 줄(지금 문구 + 있던 행동 버튼과 옛 id), 자리마다 오류 경계, `lazyEmptyState(load)` 공장 함수. 적재기마다 "이미 적재됨" 캐시를 둔다(코드 리뷰 Minor 반영). 성공한 뒤의 마운트는 첫 렌더에 바로 부품을 그리고 `import()`를 다시 하지 않는다. 실패는 캐시하지 않아 다음 마운트에 다시 시도한다. `EmptyStates.tsx`(지연)는 `EmptyStateKit`을 파일에서 바로 가져오고 `useShell().lang`으로 문구를 고른다. visual-kit `index.ts`에서 `EmptyStateKit` **값** 재내보내기를 빼고 타입만 남겼다. 화면 10개 파일의 열한 자리를 `LazyEmptyState`로 바꾸었고, 감싸는 test id는 그대로 두었다 |
| 9 | `lazy-empty-state.test.tsx`(8 — 코드 리뷰 뒤 2개 추가: 언마운트 직후 적재가 끝나도 React 경고·오류·상태 갱신 없음, 성공 뒤 다음 마운트는 첫 렌더에 부품이고 새 적재 없음), `empty-places.test.tsx`(4). 기대값을 옮긴 시험은 아래 표에 있다 |
| 10 | `vite.config.ts`에 그룹 `empty-states`(파일 4개, 우선순위 −2)를 더했다. `check-bundle.mjs`·`.d.mts`에 `EMPTY_STATES_CHUNK`·`EMPTY_STATES_LIMIT_BYTES = 4_096`을 더하고 `CHART_CHUNKS`에 올렸다. `check-bundle-empty.test.ts`(3)를 새로 썼다 |
| 11 | `tests/e2e/u28-visual-polish/visual-polish.spec.ts`(5): 비용 도넛·막대, 사람 화면 세 자리, 조직 탐색 첫 화면, 여덟 표(각각 axe 라이트·다크), 묶음 적재 차단. `watchProblems`를 쓰고 `channel: 'chromium'`에서 돈다. 측정은 부품이 나타난 뒤에 한다. U19 e2e 기대값을 옮겼다 |
| 12 | 단위 한정 명령, `lint`, `typecheck`, `verify`를 끝까지 돌렸다(5절) |

## 2. 결정과 편차

1. **지연 적재 방식(편차)**: 설계는 `useState(() => lazy(load))` + `Suspense`였다. 그런데 이 방식에서는 화면의 첫 렌더가 지연 부품에서 멈춘다(suspend). 묶음이 오면 React가 그 렌더를 버리고 뿌리부터 다시 시작해서, 화면 쪽 `useState` 초기화가 두 번 돈다. 그 결과 기존 U21 시험("폭 질의를 마운트 때 한 번만 읽는다", `shell-width.test.tsx`)이 2회로 실패했다. `useDeferredValue`로 미루는 방법도 해 봤지만 33회로 더 나빠져 버렸다. 그래서 **이펙트에서 `import()`를 시작하고, 받은 부품을 state에 두는 방식**으로 바꿨다. 지킨 동작은 이렇다: 적재 전과 실패 때는 대체 줄이 보이고, 오류 경계는 자리마다 하나이며, 재시도 버튼은 없고, `import()` 경로는 하나다. 기존 U21 시험은 고치지 않았고, 원인을 코드에서 없앴다.
   - **코드 리뷰 Minor 반영 — 적재 캐시**: 처음 방식은 묶음이 이미 와 있어도 마운트마다 대체 줄 → 부품으로 바뀌었다(탭·필터를 바꿔 빈 상태가 다시 나타날 때마다). 그래서 적재기마다 모듈 수준 "이미 적재됨" 캐시를 두었다. 성공한 뒤 마운트하면 `useState`가 캐시에서 시작해 첫 렌더에 부품을 그리고 `import()`를 다시 하지 않는다. 실패는 캐시하지 않으므로, 실패 뒤의 다음 마운트는 다시 시도한다. U21 `shell-width` 시험은 그대로이고 녹색이다. 캐시를 더해도 진입은 709,233B로 709,250B 안이라 캐시를 남겼다.
   - 실패 뒤 다시 시도한다는 보장은 적재기 수준의 것이다. 브라우저가 실패한 `import()` URL을 스스로 기억하는지는 이 보장 밖이다(e2e는 막힌 묶음에서 대체 줄이 남는지만 확인한다).
2. 시험에서 가짜 적재기를 넘길 수 있도록 `lazyEmptyState(load)`를 내보냈다(U24 `lazyPlace` 모양).
3. `EmptyPlaceId` 타입은 `empty-state-places.ts`에 두고 진입 파일에서는 `import type`으로만 가져온다. 실행 코드가 진입에 들어오지 않는 것은 빌드 확인과 묶음 시험으로 확인했다.
4. test id가 없던 다섯 자리에는 감싸는 id를 새로 붙였다: `people-suggestions-empty`, `people-list-empty`, `settings-sources-empty`, `u9-list-empty`, `u5-table-empty`. 원래 있던 id(`people-unresolved-empty`, `explorer-no-selection`, `explorer-detail-panel-empty`, `u3-intent-empty`, `u4-feed-empty`, `u4-search-empty`, `space-empty`)는 그대로 두었다. 대체 줄의 [필터 지우기]도 `u3-intent-clear`를 유지한다.
5. 대체 줄은 성능 설계대로 모든 자리에서 `Box textAlign="center"`다. 피드·결정 찾기·탐색·추적처럼 전에 왼쪽 정렬이던 자리도 가운데 정렬이 되어, 바뀔 부품과 같은 정렬이다.
6. 비용 색 함수(`shareColors`·`donutSlices`)는 `side`의 기본값이 `'model'`이라 기존 호출의 결과가 같다. 부품 prop은 필수로 해서, 에이전트 쪽에 쪽 값을 빠뜨리는 실수를 타입 검사가 막는다.
7. e2e의 "설정 출처" 빈 상태는 임시 작업 공간 대신 `page.route`로 응답을 치환해 만들었다. 출처 0개 상태를 만들려면 앱 데이터 폴더에 써야 하기 때문이다. 쓰기는 없고 값은 모두 지어냈다.
8. **진입 묶음 몫**: 첫 구현은 709,213B였고, 코드 리뷰 뒤 적재 캐시를 더해 **709,233B**가 됐다. U28 몫(708,881B)보다 352B 많아서, 허용된 대로 **U25가 덜 쓴 369B를 썼다**(한도 709,250B, 남은 여유 17B). 첫 구현 때 쓰지 않는 속성 하나(`data-empty-place`)를 빼서 11B를 줄였다. 열한 자리는 하나도 빼지 않았다. U29 몫 +200B와 전체 한도 709,610B에는 손대지 않았다.
9. 작업 과정 메모: 토큰 값을 읽는 데 `npx tsx`를 한 번 썼는데, 이때 tsx가 npx 캐시에 받아졌다(프로젝트·`package.json` 변경 없음, 그 뒤로는 node 내장 타입 제거를 썼다). verify 출력은 기록 폴더 안 임시 로그로 보냈다가, 읽은 뒤 지웠다.

## 3. 실측

| 항목 | 값 | 기준 |
|---|---|---|
| 진입 묶음(gzip) | **709,233B** (직전 708,281B보다 +952B; 캐시를 넣기 전 709,213B) | 몫 708,881B는 넘음 → U25 369B를 써서 709,250B 이하, 한도 709,610B |
| `empty-states` 경로 | **1,936B** (파일 1개 — EmptyStateKit + 자리 표 + 문구 + EmptyStates) | 4,096B |
| `explorer-panel` 경로 | **2,785B** (직전 2,762B) | 30,720B |
| 에이전트 색 대비(최소) | 라이트 **3.0099**(Categorical34), 다크 **3.7279**(Categorical32) | 3.0 |
| (b) 모델 9색과 ΔE 최소 | 라이트 11.9087, 다크 **10.7609**(Categorical32 ↔ Categorical17) | 10 |
| (c) 8색끼리 ΔE 최소 | 라이트 **20.7084**(36 ↔ 34), 다크 24.3154(Yellow900 ↔ Yellow500) | 10 |
| (d) 모든 `SEMANTIC_COLORS` 그래픽 값과 ΔE 최소 | 라이트 **10.8811**(36 ↔ phase.ideation), 다크 11.3780 | 10 |
| (e) 값 겹침(같은 모드·다른 모드, 그래픽·글자) | **0** | 0 |
| `empty-state-places.ts` 줄 커버리지 | **100%** (U28 단위 실행; `empty-states/` 폴더 전체도 줄 100%) | 95% |
| `donut-slices.ts`(소유 u13) 줄 커버리지 | 100% (U13 단위 실행) | 95% |
| 전체 줄 커버리지 | 96.99% | 80% |

위 수치는 설계 단계에서 잰 값(대비 ≥ 3.0099/3.7279, 모델 ≥ 10.7609, 서로 ≥ 20.7084, 의미 색 ≥ 10.8811, 겹침 0)과 같다. 8개 토큰의 설치 값은 `colors.ts`에 적은 값과 같다(BR80.3 시험과 agent 시험 둘 다 확인).

## 4. 기존 시험 기대값 이동표

| 파일 | 바뀐 것과 이유 | 단언 수 (전 → 후) |
|---|---|---|
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 경로 기준이 47 → 48곳이 됐다(empty-state-places.ts 신설). U28 단위 실행 시험 1개를 더했다 | 해당 시험 3 → 3, 새 시험 +7 |
| `tests/u10-visual-kit/server/semantic-colors.test.ts` | "한 토큰 한 범위"에 agent 범위를 넣었다. 겹침 시험은 plugin 하나만 보던 것을 plugin·agent 두 범위로 넓혔다(모든 범위로 넓히지 않은 것은 모델 4번 다크 겹침이 범위 밖이기 때문). 대비 반복에도 agent를 넣었다 | 3 → 3 / 3 → 20 / 3 → 3 |
| `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` | `CHART_CHUNKS`에 empty-states가 들어와서 가짜 빌드에도 그 묶음을 넣고, 경로 줄 단언 하나를 더했다 | 9 → 10, (b) 2 → 2 |
| `tests/u13-cost-report-charts/web/donut-slices.test.ts` | import 줄만 바꿨다(기존 6개 시험 그대로). 에이전트 쪽 시험 3개를 더했다 | 기존 유지, +3 시험 |
| `tests/u14-polish-fixes/web/share-bars-color.test.tsx` | `ShareBars`에 필수 `side` prop이 생겼다. 에이전트 표의 막대가 `--atlas-g-agent-*`인지 보는 단언을 더했다 | 2 → 2, 2 → 2, 4 → 5 |
| `tests/u4-decisions-time/web/search-slots.test.tsx` | 빈 결과가 부품이 됐다. 감싸는 id 안의 `empty-state-title`(지금 문구 그대로)을 기다려 확인한다. 전에는 묶음이 오기 전 글자를 읽어서 시점에 따라 결과가 달라졌다. 코드 리뷰 뒤 새 한 줄 설명(`empty-state-description`)을 확인하는 단언을 더했다 | 1 → 2 |
| `tests/u3-hierarchy-people/web/details.test.tsx` | 같은 이유로 `space-empty` 안의 `empty-state-title`을 확인한다 | 1 → 1 |
| `tests/u3-hierarchy-people/web/intent-filters.test.tsx` | [필터 지우기]가 부품의 `empty-state-action`으로 옮겨 갔다(BR263.4). 대체 줄에서는 `u3-intent-clear`가 남는다 | 3 → 3 |
| `tests/e2e/u19-explorer-master-detail/explorer.spec.ts` | 첫 화면 안내가 부품이 됐다. 두 곳 모두 감싸는 id 안의 `empty-state`가 보이는지 확인하고, axe는 그 뒤에 잰다 | 1 → 1, 1 → 1 |

계획에 적혀 있었지만 바꾸지 않은 시험이 둘 있다. `tests/u3-hierarchy-people/web/people.test.tsx`(빈 상태 단언 없음)와 `tests/u19-explorer-master-detail/web/explorer-master-detail.test.tsx`(감싸는 id만 `toBeTruthy`로 확인하므로 그대로 맞음)다. `tests/u21-polish-spread/web/shell-width.test.tsx`는 바꾸지 않고 코드 쪽에서 원인을 없앴다(2절 1).

## 5. 검증 결과

| 명령 | 결과 |
|---|---|
| `npx vitest run --project server tests/u28-visual-polish` | 6 파일 / 29 통과 |
| `npx vitest run --project web tests/u28-visual-polish` | 2 파일 / 10 통과(코드 리뷰 반영 뒤 12) |
| U10·U13·U14 묶음(안내서 셋째 줄) | 5 파일 / 41 통과 |
| U3·U19·U4 묶음(안내서 넷째 줄) | 5 파일 / 38 통과 |
| `npx playwright test tests/e2e/u28-visual-polish tests/e2e/u19-explorer-master-detail/explorer.spec.ts` | 14 통과 |
| `npm run lint` | 통과(ESLint + Prettier) |
| `npm run typecheck` | 통과 |
| `npm run verify` | **exit 0** — 단위·통합 357 파일 / 2,196 통과, e2e 161 통과, check:bundle 통과. 시간 제한 시험 실패 없음(코드 리뷰 반영 전에 돌린 것 — 반영 뒤 전체 verify는 체크포인트가 돌린다) |
| 코드 리뷰 반영 뒤 `npx vitest run --project web tests/u28-visual-polish tests/u21-polish-spread/web/shell-width.test.tsx` | 3 파일 / 16 통과(U28 12 + shell-width 4) |
| 코드 리뷰 반영 뒤 `npx vitest run --project server tests/u28-visual-polish` | 6 파일 / 29 통과 |
| 코드 리뷰 반영 뒤 `npx vitest run tests/u4-decisions-time/web/search-slots.test.tsx` | 1 파일 / 6 통과 |
| 코드 리뷰 반영 뒤 `npx playwright test tests/e2e/u28-visual-polish` | 5 통과 |
| 코드 리뷰 반영 뒤 `npm run lint`·`npm run typecheck`·`npm run build` + `node scripts/check-bundle.mjs` | 모두 통과, 진입 709,233B |

## 6. 범위 밖 목록 확인 (functional-spec.md 5절 — 이 단위는 고치지 않음)

- 그래프 사람 레인 8색(`GraphParts.tsx`, `#c33d69` = phase.inception 라이트): 바꾸지 않았다. AC9.1.1 시험의 허용 목록 1번이다.
- 설정 스위치 배경(`u2.css` `#2ea597` = phase.construction 라이트): 바꾸지 않았다. 허용 목록 2번이다.
- 에이전트 색 ↔ 고정 의미 색 근접: 해소됐다(최소 10.88). 미룬 항목으로 옮기지 않는다.
- 모델 4번 다크 `#f89256` = 상태 Medium 다크: 바꾸지 않았다. 넓힌 U10 겹침 시험은 plugin·agent 범위만 본다.
- 인텐트 목록의 "쪽 범위 밖"(`u3-intent-beyond`): 바꾸지 않았다.
- 보고 품질 탭 세 계열, 비용 막대 색(`format.ts`), 화면 틀 색: 바꾸지 않았다.
- 나머지 빈 상태 약 27곳: 바꾸지 않았다(다음 후보).
- Build and Test가 이 목록을 미룬 항목(deferred-backlog)으로 옮긴다(BR261.3).

## Assumptions & Open Questions

- 진입 묶음의 남은 여유는 17B(709,250B 기준)다. U29(+200B)는 원래 자기 몫 안에서 움직이면 된다.
