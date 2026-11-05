# 디자인 시스템 대응 — 시각화 개선 인텐트

> 입력: `mockups.md`, `interaction-spec.md`, `inception/requirements-analysis/requirements.md`(FR3.5, FR7.1~FR7.2, NFR3, NFR10), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`(`@cloudscape-design/components`, `@cloudscape-design/global-styles`, 지금 차트 부품 없음), 이 단계의 질문 Q4 A(Cloudscape 색 토큰), 지난 U4 그래프 코드(`src/web/u4-decisions-time/graph/`의 점 모양 표·사람 8색·점 간격 16).

## 1. 화면 요소 → Cloudscape 부품

| 화면 요소 | 부품 | 비고 |
|---|---|---|
| 탭(인텐트 상세 다섯, 보고) | `Tabs` | `activeTabId`를 주소 query와 묶음 |
| 히어로·요약 숫자 카드 | `Container` + `Box`(variant awsui-key-label / 큰 숫자) | 숫자에 `font-variant-numeric: tabular-nums`(공통 CSS 한 줄) |
| 스파크라인 | 직접 SVG(공통 화면 부품) | 높이 32px, 대체 [표로 보기] = `Table`(영역에 하나) |
| 반원 게이지 | 직접 SVG(공통 화면 부품) | Cloudscape에 반원 게이지 없음 |
| 상태·판정 배지 | `Badge` 모양의 공통 배지(2절 색 + 기호 + 글자) | `StatusIndicator`는 기호가 정해져 있어 ⊘·∅·⏸를 못 씀 |
| 추적 트리 | Cloudscape `TreeView`(설치본에 있음) 또는 직접 구현(WAI-ARIA tree) | 4절 |
| 간트·의사결정 그래프·미니맵·히트맵 | 직접 SVG | 지난 U4 그래프 그리기 방식을 이어 씀 |
| 도넛(모델·에이전트) | `PieChart` variant `donut`, `innerMetricValue` = 합계, 조각마다 `color` 지정(2절) | 차트 화면 조각 따로 불러옴 |
| 날짜별 비용 선 | `LineChart`, 선 색 지정(2절) | 같은 조각 |
| 추적 목록 비율 막대 | `ProgressBar` | 값 글자 함께 |
| 추적 목록 쪽 나누기 | `Pagination` | 한 쪽 50줄(`TABLE_PAGE_SIZE`) |
| 읽기 문제 상자 | `Alert` type warning + `ExpandableSection` | `mockups.md` 2.5.2 |
| 피드 필터 | `SegmentedControl`(사람 결정만 / 전체 보기) | |
| 설정 메뉴(Could) | `ButtonDropdown`(언어·테마·다시 읽기) | |
| 안내 카드 | `Alert` type info + 닫기 | 닫음 상태는 localStorage |
| 필터 영역 접힘(Could) | `ExpandableSection` | |
| 스켈레톤(Could) | 공통 CSS 자리 모양(`aria-busy`) | Cloudscape에 스켈레톤 없음 |
| 아바타(Could) | 직접 작은 원 + 이니셜, 미확인은 점선 원 | |
| 간트 툴팁 | `Popover` 모양의 직접 상자(포커스·마우스로 바로 열림) | Cloudscape `Popover`는 눌러야 열려 AC3.1.2와 맞지 않음 |

## 2. 공통 의미 색 (FR3.5, Must)

색은 Cloudscape 디자인 토큰으로만 고른다. 설치된 `@cloudscape-design/components` 3.0.1407은 토큰을 CSS 변수(`var(--color-…)`)로 준다. 공통 색 정의 파일 하나가 이름 → 토큰을 들고, 모든 단위가 그 파일만 쓴다(가져오기 경로는 코드 생성 때 정함). 라이트·다크 값은 Cloudscape가 바꿔 준다. 아래 대비 값은 그 설치본의 실제 값으로 계산했다. 바탕은 라이트 `#ffffff`, 다크 내용 바탕 `#161d26`이다.

**색 범위 나눔** — 한 범위는 한 가지 뜻에만 쓴다.

| 범위 | 토큰 | 뜻 |
|---|---|---|
| 페이즈 | 범주색 1~5 | 페이즈만 |
| 중립(뜻을 더하지 않는 바탕) | 상태 중립 | "세지 않음·나머지"(해당 없음, 판정할 수 없음, 도넛 "기타", 자동 승인 테두리). 이 색 혼자로는 아무 뜻도 전하지 않는다. 늘 기호·글자가 뜻을 맡는다 |
| 한 줄짜리 값(스파크라인·날짜별 비용 선·히트맵 진하기) | 범주색 6 | "이 지표의 값" |
| 모델·에이전트(도넛, Should US6.1부터) | 범주색 7~10, 16~20(순서대로). 아홉째부터는 "기타"로 묶고 상태 중립 | 모델·에이전트 이름 |
| 의사결정 종류 배지(피드·표) | 범주색 11~15 | 종류 |
| 상태·판정 | 차트 상태 토큰(그래픽) + 글자 상태 토큰(글자) | 상태 |
| 사람 레인(그래프 안) | 지난 U4의 사람 8색 그대로 | 사람. 그래프 안에서만 쓰고 늘 이름 글자와 함께 둔다. 그래프의 단계 경계·띠는 페이즈 색을 쓰지 않는다(회색 + 단계 이름). 그래서 같은 화면에서 뜻이 겹치지 않는다 |

**페이즈**

| 페이즈 | 토큰 | 라이트 대비 | 다크 대비 | 글자 |
|---|---|---|---|---|
| Initialization | `colorChartsPaletteCategorical5` | 3.01 | 3.73 | "초기화" |
| Ideation | `colorChartsPaletteCategorical1` | 3.29 | 3.74 | "아이디어" |
| Inception | `colorChartsPaletteCategorical2` | 5.01 | 6.21 | "인셉션" |
| Construction | `colorChartsPaletteCategorical3` | 3.02 | 3.91 | "구축" |
| Operation | `colorChartsPaletteCategorical4` | 5.00 | 6.21 | "운영" |

**상태·판정** (추적 트리·배지·게이지·간트 진행 중)

| 뜻 | 그래픽 토큰(대비 라이트 / 다크) | 글자 토큰(대비 라이트 / 다크) | 기호 | 글자 |
|---|---|---|---|---|
| 이어짐 / 판정 충족(Met) | `colorChartsStatusPositive` 3.03 / 6.22 | `colorTextStatusSuccess` 5.09 / 6.27 | ● / ✓ | "이어짐" / "판정: 충족" |
| 일부 이어짐(상위 줄) | 같은 성공 색, 반만 칠한 원 | `colorTextStatusSuccess` | ◐ | "일부 n/m" |
| 끊김 / 판정 충족 안 됨(Not Met) | `colorChartsStatusHigh` 6.02 / 6.21 | `colorTextStatusError` 5.23 / 6.72 | ✕ | "끊김: …" / "판정: 충족 안 됨" |
| 미룸(Deferred) / 판정 확인 안 됨(Unverified) | `colorChartsStatusLow` 3.02 / 8.71 | `colorTextStatusWarning` 6.13 / 11.69 | ⏸ | "미룸: …" / "판정: 확인 안 됨" |
| 해당 없음(N/A) | `colorChartsStatusNeutral` 3.34 / 5.08 | `colorTextStatusInactive` 5.57 / 6.86 | ∅ | "해당 없음: …" |
| 판정할 수 없음(건너뛴 단계) | `colorChartsStatusNeutral` + 점선 테두리 | `colorTextStatusInactive` | ⊘ | "이 계획에는 … 단계가 없음" |
| 진행 중 | `colorChartsStatusInfo` 4.03 / 6.21 | `colorTextStatusInfo` 4.97 / 7.44 | ⋯ | "진행 중" / "아직 만들어지지 않은 단계: …" |
| 알 수 없음 / 읽기 문제 / 단위 폴더 없음 | `colorChartsStatusMedium` 4.02 / 7.46 | `colorTextStatusWarning` 6.13 / 11.69 | ? / ⚠ | "알 수 없는 상태: …" / "읽기 문제 n" / "단위 폴더를 찾지 못함" |

- "판정할 수 없음"과 "해당 없음"은 같은 중립색이다. 둘은 기호(⊘ / ∅), 점선 테두리, 글자로 나뉜다. "알 수 없음"은 읽기 문제와 같은 주의 색이다. 둘 다 기록이 이상하다는 뜻이다.
- 간트의 승인 대기 구간은 그 페이즈 색의 빗금이다(빗금 사이는 내용 바탕색). 범례에 "승인 대기"라고 쓴다. 진행 중 막대 끝에는 `colorChartsStatusInfo` 화살표와 "진행 중" 글자를 둔다.

**의사결정 종류 배지** — 배지 바탕이 토큰이다. 배지 글자는 라이트에서 흰색, 다크에서 `#0f141a`다. 기호와 전체 이름을 같이 쓰고, 기호는 지난 U4 그래프의 점 모양과 같다.

| 종류 | 토큰 | 배지 글자 대비 라이트 / 다크 | 배지 |
|---|---|---|---|
| A 승인 | `colorChartsPaletteCategorical13` | 9.09 / 12.18 | ● A 승인 |
| R 변경 요청 | `colorChartsPaletteCategorical12` | 11.01 / 14.95 | ■ R 변경 요청 |
| a 답변 | `colorChartsPaletteCategorical11` | 9.06 / 12.23 | • a 답변 |
| D 지적 처리 | `colorChartsPaletteCategorical14` | 11.03 / 14.97 | ◆ D 지적 처리 |
| RV AI 리뷰 | `colorChartsPaletteCategorical15` | 9.02 / 12.21 | ⬡ RV AI 리뷰 |
| 자동 승인 | 바탕 없음, `colorChartsStatusNeutral` 테두리 | 글자 `colorTextStatusInactive` 5.57 / 6.86 | ○ 자동 승인 |

그래프의 점 색은 지난 U4대로 사람 레인 색이다. 종류는 모양과 글자로 구분한다.

**대비 기준을 못 넘을 때** — 위 표의 값은 모두 글자 4.5:1, 그래픽 3:1 이상이다. Cloudscape를 올려 값이 바뀌어 기준 아래로 내려가면 두 가지를 한다. 그 뜻의 그래픽에는 `colorTextBodyDefault` 1px 테두리를 더하고, 글자는 글자 상태 토큰을 쓴다. 라이트·다크 두 값을 계산하는 시험이 이 기준을 지키므로, 버전을 올리면 바로 드러난다.

## 3. 글자 크기·점 크기·간격

- 큰 숫자는 Cloudscape `Box` fontSize `display-l`(히어로), `heading-xl`(요약 카드)이다. 보조 글자는 `body-s`, 색 `colorTextBodySecondary`다.
- SVG 안 **읽는 글자**는 12px 이상이다(축·레인·단계 이름, 게이지 숫자, 히트맵 칸 수, 툴팁).
- 점·묶음 **안에 겹쳐 그리는 표식 글자**(A·R·a·D·RV, 묶음 개수)는 지난 U4처럼 9px까지 허용한다. 이 글자는 `aria-hidden`이다. 같은 뜻이 모양, 접근 가능한 이름, [표로 보기]에 모두 있어 정보를 혼자 맡지 않는다.
- 거리와 크기는 모두 **SVG 좌표 단위**(viewBox 폭 1000)다. 화면 픽셀이 아니다. 그리는 폭은 지난 U4 `layout.ts`대로 1000 − 이름 열 220 − 오른쪽 여백 24 = 756이다.
- 점과 묶음은 다음 순서로 그려 서로 겹치지 않는다. 점은 시각 위치에서 **밀지 않는다**(지난 U4의 16 간격 밀기는 이 그래프에서 쓰지 않음).
  1. 시각으로 정한 위치에서 같은 레인의 중심 거리 8 이하인 점을 묶는다(AC4.2.2).
  2. 그래도 이웃 표시와 중심 거리가 24(가장 큰 표시인 묶음의 지름)보다 가까우면, 왼쪽부터 차례로 그 둘을 하나의 묶음으로 합친다. AC4.2.2는 8 이하를 반드시 묶으라는 것이고, 더 묶는 것은 막지 않는다.
  3. 그래서 표시 사이는 늘 24 이상이다. 점 지름 14~20, 묶음 지름 24가 겹치지 않고, 오른쪽 끝을 넘는 표시도 없다. 레인당 표시는 756 ÷ 24 + 1 = 32개 이하라 AC4.2.3(W ÷ 8 = 125 이하)을 지킨다.
- 히트맵 칸은 28×24px, 칸 수 글자는 12px이다. 칸 바탕은 범주색 6을 활동 수에 비례해 0~40% 진하기로 섞는다. 상한 40%는 칸 글자(본문 글자색)가 라이트·다크 모두 4.5:1을 넘게 하려는 값이고, 같은 대비 시험이 확인한다.
- 카드 사이 간격은 Cloudscape `ColumnLayout` 기본값이다.

## 4. 새 의존

없다. 차트 부품(`PieChart`, `LineChart`)과 `TreeView`는 이미 설치된 `@cloudscape-design/components` 안에 있다. 추적 트리는 코드 생성 때 `TreeView`를 확인한다. 상태 배지, [더 보기], WAI-ARIA 키 조작(interaction-spec)을 모두 받으면 쓰고, 하나라도 안 되면 직접 만든다.

## Assumptions & Open Questions

- [assumption] 배지 글자색(라이트 흰색, 다크 `#0f141a`)은 토큰이 아닌 고정값이다. 같은 뜻의 Cloudscape 글자 토큰이 있으면 코드 생성 때 바꾼다.
- [assumption] 그래프는 지난 U4의 16 간격 밀기를 버리고 3절의 "24보다 가까우면 합침" 규칙을 쓴다. 점이 시각 위치에 그대로 그려져 지난 버전보다 정확해진다. 지난 U4 위치 시험의 기대값은 team.md 규칙대로 이유를 남기고 값만 고친다.
