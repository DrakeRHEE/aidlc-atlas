# 논리 구성 요소 — U37 u37-style-foundation

> 입력: `construction/u37-style-foundation/nfr-requirements/`(성능·보안·기술 선택, 질문 Q1 A, 검토), `construction/u37-style-foundation/functional-design/`(functional-spec·rules·frontend-components, 질문 Q1~Q5 A), `nfr-design/performance-design.md`·`security-design.md`, `inception/contract-design/contract-summary.md`(비계약 통합 지점: 정적 스타일 시험, check-bundle, PATH_TARGETS), 지금 코드.

## 1. 구성 요소

| ID | 구성 요소 | 위치 | 묶음 | 역할 |
|---|---|---|---|---|
| LC1 | 토큰 변수 | `src/web/app-shell/visual/tokens.css` | 진입 CSS | 간격 7·글자 4쌍(BR371.1) |
| LC2 | 토큰 표 | `src/web/app-shell/visual/tokens.ts` | 진입 밖(시험만) | 같은 값의 표 `SPACE`·`TYPE`과 `TOKEN_TABLE_ID`. 정적 시험이 읽는 허용 값의 원천이다 |
| LC3 | 색 변수 추가 | `semantic-colors.css`(진입) + `theme-values.ts`(진입 밖) | 진입 CSS | shell·tooltip·그림 중립·데이터 중립·person 8·초점·강조, 모델 4번 교체(NFR3.371~3.373) |
| LC4 | 규격 판정 함수 | `src/web/app-shell/visual/style-rules.ts`(순수) | 앱이 가져오지 않음 | 한 파일 글자를 받아 어긋난 곳 목록을 돌려준다. 간격·글자 크기·색·움직임·이모지(BR372.1·373.1·374.1·375.2·375.3)를 판정한다. 허용 값은 LC2에서 가져온다 |
| LC5 | 정적 스타일 시험 | `tests/u37-style-foundation/server/style-rules.test.ts`(표본) + `static-styles.test.ts`(저장소 훑기) | 시험 | 표본 시험으로 판정 함수를 확인하고, 264파일을 훑어 0건인지 본다. 허용 목록은 빈 배열이고, 머리 주석에 승인 규칙을 적는다(BR376.2) |
| LC6 | 색 시험 | `tests/u37-style-foundation/server/person-colors.test.ts` 등 | 시험 | person·모델 4번·데이터 중립·shell을 조건 (a)~(e)(좁힌 (c))로 확인한다. 비교 대상은 굳힌 hex다 |
| LC7 | 토큰 이름 읽기 도우미 고침 | `tests/u10-visual-kit/helpers/cloudscape-tokens.ts` `kebabOf` | 시험 | blue-1·blue-2 단계(`colorChartsBlue1300` → `color-charts-blue-1-300`)를 읽는다. 다른 이름의 결과는 그대로다 |
| LC8 | 그래프 지연 자리 | `src/web/u4-decisions-time/graph/LazyDecisionGraph.tsx` + 청크 `decision-graph` | 자리 = 진입, 그래프 = 지연 | 성능 설계 1절 |
| LC9 | 묶음 검사 확장 | `scripts/check-bundle.mjs`(+ `.d.mts`) | 빌드 검사 | `decision-graph` 청크 조건·경로 한도, 금지 문자열 `atlas-token-table-v1` |
| LC10 | 값 교체 | CSS 8파일, TSX·TS 약 20파일(frontend-components 2절) | 진입·각 청크 | 값만 바꾸고 구조·동작은 그대로다 |

```mermaid
flowchart LR
  subgraph entry["진입"]
    LC1["LC1 tokens.css"]
    LC3["LC3 semantic-colors.css"]
    LC8a["LC8 LazyDecisionGraph"]
    LC10["LC10 화면 CSS·TSX"]
  end
  subgraph lazy["지연 청크"]
    G["decision-graph: 그래프 9파일"]
  end
  subgraph tests["시험 (진입 밖)"]
    LC2["LC2 tokens.ts"]
    LC4["LC4 style-rules.ts"]
    LC5["LC5 정적 시험"]
    LC6["LC6 색 시험"]
    LC7["LC7 토큰 도우미"]
  end
  LC10 --> LC1
  LC10 --> LC3
  G --> LC3
  LC8a -.->|"import()"| G
  LC4 --> LC2
  LC5 --> LC4
  LC5 -->|"훑음"| LC10
  LC6 --> LC7
  LC6 --> LC3
```

<!-- Text fallback: 진입에는 tokens.css, semantic-colors.css, 그래프 지연 자리, 화면 CSS·TSX가 있다. 화면 코드와 지연 청크의 그래프는 두 CSS의 변수만 쓴다. 그래프 지연 자리는 import()로 decision-graph 청크를 불러온다. 시험 쪽에서 판정 함수는 tokens.ts의 표를 읽고, 정적 시험은 판정 함수로 화면 코드를 훑는다. 색 시험은 고친 토큰 도우미와 semantic-colors.css 값을 쓴다. -->

## 2. 판정 함수 설계 (LC4)

```
// illustrative (interface level)
type Finding = { file: string; line: number; kind: 'spacing' | 'font-size' | 'colour' | 'motion' | 'emoji'; value: string };
function checkCss(file: string, text: string): Finding[];
function checkSource(file: string, text: string): Finding[];   // TS/TSX: inline style keys + strings
```

- 주석 지우기를 먼저 한다. 줄 번호를 지키려고 주석 글자를 같은 수의 빈칸으로 바꾼다.
- 간격 판정은 값을 공백으로 나눈 항마다 한다. `var(--atlas-space-*)`, `var(--<단위>-*)`, 그 변수만 쓴 `calc(…)`(단위 붙은 날 숫자 금지), `0`·`0px`, `auto`, `inherit`면 통과한다. 예외 `0 6px`는 file이 `visual-kit.css`이고 속성이 padding일 때만 통과한다.
- 글자 판정은 `font-size`와 `font` 줄임의 크기 항이 `var(--atlas-font-*-size)`나 `inherit`이면 통과한다.
- 색 판정은 `#` 뒤 3·4·6·8자리 16진수이고 앞뒤에 낱말 글자가 붙지 않은 것을 잡는다. rgb·rgba·hsl·hsla 함수도 잡는다. file이 두 허용 파일이면 색 판정을 건너뛴다.
- 움직임 판정은 `box-shadow`, `-gradient(`, `@keyframes`, `animation`, `transition` 속성을 잡는다.
- 이모지 판정은 `\p{Extended_Pictographic}`이다. 주석을 뺀 모든 글자에서 찾는다.
- TS·TSX의 인라인 style은 `style={{ … }}` 객체 글자 안의 정해진 키 값(문자열·숫자)을 본다. 숫자는 0만 통과한다. SVG JSX 속성(`fontSize={10}`)은 보지 않는다(U41, functional-spec 6절).
- 판정 함수는 표본 시험만으로 95% 이상을 덮는다(PATH_TARGETS, 소유 u37-style-foundation).

## 3. 색 시험 (LC6)

- 비교 대상은 `semantic-colors.css`와 `theme-values.ts`에 굳힌 hex다. 테마가 갱신되었는지는 토큰 이름 시험이 따로 잡는다. 토큰 이름 시험은 굳힌 hex가 설치된 테마의 그 토큰 값과 같은지 확인한다(NFR 검토 Minor).
- 최솟값을 기대값으로 고정한다. 대비 라이트 ≥ 3.0101, 다크 ≥ 3.7324, 8색끼리 ≥ 16.623, 플러그인과 ≥ 23.012, 의미 색과 ≥ 10.079다. 이 값들은 낮추지 않는다. 테마가 바뀌어 실패하면 멈추고 요청자에게 묻는다.
- (c)의 범위 주석을 시험 머리와 `GraphParts.tsx` 주석에 적는다. "사람 레인 색은 의사결정 탭 전용(요청자 NFR 요구 Q1 A)이다. 모델·에이전트 색과 같은 화면에 쓰려면 다시 고른다. 플러그인 비교는 탭이 달라도 보수적으로 남긴다(여유 23.0, 걸러 내는 후보 0)." 기능 설계 BR374.2의 (c)는 NFR3.371이 좁혔다(NFR 검토 Minor).
- 겹침 시험은 새로 고른 범위만 본다(NFR5.373). 이미 있던 겹침 둘은 범위 밖 목록에 적는다.

## 4. 실패 영역과 번지는 범위

| 구성 요소 | 잘못되면 | 범위 | 막는 방법 |
|---|---|---|---|
| LC1·LC3 | 모든 화면의 간격·색 | 높음 | 단위 시험(표 ↔ CSS 값 일치), 정적 시험, 기존 화면 시험·e2e·axe 라이트·다크 |
| LC4·LC5 | 규격 위반을 놓치거나 정상 코드를 막음 | 중간(개발 흐름) | 표본 시험(실패 표본 6, 통과 표본 5), 경로 95% |
| LC8 | 의사결정 탭 그래프 | 낮음(자리 하나) | 지연 자리 실패 처리, 그래프 e2e |
| LC10 | 화면 모양 | 중간 | 반올림 규칙 표대로만 바꾸고, 바뀐 기대값은 이유를 적되 단언 수는 유지 |

## 5. 바뀌는 기존 시험 (NFR5.371, 미리 보는 목록)

| 갈래 | 대상(예) | 바뀌는 것 |
|---|---|---|
| 히어로 글자 크기 | visual-kit 히어로 시험 | 28/24/20 → 32/24 |
| 색 변수 | U10 색 목록 시험, U28 의미 색 시험(허용 목록 2 → 0, 반복 단언 → 대체 단언 2), 비용 막대·품질 탭 시험 | 변수 이름·값 |
| ▶ 문구 | `tests/u7-demo`, `tests/u12-dashboard-hero`, `tests/u14-polish-fixes`, e2e u7·u14 | "▶ 시연 시작" → "시연 시작" |
| ⚠·⏸ 글리프 | AdoptionBadge·추적 배지 시험 | 기호 → 아이콘 요소 |
| 금지 문자열 | check-bundle 시험 | 1 → 2 |
| 그래프 지연 | 인텐트 상세 화면 시험, e2e u4 | 비동기 찾기 |
| PATH_TARGETS 수 | `tests/u10-visual-kit/server/vitest-config.test.ts` | 51 → 53(tokens.ts, style-rules.ts) |
