# 화면 부품 — U38 u38-shared-components

> 입력: `functional-design-questions.md`(Q1~Q3 모두 A), 스타일 가이드 SG-13~SG-28, `inception/refined-mockups/{mockups.md 0.1~0.4절, interaction-spec.md TableViewToggle, design-system-mapping.md}`, `inception/user-stories/stories.md`(US6.1~US6.4), 지금 코드 `src/web/app-shell/visual/{HeroMetricCard,MetricCard,Sparkline,DeltaChip,delta-format,StatusBadge,DecisionKindBadge,AdoptionBadge}.ts(x)`, `visual-kit.css`, `semantic-colors.css`, `src/web/app-shell/ShellLayout.tsx`.
>
> 이 문서는 공용 부품 하나하나의 새 모양을 적는다. 화면마다 바뀌는 곳(머리·표)은 `functional-spec.md` 3·4절 표에 있다.

## 1. 페이지 틀 (US6.1, SG-13·14)

| 부품 | 바뀌는 것 |
|---|---|
| `ShellLayout` | `maxContentWidth` 기본값이 1440이다(`CONTENT_MAX_WIDTH`). 모든 화면이 같은 폭을 쓴다. 대시보드의 `DASHBOARD_MAX_WIDTH`는 지운다 |
| 새 `PageHeader`(app-shell) | 속성 `title`, `description`, `actions?`, `counter?`. Cloudscape `Header variant="h1"`의 `description`·`actions`·`counter`에 그대로 넘긴다. 글자 자식만 받는다 |
| 이동 경로 | 지금처럼 `ShellLayout breadcrumbs`(Cloudscape `BreadcrumbGroup`)다. 설정 화면도 같은 모양으로 넘긴다 |

- 화면은 `ShellLayout breadcrumbs={…}` → 본문 맨 위 `PageHeader` 순서다. `PageHeader`는 표와 따로 늘 그린다(불러오는 중·오류에도 h1 하나). 목록 화면의 `full-page` 표 머리는 h2다. 머리 아래 본문은 페이지 수준 `SpaceBetween size="l"`이다(U37 SG-1 그대로).
- 넓은 표는 `Table`의 `stickyColumns={{ first: 1 }}`로 첫 열을 고정한다. Cloudscape 표가 스스로 가로 스크롤한다(본문 폭 1440px 안).

## 2. 히어로 카드 (US6.2, SG-17~19)

```
+-- (section aria-labelledby=라벨 aria-describedby=의미) ---------+
| 라벨 (small, 굵게)                                             |
| 38.4 h  [▲ 12%]          <- 숫자 display + 칩, 같은 줄          |
| 보조 한 줄 (small, 보조 색, 한 줄 — 넘치면 말줄임)            |
| ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~* <- 32px  |
+----------------------------------------------------------------+
```

- 순서는 라벨 → 숫자 + 칩 → 보조 한 줄 → 스파크라인이다. 스파크라인은 카드 맨 아래에 붙는다.
- 숫자 밖 글자는 두 줄까지다. 라벨이 한 줄, 보조가 한 줄이다. 보조 글자는 한 줄로 두고 넘치면 말줄임(`text-overflow: ellipsis`)이다. 전체 글자는 `title`이 아니라 화면 읽기 글자로 남는다(아래).
- **의미 줄은 카드 면에서 뺀다.** `meaning`은 화면 읽기 전용 글자(`atlas-visually-hidden`, testid `hero-metric-meaning` 그대로)로 남기고 `aria-describedby`로 카드에 잇는다. 그래서 뜻은 보조 기술에 그대로 전해지고, 기존 시험의 글자 확인도 그대로 된다. 눈에 보이는 용어 풀이는 U43이 라벨 옆 Popover로 더한다.
- **높이 상한은 136px이다**(Q1 A). 재는 곳은 `.atlas-metric` 틀이다. 히어로 카드의 틀은 `display: flex; flex-direction: column; block-size: 136px`로 고정하고, 스파크라인은 `margin-block-start: auto`로 맨 아래에 붙인다. 그래서 상태와 상관없이 한 줄의 카드 높이가 같다. 내용 합은 다음과 같다.

  | 줄 | 높이 |
  |---|---|
  | 라벨(`small` 12/16 굵게) | 16 |
  | 숫자 | 40 |
  | 보조 | 16 |
  | 스파크라인 | 32 |
  | 간격 | 4 + 8 + 16 |
  | 합 | 132(틀 136 안에 4px 남음) |

  Q1을 물을 때는 라벨을 20px로 셈해 136이었다. 승인된 상한은 그대로 두고, 내용은 그보다 낮다. 내용이 틀을 넘는지는 e2e가 900·1280·1600px × ko·en으로 잰다. 넘으면 값을 올리지 않고 멈춰서 묻는다. `MetricCard`를 쓰는 다른 카드(히어로가 아닌 수치 카드)의 높이 규칙은 그대로다(`min-height: 96px`).
- 일곱 상태(`default`·`partial-gap`·`loading`·`empty`·`no-cost`·`zero-cost`·`error`)와 testid는 그대로다. 스파크라인이 없는 상태도 고정 틀이라 높이가 같다.

## 3. 스파크라인 (SG-18)

- 폭 100%(지금 `max-width: 160px`를 지움), 높이 32px, 카드 맨 아래다.
- 점은 **마지막 점만** 보인다. "마지막 점"은 마지막의 비어 있지 않은 값이다. 그 점이 이번 주이고 주가 진행 중이면 속이 빈 점이다(지금 규칙 그대로). 나머지 점은 스파크라인에 호버하거나 키보드 포커스가 갈 때만 보인다(CSS `:hover`·`:focus-visible`). 그래서 스파크라인 틀은 `tabIndex={0}`이고, 이름(모든 주의 값)은 지금 `aria-label` 그대로다.
- **두 겹으로 그린다**(검토 Major — 길이 0인 선으로는 속 빈 점을 그릴 수 없음).
  1. 선 겹: 지금 SVG 그대로다(`viewBox 0 0 100 32`, `preserveAspectRatio="none"`, 선 2px `non-scaling-stroke`). 폭 100%로 늘어난다.
  2. 점 겹: 같은 크기의 두 번째 SVG를 위에 겹친다. 이 SVG는 viewBox가 없어 사용자 단위가 px다. 점은 `<circle cx="<x>%" cy="<y>px" r="2.5">`로 그린다. x는 0~100 비율을 %로, y는 32px 높이 안의 px로 쓴다. 그래서 폭이 늘어도 원이 둥글다. 속 빈 점은 지금처럼 `fill: none` + 둘레다.
- 점 요소는 지금처럼 모두 그린다(testid `sparkline-dot`, `data-hollow` 그대로). 마지막 점이 아닌 점에는 `data-last="false"`를 달고 CSS로 숨긴다(`opacity: 0`, 호버·포커스 때 1). 그래서 점 수를 세는 기존 시험은 그대로 통한다. 보이는 점을 보는 새 시험은 `data-last="true"` 하나를 확인한다.
- 포커스 테두리는 `--atlas-focus-ring` 2px이다(기존 `.atlas-time:focus-visible`과 같음).

## 4. 델타 칩 (SG-20·21)

| 상태 | 보이는 글자 | 화면 읽기 |
|---|---|---|
| up, 퍼센트 | `▲ 12%` | "12% 늘어남" |
| down, 퍼센트포인트 | `▼ 4.6%p` | "4.6%p 줄어듦" |
| none | `— 변화 없음` | 같음 |
| new | `신규` | 같음 |
| up/down, \|pct\| ≥ 1000 | `▲ 크게 늘어남` / `▼ 크게 줄어듦` | 같음 + 정확한 값 |

- 숫자 앞의 `+`·`-` 부호를 뺀다. 화살표(장식, `aria-hidden`)와 상태 말(화면 읽기)이 방향을 전한다. 반올림 규칙(정수, 퍼센트포인트는 소수 한 자리)은 그대로다. 기간 표시(`periodLabel`)는 지금처럼 맨 뒤다(`▲ 12% (전주)`).
- `new`는 기호 없이 "신규"만 보인다. `none`은 `—`와 "변화 없음"이다.
- **크게 규칙**(Q2 A): 단위가 퍼센트(`pct`)이고 **반올림한** 절댓값이 1000 이상이면 크게로 쓴다. 999.4는 "999%"이고, 999.5는 반올림하면 1000이라 크게다. 정확한 값("+5285%", 부호 있음)은 칩 옆 정보 아이콘의 Popover에 있다. 화면에 메모(`noteText`)도 있으면 같은 Popover 안에 정확한 값 줄 → 메모 줄 순서로 둔다. 퍼센트포인트에는 이 규칙을 쓰지 않는다.
- `delta-format` 시험 표에 999.4, 999.5, 1000, −1000, `%p` 2000, `periodLabel` 있음을 더한다.
- 색은 지금 규칙 그대로 좋음·나쁨·중립이다(방향이 아님). 칩은 엷은 배지와 같은 무게다(5절). 테두리 대신 엷은 판이고, 글자는 의미 글자 색이다.
- 서버와 C43은 바꾸지 않는다.

## 5. 배지 두 무게 (US6.3, SG-22·23)

| 무게 | 그리는 법 | 쓰는 곳 |
|---|---|---|
| 채움(filled) | 배경 = 의미 그래픽 색, 글자 = 의미 채움 글자 색(지금 `--atlas-t-kind-*`) | `R 변경 요청`, `D 지적 처리`, 상태 "오류"·"막힘" |
| 엷음(tinted) | 배경 = `--atlas-tint-<의미>`, 글자 = `--atlas-tint-text-<의미>`, 테두리 없음 | `A 승인`, `a 답변`, `RV AI 리뷰`, `자동`, 출처 배지(`git`·`매핑표`·`샘플`), 델타 칩, 그 밖의 상태 배지 |

- **엷은 판 색은 hex로 미리 계산해 두 모드 블록에 모두 적는다**(검토 Major). `:root` 한 곳에 `color-mix(… var(--atlas-g-*) …)`로 두면, 값이 `:root`에서 한 번 계산되어 다크 모드에서도 라이트 판 색이 나오기 때문이다. 또 지금 색 시험은 css 선언 목록이 `theme-values.ts`의 `[변수, hex]` 쌍과 같다고 단언한다.
  - `theme-values.ts`에 `--atlas-tint-<의미>`와 `--atlas-tint-text-<의미>`의 라이트·다크 hex를 더한다. 판 hex는 sRGB에서 컨테이너 배경(라이트 `#ffffff`, 다크 `colorBackgroundContainerContent`) 위에 그래픽 색을 14% 섞은 값이다(`round(bg + 0.14 × (g − bg))`, 채널마다).
  - `semantic-colors.css`의 `:root`와 `body.awsui-dark-mode` 두 블록에 같은 순서로 선언한다. 색 시험(`semantic-colors.test.ts`)의 선언 목록 기대값은 새 쌍을 더한 목록으로 바꾸고, 단언 수는 그대로다.
  - 판을 만드는 계산 함수는 시험 도우미에 두고, 굳힌 hex가 그 계산과 같은지 시험이 확인한다(U37 색 시험과 같은 방식). 그래서 그래픽 색이 바뀌면 판 색도 함께 바꿔야 함을 시험이 알린다.
  - 색 값은 U37 규칙대로 색 파일 두 곳에만 있다. `visual-kit.css`는 `var()`만 쓴다.
- 엷은 판의 글자 색 `--atlas-tint-text-<의미>`는 라이트·다크 모두 그 판 위에서 4.5:1 이상인 색이다. 기본은 의미 그래픽 색이고(종류 A·a·RV는 이것으로 맞음), 회색 계열(자동·중립)은 그래픽 색이 3:1 근처라 의미 글자 색(`--atlas-t-*`)을 쓴다. 대비 시험이 모든 엷은 판 × 두 모드를 잰다. 판 색은 컨테이너 배경(라이트 흰색, 다크 `colorBackgroundContainerContent`) 위에 14%로 섞은 값으로 계산한다.
- 어떤 의미의 글자 색이 자기 판 위에서 4.5:1에 못 미치면(예: 흰 바탕에서 5.0:1인 초록 글자가 초록 판 위에서는 낮아질 수 있음) 판 비율을 낮추지 않는다. 그 의미의 글자 색만 같은 Cloudscape 색 계열의 한 단계 진한 색(라이트)이나 밝은 색(다크)으로 고른다. 고른 값과 잰 최솟값은 시험 기대값으로 굳히고 낮추지 않는다(U37 색 시험과 같은 방식).
- 모양은 지금 그대로다: 모서리 4px, 높이 20px, 안쪽 여백 `0 6px`.
- `trace.cannot-judge`의 점선 구분은 남긴다. 엷은 판에 1px 점선 테두리(그래픽 색)를 더한다. 이 의미만 테두리가 있다.
- 채움 무게의 글자 색은 종류(kind) 의미에만 지금 변수(`--atlas-t-kind-*`, 흰색·짙은 색)가 있다. 상태 의미의 채움 글자 색 변수는 아직 없다. 이 단위에는 채움 상태 배지를 그리는 곳이 없기 때문이다. 채움 상태를 처음 그리는 단위가 `--atlas-fill-text-<의미>`를 더하고 대비 시험(채움 판 위 4.5:1)을 함께 더한다. `StatusBadge weight="filled"`는 그 변수가 없는 의미를 받으면 엷음으로 그린다.
- 부품별 변화:

  | 부품 | 바뀌는 것 |
  |---|---|
  | `DecisionKindBadge` | R·D는 채움, A·a·RV·자동은 엷음 |
  | `StatusBadge` | 지금은 테두리만 있다. 기본은 엷음이고, `weight="filled"`를 받을 수 있다(C61 `Badge.weight`). 지금 화면에는 "오류"·"막힘" 상태가 없다(인텐트 상태는 Cloudscape `StatusIndicator`). 그래서 이 단위에서 `filled`를 넘기는 곳은 없고, 그 상태를 그리게 될 단위가 넘긴다 |
  | 새 `TintedBadge` | 의미 하나와 글자를 받는 엷은 배지다. 출처 배지(`git`·`매핑표`·`샘플`)와 그 밖의 이름표 배지가 쓴다. 같은 종류는 같은 의미를 넘기므로 같은 모양이다(AC6.3.3). 출처 배지 글자의 괄호는 뺀다("(git)" → "git") |
  | `AdoptionBadge` | 표 칸의 기호 + 글자라 배지 모양이 아니다. 바꾸지 않는다 |
  | `PluginStageBadge` | 간트의 플러그인 테두리다. 바꾸지 않는다(기여 배지는 U42) |

## 6. TableViewToggle (mockups Q4 A, interaction-spec)

- 새 부품이다. `src/web/app-shell/visual/TableViewToggle.tsx`. 속성은 `showTable: boolean`, `onToggle(): void`, `controls: string`(바뀌는 영역의 id)이다.
- Cloudscape `Button variant="inline-link"` 하나다. 글자는 `showTable`이 거짓이면 "표로 보기"이고 참이면 "차트로 보기"다(ko·en). 글자가 바뀌므로 `aria-pressed`는 쓰지 않는다(검토 Minor: 눌림 상태와 글자 변화를 함께 알리면 헷갈림). interaction-spec의 `aria-pressed`는 이 이유로 뺀다. `aria-controls={controls}`는 `nativeButtonAttributes`로 넘긴다. 컨테이너 머리 오른쪽(`Header actions`)에 둔다.
- 바꾼 뒤에도 초점은 버튼에 남는다. 바뀐 영역의 이름("표"·"차트")을 `aria-live="polite"` 한 줄로 한 번 알린다(부품 안의 시각 숨김 줄).
- 데이터가 없어 둘 다 빈 상태면 부르는 쪽이 부품을 그리지 않는다.
- 이 단위는 부품만 만든다. 다섯 자리(간트, 일별 비용, 히트맵, 의사결정 그래프, 히어로)와 도넛에 거는 일은 U39~U42가 한다.

## 7. 표 도우미 (US6.4, SG-25~28)

| 도우미 | 하는 일 |
|---|---|
| `numberCell(text)` | 오른쪽 정렬 + `atlas-number`(`tabular-nums`). 숫자 열의 `cell`이 쓴다 |
| `EMPTY_CELL = '—'` | 빈 칸의 한 가지 표시 |
| `rowReasonBadge` 규칙 | 한 줄의 여러 칸이 같은 이유로 비면, 이유는 이름 칸 옆 `StatusBadge`(엷음) 하나로 보이고 나머지 칸은 `—`다 |
| 새 `GaugeCell` | 표 칸의 게이지다. 막대(폭 80px, 높이 6px, 바탕 중립·채움 `trace.linked` 그래픽 색) + "26/27 · 96%"(`atlas-number`)가 한 줄이다(SG-27). `role="meter"`, `aria-valuenow`·`aria-valuemin`·`aria-valuemax`, `aria-valuetext`는 지금 ProgressBar와 같은 뜻의 글자다. 이름은 `aria-label`로 단다("NFR Met: <인텐트 이름>", 지금 ProgressBar의 `ariaLabel`과 같은 글자). 이름 없는 meter는 axe 위반이기 때문이다. 분모가 0이면 막대 없이 "—"다. 지금 추적 목록의 Cloudscape `ProgressBar`(분수가 둘째 줄로 떨어짐)를 바꾼다. 추적 탭의 반원 `TraceGauge`는 바꾸지 않는다 |
| `NumberHeader(text)` | 숫자 열의 머리 글자도 오른쪽 정렬이다. Cloudscape 표의 열 정의에는 가로 정렬 옵션이 없어서, 머리와 칸 모두 블록 래퍼(`atlas-num-cell`, `text-align: end`)로 맞춘다 |
| 표 변형 | 목록 화면 `variant="full-page"`, 컨테이너 안 `embedded`·`borderless`. 화면별 표는 `functional-spec.md` 4절 |

## 8. 글자·문구

- 새 문구(ko·en): TableViewToggle 둘("표로 보기"·"차트로 보기")과 알림 둘("표로 바뀜"·"차트로 바뀜"), 델타 크게 둘, 정확한 값 줄 템플릿 하나, 빈 칸 화면 읽기 글자 하나("값 없음"), 표 머리 "목록" 하나, 새 화면 설명 8쌍(`functional-spec.md` 3절, 경로 15개 가운데 설명이 없던 8개). 출처 배지 글자는 지금 문구에서 괄호만 뺀다.
- 모든 글자는 React 글자 자식이다.
