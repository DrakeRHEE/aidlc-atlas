# 성능 설계 — u28-visual-polish

> 입력: `construction/u28-visual-polish/nfr-requirements/performance-requirements.md`(NFR1.281·NFR6.281), `security-requirements.md`(NFR10.281·NFR11.281), `construction/u28-visual-polish/functional-design/{functional-spec,rules}.md`(BR262·BR263.3), 기존 코드(`src/web/app-shell/visual/{index.ts,EmptyStateKit.tsx,colors.ts,semantic-colors.css}`, `src/web/u5-cost/{share-colors.ts,charts/donut-slices.ts}`, `vite.config.ts`, `scripts/check-bundle.mjs`), 실측 진입 708,281B.

## 1. 빈 상태 지연 묶음 `empty-states` (NFR1.281·NFR10.281, BR263.3)

| 자리 | 파일(가칭) | 묶음 | 하는 일 |
|---|---|---|---|
| 지연 경계 | `src/web/app-shell/empty-states/LazyEmptyState.tsx` | 진입 | 자리 id·대체 문구·행동을 받아 `React.lazy(() => import('./EmptyStates.tsx'))`를 `Suspense`(fallback = 대체 줄)와 **자리마다 하나의 오류 경계**(실패 = 대체 줄) 안에서 그린다 |
| 대체 줄 | 같은 파일 안 작은 부품 | 진입 | 지금 화면과 같은 모양의 한 줄(`Box textAlign="center"`) + 그 자리에 있던 행동 버튼 — 묶음이 오기 전·실패 시 |
| 지연 부품 | `src/web/app-shell/empty-states/EmptyStates.tsx` | `empty-states` | 자리 id로 표를 찾아 `EmptyStateKit`(직접 파일 가져옴)으로 그림, 문구는 묶음 쪽 표에서 화면 언어(`useShell().lang`)로 고름 |
| 자리 표(순수) | `src/web/app-shell/empty-states/empty-state-places.ts` | `empty-states` | 열한 자리 id → 제목(새 키 또는 "대체 문구를 제목으로")·설명 키·긍정 여부 — PATH_TARGETS 신설(소유 u28, 실측 100%) |
| 문구 표 | `src/web/app-shell/empty-states/empty-state-messages.ts` | `empty-states` | ko·en, 키 접두사 `u1.shell.empty.<자리>.title|description`(app-shell 접두사 — 기능 설계 4절의 "화면 접두사"를 지연 부품이 app-shell에 있어서 app-shell 접두사로 확정) |

- 대체 줄은 지금 빈 문구 그대로라 묶음이 늦게 와도 화면이 기다리지 않고, 묶음이 오면 같은 자리(감싸는 test id 안)에서 부품으로 바뀐다. 높이가 몇 줄 늘 뿐 다른 요소는 움직이지 않는다(빈 표 안).
- 지연 경계는 **마운트마다** `useState(() => lazy(loadEmptyStates))`로 lazy 부품을 만든다(NFR 설계 검토 — `React.lazy`는 실패한 import를 기억하므로 모듈에 하나만 두면 첫 실패 뒤 새로 고칠 때까지 열한 자리가 모두 대체 줄에 머문다; U24 `boundary.tsx`·U25 `HeroSlot.tsx`의 모양). `import()` 경로가 하나라 브라우저 모듈 캐시 덕에 묶음은 여전히 한 번만 받는다. 실패하면 그 자리의 오류 경계가 대체 줄을 두고, 다음 마운트(다른 화면에 갔다 오기 등)에 새 lazy로 다시 시도한다 — 화면 시험 "적재 실패 → 대체 줄 → 다시 마운트 → 부품 표시" 한 줄로 확인.
  - **코드 생성에서 바뀐 구현(편차, 코드 리뷰 지적)**: 실제 구현은 `React.lazy` + `Suspense`가 아니다. **이펙트에서 `import()`를 시작하고 받은 부품을 state에 두는 방식**이다. 이유는 이렇다. Suspense 방식에서는 화면의 첫 렌더가 지연 부품에서 멈춘다. 그러면 React가 그 렌더를 뿌리부터 다시 해서 화면 쪽 `useState` 초기화가 두 번 돈다. 그 결과 기존 U21 `shell-width` 시험("폭은 마운트 때 한 번만 읽는다")이 깨졌다. 바꾼 구현도 위의 동작은 그대로 지킨다: 적재 전·실패 시 대체 줄, 자리마다 오류 경계, 재시도 버튼 없음, 실패 뒤 다음 마운트에 새로 시도, `import()` 경로 하나. 자세한 내용과 실측은 `code-generation/code-summary.md` 2절에 있다.
- 자리 id는 문자열 리터럴 유니언(`'people.unresolved' | 'people.suggestions' | 'explorer.first' | 'settings.sources' | 'intents.list' | 'people.list' | 'decisions.feed' | 'decisions.search' | 'trace.list' | 'cost.table' | 'space.intents'` — 이름은 코드 계획)으로 진입 쪽 파일에 타입만 둔다.

## 2. 진입에서 빼기 (NFR11.281)

- visual-kit `index.ts`의 `EmptyStateKit` **값** 재내보내기를 빼고 타입(`EmptyStateKitProps`·`EmptyStateAction`)만 남긴다(U25 칩 선례 — 진입이 가져오는 index.ts가 값을 다시 내보내면 번들러가 첫 화면 모듈로 보고 진입에 남긴다). 지금 index.ts로 이 부품을 가져오는 곳·시험은 없다(검토 확인).
- vite 그룹 `empty-states`: test = `src/web/app-shell/empty-states/{EmptyStates.tsx,empty-state-places.ts,empty-state-messages.ts}` + `src/web/app-shell/visual/EmptyStateKit.tsx`, 우선순위는 기존 이름 붙은 그룹과 같게(−2).
- `scripts/check-bundle.mjs`(+ `.d.mts`): `EMPTY_STATES_CHUNK = 'empty-states'`를 이름 붙은 묶음 목록(`CHART_CHUNKS`)에 올려 "진입에서 정적으로 닿지 않음·import()로만 적재·경로 한도"를 검사하고, 경로 한도 시작값 4,096B(U25 `delta-chip` 선례 — 실측 뒤 조임). 시험: `index.ts`에 `EmptyStateKit` 값 재내보내기가 없음(U25 `check-bundle-chip.test.ts` 모양).

## 3. 비용 색 (NFR1.281·NFR6.281)

- `colors.ts`: `TOKENS`에 NFR3.282의 8개 토큰(`colorChartsPaletteCategorical36`·`colorChartsYellow900`·`colorChartsPaletteCategorical32`·`colorChartsGreen1200`·`colorChartsPaletteCategorical34`·`colorChartsYellow500`·`colorChartsGreen700`·`colorChartsRed800` — NFR 요구 Q2 A)의 라이트·다크 값(설치된 테마에서 기존 BR80.3 절차로 읽어 복사 — 기존 테마 값 시험이 대조; 이름 붙은 팔레트 토큰도 기존 도우미의 이름 규칙으로 읽힌다), `ColorRange`에 `'agent'`, `AGENT_COLORS`(8개, `--atlas-g-agent-1..8`, 이 순서), `ALL_THEME_VALUES`에 포함, `agentColor(index)`(0~7 → 그 색, 그 밖 → 중립). 기존 `'model-agent'`·`MODEL_AGENT_COLORS`·`modelAgentColor` 이름은 그대로(주석으로 "모델만").
- `semantic-colors.css`: `:root`·`body.awsui-dark-mode`에 8개씩.
- `share-colors.ts`: `shareColors(rows, side)` + 쪽별 이름 붙은 개수(`model: 9`, `agent: 8`); 기존 `NAMED_SHARE_COLORS`는 모델 쪽 값(9)으로 남기고 에이전트 쪽 상수를 더한다. `charts/donut-slices.ts`(u13 소유)는 `side`를 받아 같은 규칙과 개수를 쓴다 — 더한 코드의 시험은 `tests/u13-cost-report-charts/`에.
- 계산량은 상수 표 조회뿐 — 새 요청·새 계산 없음.

## 4. 묶음 어림 (NFR10.281)

| 자리 | 더해지는 것 | 어림(gzip) |
|---|---|---|
| 진입 | 지연 경계·대체 줄·오류 경계(~200B), 에이전트 8색 CSS 변수 16개·`TOKENS` 8행·`AGENT_COLORS`·`agentColor`(~250B), `shareColors` 쪽 인자(~30B), 빈 상태 CSS(`.atlas-empty` — `visual-kit.css`는 진입이 이미 가져오는 공용 파일이라 진입에 남음, 이미 들어 있으면 0), 아홉 화면 파일의 대체 줄 전환(몇 줄씩) | 약 +500B — 몫 +600B 안 |
| 지연 `explorer-panel` | `ExplorerDetailPanel.tsx`의 빈 자리 전환(이 파일은 이미 그 묶음 — vite.config.ts) | 수십 B — 경로 한도 30,720B(지금 2,762B) 안 |
| 지연 `empty-states` | `EmptyStateKit` 코드(~250B), 지연 부품·자리 표(~250B), 문구 ko·en 30개(새 제목 4 + 새 설명 11, 두 언어 — ~800~900B) | 약 1.3KB — 경로 한도 4,096B 안 |

- 빈 상태 자리를 고치는 화면 파일은 10개다(PeoplePage, ExplorerPage, ExplorerDetailPanel, SettingsPage, IntentListPage, DecisionFeed, DecisionSearchPage, TraceListPage, CostTable, SpaceDetailPage) — 그중 `ExplorerDetailPanel.tsx`만 `explorer-panel` 지연 묶음, 나머지는 진입.

- 진입이 몫(+600B, 708,881B 이하)을 넘으면 U25가 덜 쓴 369B까지(709,250B 이하 — 코드 요약·Build and Test 요약에 기록), 그래도 넘으면 멈춰 요청자에게 묻는다(BR263.3). U29 몫 +200B와 한도 709,610B는 건드리지 않는다.

## Assumptions & Open Questions

- 없음.
