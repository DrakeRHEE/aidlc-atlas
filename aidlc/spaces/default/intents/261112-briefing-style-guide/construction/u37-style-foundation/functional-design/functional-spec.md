# 기능 명세 — U37 u37-style-foundation

> 입력: `inception/units-generation/unit-of-work.md`(U37), `unit-of-work-story-map.md`, `inception/user-stories/stories.md`(이 단위가 구현하는 스토리: **US5.1~US5.4**, AC5.1.1~AC5.4.4), `inception/requirements-analysis/requirements.md`(FR5.1~FR5.8), `inception/domain-design/components.md`(visual-kit), `inception/contract-design/contract-summary.md`(비계약 통합 지점: 정적 스타일 시험, check-bundle), `functional-design-questions.md`(Q1~Q5 모두 A — Q5는 검토 R-01 뒤 추가), `rules.md`(BR371~BR376), 참고 자료 `2026-11-12-style-guide.md` 2장, `deferred-backlog.md`(U28 범위 밖 색 목록).
>
> 검토(NOT-READY, Critical 1·Major 1·Minor 3)의 지적을 이 판에 반영했다. Guard Policy off라 검토 뒤 고침이 받아들여진다. R-01은 Q5 A로, R-02는 9절로 처리했다. R-03은 3.2절 인라인 표와 6절 경계로, R-04는 BR372.1·BR374.1·BR376.1과 6절로, R-05는 traceability.json에서 처리했다.
>
> 종류는 ui다. 데이터 모델이 없어 entities.md는 없다. 규칙은 rules.md에 있다(직전 인텐트 ui 단위 선례).

## 1. 지금 코드에서 찾은 것

| 항목 | 지금 | 이 단위 뒤 |
|---|---|---|
| margin·padding·gap 선언 | CSS 8개 파일과 인라인 `style` 10곳. 단계 밖 값 22곳: 위치 값 7(104px 둘, 56px, −5px, 1.25em, −1px 둘), 작은 값 15(2·6·10px과 그 줄임 값) | 모두 토큰·크기 변수·0·auto(BR372.1~372.3) |
| `font-size` 선언 | 단계 밖 10곳(11px 셋, 13px 둘, 18px 둘, 20px, 28px, 0.6em). 표 안의 값(12·14·24px)도 날 값 | 모두 글자 토큰 변수(BR373.1~373.3) |
| 색 값 | 두 파일 밖 11개 파일에 60곳(SG-7 목록과 같음). 의미 색 시험 허용 목록 2줄 | 0곳, 허용 목록 0줄(BR374.1) |
| 색 충돌·데이터 파랑 | 충돌 셋(SG-9), 데이터에 쓴 상호작용 파랑 셋(사람 레인 1번, 품질 리뷰, 비용 막대), 사람 레인 다크 값 없음 | 해소(BR374.2~374.5) |
| 장식 움직임 | 깜빡임 하나, 전환 둘 | 0(BR375.2) |
| 이모지 | 열한 곳(`Extended_Pictographic`, 주석 밖): ⚠ 넷, ⚙ 하나, ▶ 넷, ⏸ 둘. 처음 셀 때 ▶·⏸를 빠뜨렸고 검토 R-01이 찾았다 | 0, Cloudscape 아이콘(BR375.3, Q4 A·Q5 A) |
| 컨테이너 붙음 | 사람 화면, 비용 화면 "인텐트 비용 순위 ↔ 모델별 비중"(스타일 가이드 4장 실측). 붙는 자리는 코드 생성이 e2e 측정으로 찾는다 | 페이지 수준 `size="l"`(20px)(BR372.4) |

## 2. 토큰 (BR371)

```
/* illustrative — tokens.css (entry) */
:root {
  --atlas-space-xxs: 4px;  --atlas-space-xs: 8px;  --atlas-space-s: 12px;
  --atlas-space-m: 16px;   --atlas-space-l: 20px;  --atlas-space-xl: 24px;
  --atlas-space-xxl: 32px;
  --atlas-font-display-size: 32px; --atlas-font-display-line-height: 40px;
  --atlas-font-metric-size: 24px;  --atlas-font-metric-line-height: 30px;
  --atlas-font-body-size: 14px;    --atlas-font-body-line-height: 20px;
  --atlas-font-small-size: 12px;   --atlas-font-small-line-height: 16px;
}
```

- 간격 7단계는 Cloudscape 간격 단계 이름과 같은 이름·값이다(스타일 가이드 2.1).
- 글자는 일곱 단계다(2.2). 그중 h1·h2·h3은 Cloudscape `Header variant`가 정하므로 변수가 없다. 굵기(display·metric 굵게)는 그 숫자 규칙(visual-kit)이 지정한다.
- `tokens.ts`는 같은 표를 두는 자리다. 시험과 정적 시험만 이 표를 읽고, 진입 묶음에는 넣지 않는다(BR371.2).
- **"AC5.1.1 글자 7단계"를 이렇게 읽는다.** 변수 넷(display·metric·body·small)과 Cloudscape 머리 셋(h1·h2·h3)을 합쳐 일곱이다. 단위 시험은 표의 일곱 이름이 모두 있는지 확인한다. 머리 셋은 값이 `'cloudscape-header'`인지 확인한다.

## 3. 값 옮기기 흐름 (한 파일)

1. 날 길이가 있는 간격 선언마다 리듬 값인지 위치 값인지 가른다.
2. 리듬 값은 BR372.3 표대로 가장 가까운 토큰의 `var()`로 바꾼다.
3. 위치 값은 그 파일 머리에 크기 변수를 두고(이름은 `--<단위 접두사>-<부품>-<무엇>`), 너비·높이와 margin·padding이 같은 변수를 쓰게 한다(BR372.2).
4. `font-size`는 BR373.2의 역할 표대로 토큰 `var()`로 바꾼다. line-height가 이미 있던 곳만 짝 토큰으로 바꾼다.
5. 색 값은 semantic-colors.css의 변수로 바꾼다(4절 표).
6. 그 파일의 화면 시험과 e2e를 돌린다. 기대값(높이·글자 크기·선택자)이 바뀌면 이유를 적고 기대값만 고친다. 단언 수는 유지한다(C4).

### 3.1 위치 값 (Q1 A)

| 파일·자리 | 지금 | 크기 변수 | 쓰는 곳 |
|---|---|---|---|
| u4.css 간트 축·목록 오른쪽 | `margin-right: 104px` ×2 | `--u4-gantt-end-label-width: 104px` | 두 margin-right |
| u4.css 간트 스크롤 아래 | `padding-bottom: 56px` | `--u4-gantt-tooltip-room: 56px` | padding-bottom |
| u4.css 미니맵 손잡이 | `width: 10px` + `margin-left: -5px` | `--u4-minimap-handle-width: 10px` | width와 `calc(var(...) / -2)` |
| u4.css 목록 들여쓰기 | `padding-left: 1.25em` | `--u4-list-indent: 1.25em` | padding-left |
| visual-kit.css 화면 읽기 전용 글자, u5 `EstimateAmount.tsx` | `margin: -1px` | 없음 | `clip-path: inset(50%)` 방식으로 바꾸고 margin을 지운다 |

### 3.2 작은 값 (Q2 A)

| 지금 | 토큰 |
|---|---|
| 2px(묶음 간격, 세로 여백) | xxs 4px |
| 6px | xxs 4px |
| 10px | xs 8px |
| `2px 6px`(u4 마크다운 표 칸) | xxs xxs |
| `2px 10px`(상단 표시줄 조작 요소, u2 조작 요소) | xxs xs |
| `2px 12px`(시연 버튼) | xxs s |
| `6px 0`, `2px 0`, `2px 4px` | xxs 0, xxs 0, xxs xxs |
| `0 6px`(배지·칩) | 그대로(예외, visual-kit.css 안에서만) |

인라인 `style`의 날 값은 열 곳이고, 모두 이 표나 3.1·3.3 표를 따른다(검토 R-03).

| 파일·줄(지금) | 값 | 바뀌는 값 |
|---|---|---|
| `u5-cost/EstimateAmount.tsx` 16·17 | `margin: '-1px'`, `padding: 0` | margin 지움(clip-path 방식), `0` 그대로 |
| `u8-reports-analytics/heatmap/ActivityHeatmap.tsx` 49 | `fontSize: '12px'` | `var(--atlas-font-small-size)` |
| `u9-traceability/TraceTree.tsx` 295 | `margin: '8px 0 0'`, `padding: 0` | `var(--atlas-space-xs) 0 0`, `0` |
| `u9-traceability/TraceTree.tsx` 322 | `padding: '2px 0'` | `var(--atlas-space-xxs) 0` |
| `u9-traceability/TraceListPage.tsx` 95 | `padding: '2px 4px'` | `var(--atlas-space-xxs) var(--atlas-space-xxs)` |
| `u9-traceability/TraceTab.tsx` 99·100·103 | `padding: 0`, `margin: 0`, `gap: '8px'` | `0`, `0`, `var(--atlas-space-xs)` |
| `u9-traceability/TraceTab.tsx` 213 | `marginBottom: 0` | `0` |

### 3.3 글자 크기 (Q2 A)

| 지금 | 자리 | 토큰 |
|---|---|---|
| 11px | visual-kit 칩·작은 기호, u4 간트 예정 글자 | small |
| 13px | u4 원문 글자, u4 간트 머리(단계 이름) | body |
| 18px | 상단 표시줄 제목, 시연 제목 | body + `font-weight: bold` |
| 20px | 히어로 숫자 좁은 폭 | metric |
| 28px | 히어로 숫자 | display |
| 0.6em | 히어로 숫자 옆 단위 | body(normal) |
| 12px·14px·24px | 여러 곳 | small·body·metric 변수 |

의사결정 그래프 SVG의 축·레인 글자(10px)는 small(12px) 크기 상수로 맞춘다. 점 안의 글자(7·9·11px)는 그림 요소이므로 U41이 다룬다(SG-33, 질문 파일 가정).

## 4. 색 (BR374)

새 변수는 모두 semantic-colors.css에 두고, 같은 값을 theme-values.ts에 둔다. 상단 표시줄은 두 모드에서 같은 어두운 띠이므로 한 번만 정의한다.

| 묶음 | 변수(제안, 이름은 코드 생성이 확정) | 지금 값의 출처 |
|---|---|---|
| 상단 표시줄(shell) | `--atlas-shell-bg`, `-text`, `-border`, `-focus`, `-switch-off`, `-interactive`(스위치 켜짐), `-warn-text` | top-bar.css, u2.css, u7.css(#0f141a, #ffffff, #8c8c94, #7fc4ff, #5f6b7a, #2ea597 → interactive, #ffd180) |
| 툴팁 | `--atlas-tooltip-bg`, `-text`, `-border`(라이트·다크) | u4.css 간트 툴팁, visual-kit.css 툴팁 |
| 그림 중립 | `--atlas-g-gridline`, `--atlas-g-handle`, `--atlas-g-mark-outline`, `--atlas-g-mark-text-on-auto`, `--atlas-g-auto` | u4.css rgba 둘, DecisionGraph.tsx·GraphParts.tsx의 #ffffff·#000716·#7d8998 |
| 데이터 중립 | `--atlas-g-data-neutral`, `--atlas-g-data-track`(라이트·다크) | u5 format.ts 막대·바탕, QualityTab "리뷰" |
| 사람 레인 | `--atlas-g-person-1..8`(라이트·다크) | GraphParts.tsx PERSON_COLORS 8개(다시 고름) |
| 초점·강조 | `--atlas-focus-ring`, `--atlas-demo-highlight` | visual-kit.css #006ce0, u7.css #0972d3, u7 highlight.ts #ec7211 |
| 내보내기 | `--atlas-export-bg` 또는 theme-values.ts 상수 | u8 export/render.ts WHITE |

- 품질 탭 "NOT-READY"·"지적"은 새 변수 없이 기존 의미 고정 변수(나쁨·주의)를 쓴다(BR374.4).
- 모델 4번은 visual-kit 모델 범위에서 한 칸만 다시 고른다(BR374.2).
- u8 내보내기 렌더러는 PDF·PNG 그림을 만들 때 실제 색 값이 필요하다. 그래서 theme-values.ts의 상수를 가져다 쓴다. theme-values.ts는 두 허용 파일 가운데 하나이고, 내보내기 청크는 지연이라 진입에 닿지 않는다.
- GraphParts의 SVG 칠은 `style={{ fill: 'var(--atlas-g-person-n)' }}`로 쓴다. SVG 표시 속성은 `var()`를 읽지 못하므로 지금 visual-kit Sparkline과 같은 방식이다.
- 고르는 조건과 절차는 BR374.2에 있다. 실제 토큰 선택과 ΔE·대비 실측은 NFR 요구 단계가 한다(U28 선례). 고른 뒤 이 표의 "사람 레인"·"모델 4번" 값이 정해진다.

## 5. 모양·움직임·이모지 (BR375)

- 장식 움직임 지우기: `atlas-skeleton-pulse`(@keyframes와 animation, prefers-reduced-motion 갈래 포함), 상단 표시줄 `transition: opacity`, u2 스위치 손잡이 `transition: left`를 지운다. 불러오는 중 칸은 움직이지 않는 회색이다(기존 aria 문구와 data-testid 그대로).
- ⚙: TopBar의 설정 `ButtonDropdown`에 `iconName="settings"`를 주고, `<span aria-hidden>⚙</span>`를 지운다. 접근성 이름("설정")은 그대로다.
- ⚠ 네 곳:
  - `AdoptionBadge`의 'version-diff' 기호
  - `colors.ts` 'trace.unit-not-found' 글리프
  - u9 메시지 'u9.badge.readIssues' ko·en

  이 기호를 지우고, 그 배지를 그리는 부품이 글자 앞에 `Icon name="status-warning" size="small"`(aria-hidden 장식)을 둔다. 글리프 칸이 빈 상태 뜻(glyph 없음)은 부품이 아이콘으로 대신한다.
- ⏸ 두 곳(Q5 A): `colors.ts` 'trace.deferred'·'verdict.unverified' 글리프. ⚠와 같은 방식으로 `Icon name="status-pending" size="small"`을 쓴다.
- ▶ 네 곳(Q5 A): u7 'u7.top.start'·'u7.onboarding.start' ko·en. 문구는 "시연 시작"·"Start walkthrough"가 되고, 그 버튼(상단 표시줄 시연 버튼, 첫 화면 안내의 시작 버튼)은 `iconName="caret-right-filled"`를 받는다. 접근성 이름은 문구 그대로다. 이 문구를 글자 그대로 단언하는 시험 약 10곳이 있다. `tests/u7-demo`, `tests/u12-dashboard-hero`, `tests/u14-polish-fixes`, `tests/e2e/u7-demo`, `tests/e2e/u14-polish-fixes`다. 이 시험들은 기대값만 고치고 단언 수를 유지하며, 이유는 코드 요약에 적는다.
- 다른 상태의 기호(●◐○?ⓘ✓✕⬢⬡)는 이모지가 아니므로 그대로다.

## 6. 정적 시험 (BR376)

흐름:
1. `src/web` 아래 `.css` 파일을 모두 읽는다. 주석(`/* */`)은 지운다.
2. 선언마다 속성 이름으로 가른다. 간격 무리(BR372.1), 글자 크기(`font-size`, `font`의 크기 항, BR373.1), 색(모든 속성 값의 hex·rgb·rgba·hsl, BR374.1), 움직임(box-shadow, *-gradient(, @keyframes, animation, transition, BR375.2)이다.
3. `.ts`·`.tsx`를 읽고 주석을 지운다. 인라인 style 객체의 `margin*`·`padding*`·`gap`·`rowGap`·`columnGap`·`fontSize` 값과, 모든 문자열 안의 hex·rgb를 본다. semantic-colors.css와 theme-values.ts는 색 검사에서 뺀다.
4. `src/web`·`src/shared`의 TS·TSX·CSS·JSON 글자에서 `\p{Extended_Pictographic}`을 찾는다(BR375.3).
5. 어긋난 곳을 모두 모아 "파일:줄 속성 값" 목록으로 한 번에 실패시킨다.
6. 허용 목록 배열은 비어 있다. 머리 주석에 "항목을 더하려면 요청자 승인"을 적는다(BR376.2).

검사 경계(검토 R-03·R-04):
- 인라인 style의 숫자 값(단위 없는 수)은 0만 통과한다.
- SVG 요소의 JSX 속성(`fontSize={10}` 등)은 읽지 않는다. 그림 요소라 U41의 몫이다. 이 단위는 의사결정 그래프 축·레인 글자를 이름 붙인 상수 12로 바꾸고, 단위 시험이 그 상수를 확인한다.
- Cloudscape `Box`의 `fontSize`("body-s", "heading-s", "display-l")는 Cloudscape 토큰 이름이라 대상이 아니다. 절감 카드의 "display-l"은 U39가 다룬다.
- hex는 '#' 뒤 16진수 3·4·6·8자리이고, 앞뒤에 16진수·낱말 글자가 붙지 않은 것만 본다. TS·TSX에서는 문자열 안만 본다(BR374.1).
- "0 6px" 예외는 visual-kit.css 안의 padding 값으로만 통과한다(BR372.1).

- 시험 자체의 시험: 표본 글자열(두 파일 밖 hex 하나, 13px, `margin: 6px`, `box-shadow`, ⚠)을 판정 함수에 넣으면 각각 실패 항목이 하나씩 나온다(AC5.4.1·5.4.2). 토큰 `var()`, `calc(var(--u4-x) / -2)`, `0 6px` 배지, `font: inherit`은 통과한다.
- 직전 인텐트 U28의 의미 색 시험(`tests/u28-visual-polish/server/meaning-colors.test.ts`)의 허용 목록 두 줄(사람 레인 색, 스위치 색)을 지운다.
  - `expect(ALLOWLIST).toHaveLength(2)`는 `toHaveLength(0)`이 된다.
  - 두 줄을 돌던 반복 단언은 대체 단언 둘로 바꾼다. 대체 단언은 "옛 값 `#c33d69`·`#2ea597`이 두 파일 밖에 없다"이다. 그래서 단언 수가 줄지 않는다.
  - 그 밖의 단언은 그대로다. 바뀐 이유는 코드 요약에 적는다.

## 7. 오류와 경계 조건

- 크기 변수 이름은 그 단위의 접두사(`--u4-`)를 쓴다. 단위 사이에 공유하지 않는다. 공유가 필요해지면 tokens.css로 올리고, 그때도 간격 토큰이 아니라 크기 묶음(`--atlas-size-*`)으로 둔다.
- `calc()` 안의 날 숫자(나누기 2 같은 배수)는 통과한다. 길이 단위가 붙은 날 값(`calc(100% - 8px)`)은 실패한다.
- `0`은 단위가 붙어도(`0px`) 통과한다. 음수 토큰(`calc(var(--atlas-space-xs) * -1)`)은 통과한다. 이번 코드에는 쓰는 곳이 없다.
- 색 검사는 `currentColor`·`transparent`·`inherit`·`var(...)`를 통과시킨다.
- 이모지 검사는 주석을 뺀다. 그래서 코드 주석의 기호 설명은 남겨도 된다. 다만 이번에 고친 파일의 주석 속 ⚠ 설명도 함께 고친다.
- 화면을 바꾸는 범위는 이 단위의 규칙이 요구하는 값 교체와, 사람·비용 화면의 컨테이너 간격까지다. 페이지 틀·히어로 카드 높이 상한은 U38이 다룬다. 상단 표시줄 접힘·알약 모양은 U39, 화면별 다듬기는 U40~U42가 다룬다.

## 8. 화면 상태 변화

이 단위에는 새 화면 상태가 없다. 바뀌는 것은 겉모양뿐이다.

| 자리 | 전 | 후 |
|---|---|---|
| 불러오는 중 칸 | 깜빡임 | 정지한 회색 |
| 상단 스위치 켜짐 | 청록(컨스트럭션 색) | 표시줄 상호작용 파랑 |
| 히어로 숫자 | 28/24/20px | 32/24px |
| 그래프 사람 레인 | 8색(라이트만) | 새 8색(라이트·다크) |
| 비용 막대·품질 리뷰 | 파랑 | 중립 회색 |
| 품질 NOT-READY·지적 | 직접 쓴 빨강·노랑 | 나쁨·주의 의미 색 |

## 9. 진입 묶음 (NFR로 넘김)

tokens.css와 새 색 변수는 모든 화면이 쓰므로 진입 CSS에 들어간다. 지금 CI 기준 여유는 617B다(U30 뒤 실측, CI 실행 43237732189).

**추정(검토 R-02).** 새 변수는 약 62개다.
- 간격 7, 글자 8, 상단 표시줄 7(한 번만 정의)
- 툴팁·그림 중립·데이터 중립·사람 레인 8·초점·강조는 라이트·다크 각각이라 약 40

현재 진입 CSS 끝에 이 정의만 붙여 gzip level 9로 재면 **약 +445B**다(로컬 Node 26, 사람 레인 값은 임의의 hex로 흉내). 여기에 다음이 더해지고 빠진다.
- 더해지는 것: 날 값 약 150곳을 `var()`로 바꾸는 증가
- 빠지는 것: 깜빡임 @keyframes, 히어로 좁은 폭 규칙 하나, 두 모드에서 같은 값의 다크 덮어쓰기

그래서 **+450~600B로 여유 617B에 거의 닿거나 넘을 수 있다**.

**방향.**
1. 두 모드에서 같은 값은 :root에 한 번만 둔다(BR374.1).
2. 그래도 넘으면 전달 계획 Q2 A대로 이 단위 안에서 지연 분리로 줄인다. 한도는 바꾸지 않는다. 첫 후보는 의사결정 그래프(u4 그래프 탭 부품)를 U30 `LazyPlace`로 지연 청크로 빼는 것이다. 사람 레인 색을 쓰는 곳이 거기뿐이고, 그래프 코드가 진입에서 빠지는 양이 새 변수보다 크다고 본다.
3. 사람 레인 색 변수 자체는 두 파일 규칙(BR374.1) 때문에 semantic-colors.css에 남는다. 지연 청크 CSS에 색 값을 두는 길은 그 규칙과 부딪쳐 쓰지 않는다.

정확한 몫과 측정은 NFR 요구·설계 단계가 Node 22로 정한다.

## 10. 엔티티 관계

이 단위에는 데이터 엔티티가 없다. 아래는 값이 흐르는 길이다.

```mermaid
flowchart LR
  TS["tokens.ts (표, 진입 밖)"] -->|"단위 시험이 대조"| CSS["tokens.css (변수, 진입)"]
  TV["theme-values.ts (색 표)"] -->|"단위 시험이 대조"| SC["semantic-colors.css (색 변수)"]
  CSS --> SCREENS["화면 CSS와 인라인 style"]
  SC --> SCREENS
  ST["정적 스타일 시험"] -->|"검사"| SCREENS
  TS --> ST
```

<!-- Text fallback: tokens.ts의 표와 tokens.css의 변수는 단위 시험이 서로 맞는지 확인한다. theme-values.ts와 semantic-colors.css도 같다. 화면의 CSS와 인라인 style은 두 CSS 파일의 변수만 쓴다. 정적 스타일 시험은 tokens.ts의 표를 읽어 화면 소스를 검사한다. -->

## 11. 규칙 요약 (rules.md에서 끌어냄)

- 토큰: BR371.1(두 파일), BR371.2(표는 진입 밖).
- 간격: BR372.1(토큰·크기 변수만), BR372.2(위치 값), BR372.3(반올림), BR372.4(컨테이너 20px).
- 글자: BR373.1(토큰만), BR373.2(역할), BR373.3(히어로 32/24).
- 색: BR374.1(두 파일, 허용 목록 0), BR374.2(사람 레인·모델 4번), BR374.3(스위치), BR374.4(데이터 파랑), BR374.5(충돌 셋).
- 모양: BR375.1(카드), BR375.2(움직임), BR375.3(이모지).
- 시험: BR376.1(정적 시험), BR376.2(승인 규칙), BR376.3(토큰 TS 95%).

## Assumptions & Open Questions

- [assumption] 질문 파일의 가정 다섯을 그대로 따른다.
  - 장식 움직임 셋을 지운다.
  - 정적 시험의 대상은 CSS와 인라인 style이고, SVG 점 안 글자는 U41이 다룬다.
  - 둥근 모서리는 캡처 표로 확인한다.
  - 토큰은 tokens.css와 tokens.ts 두 파일에 둔다.
  - 사람·비용 화면의 컨테이너 간격은 이 단위가 고친다.
- [assumption] 사람 레인 8색과 모델 4번의 실제 값은 NFR 요구 단계가 실측으로 고른다. 조건을 못 지키면 기준을 낮추지 않고 멈춰 요청자에게 묻는다(BR374.2).
- [assumption] AC5.1.5·AC5.2.5·AC5.3.1의 캡처 표 확인은 Build and Test가 한다. 이 단위는 그 기준을 깨지 않는 값만 만든다.
