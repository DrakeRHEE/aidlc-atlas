# 보안·접근성 설계 — U38 u38-shared-components

> 입력: `nfr-requirements/security-requirements.md`(NFR2.381~2.386, NFR3.381~3.387), `nfr-requirements/performance-requirements.md`(NFR8.383), `functional-design/{functional-spec,rules,frontend-components}.md`(고친 판), `inception/contract-design/contract-summary.md`(C61). 이 단계에서 잰 값: `semantic-colors.css`의 라이트·다크 그래픽(`--atlas-g-*`)·글자(`--atlas-t-*`) 색과 `theme-values.ts`의 `colorBackgroundContainerContent`(라이트 `#ffffff`, 다크 `#161d26`)로 엷은 판 대비를 계산했다(sRGB, 판 = 배경 + 0.14 × (그래픽 − 배경), 채널마다 반올림).

## 1. 통제 목록

| ID | 통제 | 어디서 | 요구 |
|---|---|---|---|
| SC-1 | 글자는 React 글자 자식으로만 그린다. `PageHeader`의 제목·설명·개수, 배지 글자, 칩 Popover의 정확한 값 줄, `GaugeCell` 글자, 토글 글자가 대상이다. `dangerouslySetInnerHTML`은 없다(`react/no-danger`). | 새·바뀐 부품 | NFR2.381 |
| SC-2 | 화면 설명 8쌍은 자리 채움(`{…}`)이 없는 고정 문구다. 동적 설명(팀 상세, 사람)은 지금 그대로 화면 글자로만 그린다. | 화면 단위 메시지 | NFR2.382 |
| SC-3 | 색 값은 `semantic-colors.css`·`theme-values.ts`에만 있다. 엷은 판과 판 글자 색은 미리 계산한 hex 변수다(2절). `visual-kit.css`와 부품은 `var()`만 쓴다. U37 정적 시험의 허용 목록은 빈 배열 그대로다. | 색 파일 둘 | NFR2.383 |
| SC-4 | 판 hex 표(시험용 `[변수, 라이트, 다크]` 목록)는 `theme-values.ts`에 둔다. 진입 코드는 이 파일을 가져오지 않는다. 기존 표지 `colorChartsPaletteCategorical`이 진입 금지 문자열이라, 들어가면 check-bundle이 잡는다. | theme-values.ts, check-bundle | NFR8.383 |
| SC-5 | 새 실행 의존이 없다. 서버·CSP·바인딩·Host·Origin 검사는 바뀌지 않는다. 인라인 스크립트와 인라인 이벤트 글자를 더하지 않는다. | — | NFR2.384, NFR2.386 |
| SC-6 | 접근 이름: 게이지 칸은 `role="meter"` + `aria-label`(지금 ProgressBar `ariaLabel`과 같은 글자, 열 이름 + 그 줄의 인텐트 이름)이다. 스파크라인 틀은 이름(모든 주의 값) 그대로 `tabIndex=0`이다. 칩은 상태 말이 늘 접근 이름에 있다. 빈 칸 "—"에는 시각 숨김 "값 없음"이 있다. | GaugeCell, Sparkline, DeltaChip, NumberCell | NFR3.385 |
| SC-7 | h1 하나: `PageHeader`는 표와 따로 늘 그린다. 목록 표 머리는 h2다. | 화면 | NFR3.381, NFR3.387 |
| SC-8 | 키보드: 스파크라인 포커스 테두리 2px(`--atlas-focus-ring`), 포커스 때 모든 점이 보임. 토글은 Enter·Space이고 초점이 남는다. 칩 Popover는 Enter로 열리고 Esc로 닫힌다. | 부품 | NFR3.384 |

## 2. 엷은 판 색과 글자 색 (SC-3, NFR3.382)

판 색 `--atlas-tint-<의미>`는 의미 22개 × 두 모드다. 대상 의미는 종류 A·a·RV·자동, 중립, 델타 좋음·나쁨·중립, 추적 9, 판정 5다. 판 위의 글자 색은 아래 표대로다. 기존 `--atlas-t-<의미>`로 4.5:1을 넘는 의미는 새 변수를 두지 않고 그 변수를 쓴다(진입 바이트 절약). 새 글자 변수 `--atlas-tint-text-<의미>`는 표에서 "새 변수"인 11개 의미에만 둔다.

| 의미 | 라이트 글자(대비) | 다크 글자(대비) | 변수 |
|---|---|---|---|
| kind-A·kind-a·kind-RV | 그래픽 색(7.09~7.19) | 그래픽 색(8.02~8.04) | 새 변수(그래픽 색과 같은 hex) |
| kind-autonomous, neutral, delta-neutral, trace-cannot-judge, trace-not-applicable, verdict-not-applicable | `--atlas-t-*`(4.85) | `--atlas-t-*`(5.61) | 기존 |
| delta-bad, trace-broken, verdict-not-met | 그래픽 색(4.82) | `--atlas-t-*`(5.53) | 새 변수 |
| delta-good, trace-linked, trace-partial, verdict-met | `colorChartsGreen700` `#176702`(6.16). 지금 글자 `#00802f`는 4.45라 못 미침 | `--atlas-t-*`(5.05) | 새 변수 |
| trace-in-progress | `colorChartsBlue1700` `#015b9d`(5.96). 지금 글자 `#006ce0`는 4.22라 못 미침 | `--atlas-t-*`(5.98) | 새 변수 |
| trace-deferred, verdict-unverified | `--atlas-t-*`(5.36) | `--atlas-t-*`(8.92) | 기존 |
| trace-unit-not-found, trace-unknown, verdict-unknown | `--atlas-t-*`(5.17) | `--atlas-t-*`(9.21) | 기존 |

**새 판 글자 변수 11개의 값**(검토 Major). 모두 `theme-values.ts`에 `fixed(라이트, 다크)` 쌍으로 두고, 두 블록에 선언한다. 다크 값은 표에 적은 기존 `--atlas-t-*`의 다크 hex 그대로다(Cloudscape 토큰의 다크 값을 쓰지 않는다. 예를 들어 Green700의 다크는 `#8fca61`이지만 쓰지 않는다).

| 변수 | 라이트 | 다크 |
|---|---|---|
| `--atlas-tint-text-kind-A` | `#03524a`(= g-kind-A) | `#94e0d0`(= g-kind-A) |
| `--atlas-tint-text-kind-a` | `#273ea5` | `#c3d1ff` |
| `--atlas-tint-text-kind-RV` | `#7e3103` | `#ffc6a4` |
| `--atlas-tint-text-delta-bad`·`-trace-broken`·`-verdict-not-met` | `#ba2e0f`(= g) | `#ff7a7a`(= t) |
| `--atlas-tint-text-delta-good`·`-trace-linked`·`-trace-partial`·`-verdict-met` | `#176702`(Green700 라이트) | `#2bb534`(= t) |
| `--atlas-tint-text-trace-in-progress` | `#015b9d`(Blue1700 라이트) | `#42b4ff`(= t) |

**어느 변수를 쓰는지 정하는 곳**: `colors.ts`의 상수 `TINT_TEXT_OWN`(위 11개 의미의 집합)이다. `semanticColor(m).tintText`는 집합에 있으면 `var(--atlas-tint-text-m)`, 없으면 `var(--atlas-t-m)`이다. `.tint`는 늘 `var(--atlas-tint-m)`이다. var() fallback은 쓰지 않는다(U37 판정).

- 같은 hex를 두 번 적는 쌍(종류 셋, 나쁨 계열 라이트·초록·파랑 다크)은 시험이 원래 변수와 같은지 확인한다. 그래서 그래픽 색이 바뀌면 판 글자 색이 따로 어긋나지 않는다(검토 Minor).
- 판 위 글자 대비의 가장 낮은 값은 4.82(라이트 나쁨 계열)다. 시험은 쌍마다 잰 값을 내림한 최솟값(소수 둘째 자리)으로 굳히고 낮추지 않는다. 판 비율 14%는 바꾸지 않는다.
- 채움 종류 배지(R·D)의 글자 대비는 라이트 11.01·11.03, 다크 14.95·14.97이다. 같은 방식으로 굳힌다.
- 판 hex는 시험 도우미의 계산 함수(`tintOf(bg, graphic)`)와 같아야 한다. 그래픽 색이 바뀌면 시험이 판 hex를 다시 계산하라고 알린다.
- 그래픽 대비 3:1(스파크라인 선, 게이지 채움, 점선 테두리)은 지금 값 그대로다. 엷은 판 자체는 대상이 아니다(글자가 뜻을 전함).

## 3. 위협과 대응

| 위협 | 결과 | 대응 |
|---|---|---|
| 기록 글자가 설명·배지에 HTML로 들어감 | 화면 주입 | SC-1 |
| 화면 설명에 사람·팀 이름이 섞임 | 이름이 고정 문구처럼 퍼짐 | SC-2(자리 채움 없음 시험) |
| 판 hex 표가 진입에 들어감 | 묶음이 커지고 U28 사고가 되풀이됨 | SC-4(금지 문자열) |
| `:root`의 `color-mix`가 다크에서 라이트 판을 씀 | 다크 대비 실패 | 2절(두 블록 hex) |
| 엷은 판 글자 대비 부족 | 읽기 어려움, axe 실패 | 2절 표와 대비 시험 |
| 이름 없는 meter, h1 없는 오류 화면 | axe 위반 | SC-6, SC-7 |

## 4. 시험 설계

| 시험 | 확인하는 것 | 통제 |
|---|---|---|
| S1 | `<b>`·`**굵게**`가 든 제목·배지 글자가 글자 그대로 보이고 요소가 생기지 않는다 | SC-1 |
| S2 | 새 화면 설명 키 8개의 ko·en 값에 `{`가 없고, 비어 있지 않다 | SC-2 |
| S3 | `semantic-colors.css`의 두 블록 선언 목록이 `theme-values.ts`의 판·판 글자 표와 같다(기존 색 시험의 목록 단언을 넓힘, 단언 수 유지) | SC-3 |
| S4 | 굳힌 판 hex = `tintOf(배경, 그래픽)`(두 모드, 22개) | SC-3 |
| S5 | 판 위 글자 대비 ≥ 굳힌 최솟값(22개 × 두 모드), R·D 채움 대비 ≥ 굳힌 값. 대비를 잴 글자 hex는 부품이 실제로 쓰는 변수에서 고른다. `semanticColor(m).tintText`가 가리키는 변수 이름을 읽고, 그 변수의 hex를 표에서 찾는다. 그래서 부품과 시험이 다른 변수를 볼 수 없다. 22개 의미 각각의 `tintText` 변수 이름이 2절 표와 같은지도 단언한다. 같은 hex를 두 번 적은 쌍이 원래 변수와 같은지도 확인한다 | 2절 |
| S6 | U37 정적 스타일 시험 0건, 허용 목록 빈 배열 | SC-3 |
| S7 | check-bundle "2 forbidden texts, 0 found", 진입 코드가 `theme-values.ts`를 가져오지 않음 | SC-4 |
| S8 | 추적 목록에서 `getByRole('meter', { name })`가 줄마다 하나, 이름 없는 meter 0건 | SC-6 |
| S9 | 추적 목록 요청 실패와 인텐트 목록 불러오는 중에서 h1 수 1 | SC-7 |
| S10a(단위, jsdom) | 스파크라인 틀 `tabIndex=0`, Tab으로 포커스가 감, 점 요소의 `data-last` 값(마지막 하나만 true). 토글 Enter·Space → 글자 바뀜·초점 그대로·`aria-live` 한 줄. jsdom은 외부 CSS와 `:focus-visible`을 계산하지 않으므로 보이는지는 여기서 보지 않는다 | SC-8 |
| S10b(e2e, Chromium) | 대시보드 히어로 스파크라인에 키보드 포커스를 준 뒤 `data-last="false"` 점의 계산된 `opacity`가 1이고, 틀의 `outline`이 2px다(`toHaveCSS`). 포커스 전에는 opacity 0이다(검토 Major) | SC-8 |
| S11 | e2e axe 0건(15개 화면 × 라이트·다크), 기존 CSP e2e 녹색 | SC-5, SC-7 |
