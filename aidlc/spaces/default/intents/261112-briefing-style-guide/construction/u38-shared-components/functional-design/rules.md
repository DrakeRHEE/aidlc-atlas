# 업무 규칙 — U38 u38-shared-components

> 입력: `functional-design-questions.md`(Q1~Q3 모두 A), `inception/requirements-analysis/requirements.md`(FR6.1~FR6.3, FR6.5), `inception/user-stories/stories.md`(US6.1~US6.4), 스타일 가이드 SG-13~SG-28, `functional-spec.md`(2~6절), `frontend-components.md`.
>
> 이 판은 자문 검토(NOT-READY, Major 5·Minor 7) 뒤에 고친 판이다(Guard Policy off). 고친 곳: BR381.2(PageHeader 따로, h1 보장), BR381.4(first 2), BR384.1(표 전부 표), BR384.4(두 상태로 좁힘, 도입 전 값 유지), BR385.1(판 색 hex 두 블록, 점선, 채움 글자 색), BR385.2(neutral), BR386.1(고정 틀, 라벨 16), BR386.2(두 겹, 마지막 비어 있지 않은 점), BR386.3(periodLabel), BR386.4(반올림 뒤 기준, AC6.2.5 축소), BR387.1(aria-pressed 없음).
>
> 이 단위는 화면 단위(ui)다. 규칙은 공용 부품의 모양과 화면이 그 부품을 쓰는 법을 정한다. 숫자의 의미, 계산, API 응답은 바꾸지 않는다.

```yaml
rules:
  - id: BR381.1
    statement: 모든 화면의 본문 최대 폭은 1440px이다.
    category: constraint
    applies_to: ShellLayout
    trigger: 화면을 그릴 때
    logic: ShellLayout의 maxContentWidth 기본값이 CONTENT_MAX_WIDTH = 1440이다. 화면은 값을 넘기지 않는다. 대시보드의 DASHBOARD_MAX_WIDTH는 지운다. 더 넓은 창에서는 본문이 가운데에 놓인다.
    violation: e2e(1920px에서 본문 폭 > 1440px)
    source: FR6.1, SG-14
  - id: BR381.2
    statement: 모든 화면의 머리는 이동 경로 → h1 + 한 줄 설명 + 오른쪽 행동 버튼이다.
    category: policy
    applies_to: 경로 15개 화면(functional-spec.md 3절)
    trigger: 화면을 그릴 때
    logic: 공용 PageHeader(Header variant="h1"의 description·actions·counter)를 쓴다. PageHeader는 표와 따로 늘 그린다. 그래서 불러오는 중·오류·빈 목록에서도 h1이 하나 남는다. 목록 화면의 full-page 표 머리는 h2(개수·범위 설명)다. 인텐트 목록의 필터 구역은 h1과 표 사이 그대로다. 설명은 기록에서 온 글자가 아닌 고정 문구이고(Q3 A), 이미 있는 설명은 그대로 둔다.
    violation: e2e(h1 수, 머리 순서, 설명 없음)
    source: FR6.1, SG-13
  - id: BR381.3
    statement: 이동 경로의 첫 항목은 늘 "대시보드"다.
    category: policy
    applies_to: 이동 경로
    trigger: 화면을 그릴 때
    logic: 설정 화면은 [대시보드, 설정]이다. 대시보드 자신만 한 항목이다.
    violation: e2e(설정 이동 경로 첫 링크)
    source: SG-13
  - id: BR381.4
    statement: 넓은 표는 본문 폭 안에서 가로 스크롤하고 첫 열을 고정한다.
    category: constraint
    applies_to: 인텐트 목록, 추적, 비용 순위, 조직 탐색 인텐트 표
    trigger: 표가 본문보다 넓을 때
    logic: 이름 열까지 고정한다. 인텐트 목록·조직 탐색은 first 1, 추적(첫 열 펼침 단추)·비용 순위(첫 열 순위)는 first 2다. 가로 스크롤은 Cloudscape 표 자신의 것이다. 고정 열 폭 합이 표 폭의 절반을 넘으면 Cloudscape가 고정을 풀므로 고정 열에는 최소 폭만 둔다.
    violation: e2e(첫 열이 스크롤 뒤에도 같은 자리)
    source: FR6.5, SG-14
  - id: BR384.1
    statement: 목록 화면의 표는 full-page, 컨테이너 안의 표는 embedded다.
    category: policy
    applies_to: 인텐트 목록·추적·문서(full-page), 컨테이너 안 표(embedded)
    trigger: 표를 그릴 때
    logic: 의사결정 검색 결과 표와 다른 컨테이너에 들지 않은 표는 container 그대로다. 표 전부의 지금 → 새 변형은 functional-spec.md 4절 표다.
    violation: 단위 시험(표 변형)
    source: FR6.5, SG-25
  - id: BR384.2
    statement: 숫자 열은 오른쪽 정렬과 tabular-nums다.
    category: constraint
    applies_to: 표의 숫자 열(functional-spec.md 4절)
    trigger: 숫자 칸과 그 머리를 그릴 때
    logic: NumberCell·NumberHeader가 atlas-num-cell 블록(text-align end, tabular-nums)으로 감싼다. 막대 칸은 대상이 아니다.
    violation: 단위 시험(클래스), e2e(오른쪽 끝 맞춤)
    source: FR6.5, SG-25
  - id: BR384.3
    statement: 값이 없는 칸은 "—" 한 가지다.
    category: constraint
    applies_to: 표 칸
    trigger: 값이 없을 때
    logic: EMPTY_CELL("—", 화면 읽기는 "값 없음")을 쓴다. 빈 글자 '' 칸과 따로 쓴 대시를 바꾼다. 칸 하나만의 이유 글자("가격 모름", "시간 정보 없음", "버전 정보 없음")는 값이라 그대로 둔다.
    violation: 단위 시험(빈 칸 글자)
    source: FR6.5, SG-26
  - id: BR384.4
    statement: 한 줄의 여러 칸이 같은 이유로 비면 그 이유는 한 번만 보인다.
    category: policy
    applies_to: 추적 목록의 두 상태(추적 정보 없음, 아직 추적 안 됨)
    trigger: 그 상태의 줄을 그릴 때
    logic: 이름 칸 옆에 엷은 StatusBadge 하나(trace.not-applicable·trace.in-progress)를 두고 나머지 칸은 "—"다. 도입 전 줄은 값(n/m, 끊김 수)이 있는 줄이라 칸을 바꾸지 않고, 이름 옆 배지만 엷은 StatusBadge(trace.deferred)로 바꾼다(직전 인텐트 U26의 "숨기지 않고 보인다" 규칙).
    violation: e2e(줄 안의 이유 글자 수 1)
    source: FR6.5, SG-26
  - id: BR384.5
    statement: 게이지 칸은 막대와 "n/m · p%"가 한 줄이다.
    category: constraint
    applies_to: 추적 목록 NFR Met 칸
    trigger: 칸을 그릴 때
    logic: GaugeCell. p = round(n/m×100)(지금 ProgressBar 값과 같음). m = 0이면 "—". role meter와 aria 값.
    violation: e2e(막대와 글자의 세로 가운데 차이, 줄 수)
    source: FR6.5, SG-27
  - id: BR384.6
    statement: 1440px에서 조직 탐색 인텐트 표의 열이 잘리지 않는다.
    category: constraint
    applies_to: u1 IntentList 표
    trigger: 1440px 폭
    logic: "소속" 열은 줄바꿈을 허용하고(wrapLines) 다른 열은 최소 폭을 둔다. 마지막 열의 오른쪽 끝이 표 영역 안이다.
    violation: e2e
    source: FR6.5, SG-28
  - id: BR385.1
    statement: 배지는 채움과 엷음 두 무게뿐이다. 채움은 사람이 행동해야 하는 것(R, D, 오류, 막힘)이다.
    category: policy
    applies_to: DecisionKindBadge, StatusBadge, DeltaChip, TintedBadge
    trigger: 배지를 그릴 때
    logic: 채움은 배경 = 의미 그래픽 색, 글자 = 채움 글자 색(종류는 --atlas-t-kind-*, 상태는 처음 그리는 단위가 --atlas-fill-text-*를 더함). 엷음은 배경 = --atlas-tint-<의미>, 글자 = --atlas-tint-text-<의미>, 테두리 없음(trace.cannot-judge만 1px 점선). 판 색은 컨테이너 배경 위에 그래픽 색 14%를 sRGB로 섞은 hex를 theme-values.ts에 굳히고 semantic-colors.css의 라이트·다크 두 블록에 모두 선언한다(:root 한 곳의 color-mix는 다크에서 틀림).
    violation: 단위 시험(무게별 스타일)
    source: FR6.3, SG-22
  - id: BR385.2
    statement: 행동이 필요 없는 채움 배지는 엷음으로 바꾼다.
    category: policy
    applies_to: functional-spec.md 5절 표의 열 곳
    trigger: 그 배지를 그릴 때
    logic: TintedBadge가 넘기는 의미는 neutral이다. 사람 화면 출처(git·매핑표), 설정 "샘플", "봇", SelfRepoBadge가 같은 모양이고 출처 글자에 괄호가 없다. 특이점·거버넌스 심각도 배지, 절감 "(추정)", 기여 배지, 플러그인 단계 테두리는 이 규칙 밖이다.
    violation: 단위 시험(사람 화면 출처 배지 둘의 모양이 같음)
    source: SG-22
  - id: BR385.3
    statement: 엷은 판 위의 글자는 라이트·다크 모두 4.5:1 이상이다.
    category: validation
    applies_to: 모든 --atlas-tint-<의미>와 --atlas-tint-text-<의미> 쌍
    trigger: 색 값을 정하거나 바꿀 때
    logic: 판 색 = 컨테이너 배경 위에 그래픽 색 14%. 못 미치면 판 비율은 두고 그 의미의 글자 색만 같은 계열의 한 단계 진한(라이트)·밝은(다크) 색으로 고른다. 잰 최솟값은 시험 기대값으로 굳히고 낮추지 않는다.
    violation: 대비 시험 실패
    source: FR6.3, SG-23
  - id: BR386.1
    statement: 히어로 카드는 라벨 → 숫자 + 칩 → 보조 한 줄 → 스파크라인 순서이고, 높이는 136px 이하로 한 줄에서 같다.
    category: constraint
    applies_to: HeroMetricCard, MetricCard
    trigger: 카드를 그릴 때
    logic: 의미 줄은 화면 읽기 설명(aria-describedby)으로만 남는다. 보조는 한 줄이고 넘치면 말줄임이다. 히어로 틀(.atlas-metric)은 block-size 136px 고정이고 스파크라인은 margin-block-start auto로 맨 아래다. 그래서 스파크라인이 없는 상태도 높이가 같다. 내용 합은 라벨 16(small) + 숫자 40 + 보조 16 + 스파크라인 32 + 간격 28 = 132다(Q1 A의 상한 136 안). 900·1280·1600px × ko·en으로 잰다. 넘으면 올리지 않고 멈춰서 묻는다.
    violation: 단위 시험(순서), e2e(높이)
    source: FR6.2, SG-17, SG-19
  - id: BR386.2
    statement: 스파크라인은 폭 100%·높이 32px로 카드 맨 아래에 있고, 마지막 점만 보인다.
    category: constraint
    applies_to: Sparkline
    trigger: 그릴 때
    logic: 마지막 점은 마지막의 비어 있지 않은 값이고, 이번 주 진행 중이면 속이 빈 점이다. 나머지 점은 호버·키보드 포커스(tabIndex 0) 때 보인다(data-last false는 opacity 0). 선 겹(viewBox, preserveAspectRatio none)과 점 겹(viewBox 없는 SVG, circle cx %·cy px)을 겹쳐 그려 늘려도 원이 둥글다.
    violation: e2e(크기·위치·보이는 점 수)
    source: FR6.2, SG-18
  - id: BR386.3
    statement: 델타 칩 표기는 "▲ 12%", "▼ 4.6%p", "— 변화 없음", "신규"다.
    category: constraint
    applies_to: DeltaChip, delta-format
    trigger: 칩을 그릴 때
    logic: 숫자 앞 부호는 없다(화살표와 상태 말이 방향). 반올림은 지금 규칙(정수, %p는 소수 한 자리). 기간 표시는 맨 뒤("▲ 12% (전주)"). 색은 좋음·나쁨·중립(방향 아님). 칩은 엷은 무게다.
    violation: 단위 시험(입력 → 표시 표)
    source: FR6.2, SG-20
  - id: BR386.4
    statement: 단위가 퍼센트이고 반올림한 |pct|가 1000 이상이면 "크게 늘어남"·"크게 줄어듦"으로 쓴다.
    category: calculation
    applies_to: delta-format
    trigger: up·down 상태의 칩
    logic: 정확한 값은 칩 옆 정보 아이콘 Popover에 있다(메모가 있으면 같은 Popover 안 정확한 값 줄 → 메모 줄). 999.4는 "999%", 999.5는 크게. 퍼센트포인트에는 쓰지 않는다. 서버와 C43은 그대로다. AC6.2.5의 "직전 값이 기준 미만" 조건은 Q2 A로 쓰지 않는다(직전 값 0·없음은 서버가 신규로 보냄).
    violation: 단위 시험(999.4, 999.5, 1000, -1000, %p 2000, periodLabel)
    source: FR6.2, SG-21
  - id: BR387.1
    statement: "표로 보기"는 공용 TableViewToggle 하나다.
    category: policy
    applies_to: 차트와 표를 바꾸는 자리(거는 일은 U39~U42)
    trigger: 차트 자리를 그릴 때
    logic: Button variant inline-link, 글자 "표로 보기"/"차트로 보기"(글자가 바뀌므로 aria-pressed는 쓰지 않음), aria-controls는 nativeButtonAttributes로, 바뀐 뒤 aria-live polite 한 줄, 초점은 버튼에 남음. 데이터가 없으면 부르는 쪽이 그리지 않는다.
    violation: 단위 시험
    source: mockups Q4 A, SG-36
```

## 규칙과 시험

| 규칙 | 시험 |
|---|---|
| BR381.1~381.4 | e2e(머리·폭·첫 열 고정) |
| BR384.1~384.3 | 단위(표 변형, 숫자 칸, 빈 칸) |
| BR384.4~384.6 | e2e(추적 목록, 게이지, 조직 탐색 1440px) |
| BR385.1~385.2 | 단위(무게, 사람 화면 출처) |
| BR385.3 | 대비 시험(server) |
| BR386.1~386.4 | 단위 + e2e(카드 높이, 스파크라인) |
| BR387.1 | 단위 |
