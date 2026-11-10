# 보안·품질 설계 — u28-visual-polish

> 입력: `construction/u28-visual-polish/nfr-requirements/security-requirements.md`(NFR2.281·NFR3.281·NFR3.282·NFR4.281·NFR5.281·NFR7.281·NFR7.282·NFR8.281·NFR9.281·NFR10.281·NFR11.281), `construction/u28-visual-polish/functional-design/{functional-spec,rules,frontend-components}.md`(BR261~263), `inception/contract-design/contract-summary.md`(C25·C43), 기존 시험·도우미(`tests/u10-visual-kit/server/semantic-colors.test.ts`, `tests/u10-visual-kit/helpers/cloudscape-tokens.ts`, `tests/e2e/helpers/{axe,problems,navigation}.ts`).

## 1. 자료·표면 (NFR2.281·NFR4.281·NFR5.281)

- 새 경로·새 쓰기 없음. 빈 상태 문구·색은 코드 상수, 글자는 React 글자 자식만(`dangerouslySetInnerHTML` 없음 — 정적 시험 한 줄).
- e2e의 빈 표는 `page.route` 응답 치환(사람 미확인 클론·제안·사람 목록·인텐트 목록·피드·결정 찾기·추적·비용 표·팀 상세의 빈 응답)과 설정 출처는 임시 작업 공간(저장소 밖 임시 폴더, U26 선례)으로 만든다 — 쓰기 없음, 지어낸 값만.

## 2. 접근성 (NFR3.281)

- e2e axe 라이트·다크 등급 무관 0건: 비용 화면(도넛 두 개 + 막대, 에이전트 9위 이후 "기타" 포함), 사람 화면(세 빈 상태 — 미확인 클론 ✓), 조직 탐색 첫 화면, 여덟 곳의 빈 상태. 빈 상태는 지연 묶음이 온 뒤(`empty-state` 요소가 나타난 뒤) 잰다. `watchProblems`(콘솔 오류·4xx/5xx 0건)·`ensureNavigationOpen`·`test.use({ channel: 'chromium' })`.
- ✓ 톤은 U22 부품 그대로(장식 ✓ + 숨김 좋은 소식 낱말). 빈 상태 제목은 강조 글자라 머리글 계층을 흔들지 않는다.

## 3. 색 시험 (NFR3.282·NFR7.281·NFR7.282)

- **U10 색 목록 시험의 자동 확장**: 새 행이 `SEMANTIC_COLORS`가 아닌 별도 목록 `AGENT_COLORS`라도 `ALL_THEME_VALUES`에 들어가므로 테마 값 대조(BR80.3)·CSS 일치(BR80.5)가 그대로 덮는다. 범위별 시험은 `'agent'`를 더해 "한 토큰 한 범위"·"다른 범위와 값 겹침 없음"(지금 plugin만 보는 시험을 agent까지)으로 넓힌다 — 기대 개수 등 숫자가 바뀌면 이유 기록. **넓히는 범위(NFR 설계 검토)**: 넓힌 U10 겹침 시험의 검사 대상은 **plugin과 agent 두 범위뿐**이다. 비교 상대는 그 밖의 모든 `SEMANTIC_COLORS` 그래픽 값과 모델 9색이고, 같은 모드끼리 비교한다(기존 모양 그대로). 모든 범위로 일반화하지 않는다. 모델 4번 색(`colorChartsPaletteCategorical10`)의 다크 값 `#f89256`이 이미 `colorChartsStatusMedium` 다크 값과 같기 때문이다. 이 기존 겹침은 이 단위가 고치지 않는다(모델 색 불변 — NFR7.281). Build and Test가 미룬 항목으로 옮길 범위 밖 목록에 더한다. agent 범위는 새 시험의 (e)가 더 넓은 판정을 따로 맡는다(그래픽·글자 값, 모드를 가로질러서도).
- **새 시험 `tests/u28-visual-polish/server/agent-colors.test.ts`**(NFR3.282 (a)~(e), NFR 요구 Q2 A): (1) 토큰 이름·순서 — `AGENT_COLORS`의 `sourceToken`이 `colorChartsPaletteCategorical36`, `colorChartsYellow900`, `colorChartsPaletteCategorical32`, `colorChartsGreen1200`, `colorChartsPaletteCategorical34`, `colorChartsYellow500`, `colorChartsGreen700`, `colorChartsRed800` 이 순서, 변수 `--atlas-g-agent-1..8`; (2) (a) 라이트·다크 그래픽 대비 3:1(`contrastRatio`, 배경 #ffffff·#161d26); (3) (b) 모델 9색 모두와 ΔE ≥ 10; (4) (c) 8색끼리 ΔE ≥ 10; (5) (d) `SEMANTIC_COLORS`의 **모든 행(중립 포함, 범위 필터 없음)**의 그래픽 값과 ΔE ≥ 10; (6) (e) 라이트·다크 각각, 그리고 모드를 가로질러서도, agent 행을 뺀 `ALL_THEME_VALUES`의 그래픽·글자 값 모두와 값이 다름. ΔE는 sRGB(감마 풀기) → XYZ(D65) → Lab(D65) → CIE76, 반올림 없이 ≥. 값은 기존 `cloudscape-tokens.ts` 도우미로 설치된 테마에서 읽는다(BR80.3 시험과 같은 원천). ΔE 계산은 시험 도우미 한 곳(`tests/u28-visual-polish/helpers/delta-e.ts`)에 둔다. 변환 상수는 sRGB 감마 풀기(c ≤ 0.04045이면 c/12.92, 아니면 ((c+0.055)/1.055)^2.4), sRGB→XYZ 행렬(0.4124564 0.3575761 0.1804375 / 0.2126729 0.7151522 0.0721750 / 0.0193339 0.1191920 0.9503041), D65 백색점(0.95047, 1.0, 1.08883), ε = 216/24389, κ = 24389/27이다. 식은 외부 기준 값으로 고정하는 표본 단언으로 확인한다(도우미가 낸 값을 기대값으로 옮겨 적지 않는다): 같은 색 ΔE = 0; `#ffffff` ↔ `#000000` = 100(허용 오차 ±0.001 — D65 상수 때문에 100.0000039); `#ff0000` → Lab(53.24, 80.09, 67.20)(각 ±0.01, 공개된 sRGB 빨강의 Lab 값). 라이트 대비 여유가 0.01(34번 3.0099)뿐이라 Cloudscape 갱신으로 실패하면 기준을 낮추지 않고 멈춰 요청자에게 묻는다(NFR3.282). 처음 조합에서 받아들였던 근접 쌍(NFR 설계 Q1 A)은 Q2 A로 없어져 기록할 범위 밖 항목이 없다.
- **세 가족 불변 시험**: kind.*·phase.*·plugin.stage 행의 토큰·글리프가 변경 전과 같음(목록 고정 단언) — BR261.2.
- **AC9.1.1 합격 시험 `tests/u28-visual-polish/server/meaning-colors.test.ts`**(BR261.1): `src/web` 아래 `.ts`·`.tsx`·`.css`를 훑어 (1) 세 가족의 토큰 이름(`colorChartsPaletteCategorical1..5`·`11..15`·`25`)이 색 정의 두 파일 밖에 0건, 세 가족 변수는 `--atlas-g-kind-*`·`--atlas-g-phase-*`·`--atlas-g-plugin-stage`로만; (2) 세 가족의 라이트·다크 hex가 색 정의 두 파일 밖에 나오면 실패하되 허용 목록(파일·값·뜻·이유) 두 줄 — `u4-decisions-time/graph/GraphParts.tsx` `#c33d69`(사람 레인), `u2-ingestion/u2.css` `#2ea597`(스위치 켜짐 배경) — 만 통과; 허용 목록 밖 새 겹침이 들면 실패. 줄 번호는 편집에 흔들리므로 파일·값으로 묶는다. **판정 규칙(NFR 설계 검토)**: hex는 대소문자를 무시하고(`#C33D69`도 같은 값), 3자리 축약형은 쓰이지 않는 값이라 6자리만 본다; 토큰 이름은 숫자 뒤 단어 경계로 찾는다(예: `Categorical1(?!\d)` — 경계가 없으면 10~19번 모델 토큰까지 걸림). 이 판정 규칙 자체를 확인하는 단언 하나(대문자 hex 표본·`Categorical12` 같은 이웃 번호 표본)를 둔다.

## 4. 기존 시험 이동 (NFR7.281)

| 기존 시험(소유) | 무엇이 바뀌나 | 옮기는 곳 |
|---|---|---|
| U5·U13 비용 화면 시험의 에이전트 색 단언 | `--atlas-g-model-*` → `--atlas-g-agent-*`, 에이전트 9위 → 기타 | 같은 파일에서 기대값만(단언 수 유지) |
| U13 `donut-slices` 시험(소유 u13) | `side` 인자 — 모델 쪽 결과 불변, 에이전트 쪽 8개 | U13 폴더에 에이전트 쪽 행 추가 |
| U3 사람 화면·U1 탐색·U2 설정·U3 인텐트 목록·U3 팀 상세·U4 피드·결정 찾기·U9 추적·U5 비용 표의 빈 상태 단언 | 같은 test id 안에서 대체 줄(지연 전)·부품(지연 뒤) — 새 제목·설명 | 같은 파일에서 기대값만, 부품 등장 대기 |
| U3 `intent-filters.test.tsx`의 `u3-intent-clear` | 부품의 `empty-state-action`(대체 줄에서는 기존 버튼 그대로 — id를 대체 줄에는 남긴다) | 같은 파일에서 찾는 id만 |
| U10 색 목록 시험 | 범위·행 수 숫자 | 같은 파일에서 기대값만 |

- 시연 가이드의 비용·사람·조직 탐색 장면 e2e는 그대로 녹색.

## 5. 문구 (NFR8.281)

- 문구 표(`empty-state-messages.ts`)는 진입 문구 목록 밖이라 시험이 지킨다: 열한 자리 전부 있음, ko·en 쌍 일치, 빈 값 없음, 접두사 `u1.shell.empty.` 규율(U24 part-messages 키 규율 시험 모양), **그리고 이 표의 어떤 키도 등록 문구 묶음(app-shell `messages.ts`·visual-kit 문구·각 화면 messages)에 없음**(NFR 설계 검토 — 같은 접두사 이름 공간이라 나중에 같은 키가 등록되면 한쪽이 경고 없이 다른 쪽을 덮는 것을 막는다).

## 6. 커버리지 (NFR9.281)

- PATH_TARGETS 신설 1곳: `src/web/app-shell/empty-states/empty-state-places.ts`(95%, 소유 `u28-visual-polish`, 실측 100%). 47 → 48곳 — 설정 시험 기대값 갱신(단언 수 유지).
- 소유 경로: `src/web/u5-cost/charts/donut-slices.ts`(u13) — 더한 코드의 시험은 U13 폴더에.
- vitest include: server 프로젝트 `tests/u28-visual-polish/server/**/*.test.ts`·`tests/u28-visual-polish/web/**/*.test.ts`, web 프로젝트 `tests/u28-visual-polish/web/**/*.test.tsx`.

## 7. 묶음·경계 (NFR10.281·NFR11.281)

- 묶음: `performance-design.md` 1·2·4절 — 진입 몫 +600B, 지연 `empty-states` 경로 한도 4,096B, 넘칠 때의 순서.
- ESLint: 화면 → app-shell 가져오기는 허용(기존), app-shell → 화면은 금지(기존) — 지연 빈 상태 부품을 app-shell에 두므로 새 경계 규칙이 필요 없다. 새 색 참조는 `--atlas-g-*`만.

## Assumptions & Open Questions

- 없음.
