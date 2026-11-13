# 기능 설계 질문 — U38 u38-shared-components

> 입력: `inception/units-generation/unit-of-work.md`(U38), `unit-of-work-story-map.md`(US6.1~US6.4), `inception/user-stories/stories.md`(AC6.1.1~AC6.4.4), `inception/refined-mockups/{mockups.md 0.1~0.4절·대시보드 절, interaction-spec.md TableViewToggle, design-system-mapping.md}`, 스타일 가이드(`knowledge/documents/intent-briefs/2026-11-12-style-guide.md` SG-13~SG-28), 지금 코드(`src/web/app-shell/visual/{HeroMetricCard,MetricCard,Sparkline,DeltaChip,delta-format}.ts(x)`, `visual-kit.css`, `src/web/app-shell/ShellLayout.tsx`, `tests/e2e/u25-report-chips/report-chips.spec.ts` 카드 높이 시험).
>
> 목업 단계에서 이미 정해진 것은 다시 묻지 않는다. 카드 밑 의미 줄은 없애고 용어 풀이는 라벨 옆 Popover(U43)로 간다. 표기는 `▲ 12%`·`▼ 4.6%p`·`— 변화 없음`·`신규`다. "표로 보기"는 `Button variant="inline-link"` 하나이고, 이 단위는 공용 부품만 만들며 다섯 자리에 거는 일은 U39~U42가 한다.

## Q1. 히어로 카드 높이 상한 (AC6.2.3, SG-19)

지금 e2e는 카드 틀(`.atlas-metric`) 높이를 144px 이하로 본다(U25, 기준점 132px). 새 순서(라벨 → 숫자 + 칩 → 보조 한 줄 → 스파크라인 32px 맨 아래)에서 의미 줄이 빠진다. 토큰으로 더하면 라벨 20 + 숫자 40 + 보조 16 + 스파크라인 32 + 간격(4 + 8 + 16) = 136px이다.

A. 상한 136px로 정한다. 토큰 합으로 정한 값이고, 코드 생성에서 900·1280·1600px × ko·en으로 잰다. 넘으면 값을 올리지 않고 멈춰서 묻는다.
B. 지금 144px 그대로 둔다.
C. 상한은 두지 않고 "한 줄의 카드 높이가 같다"만 본다.
X. Other (please specify)

추천: A. 의미 줄이 빠진 만큼 카드가 낮아지는 것이 SG-19의 뜻("다시 재고 새 값을 기록")이고, 토큰 합이라 근거가 분명하다. B는 이 단위의 개선을 시험이 잡지 못하고, C는 AC6.2.3의 "새 높이 상한"을 지키지 않는다.

[Answer]: A

## Q2. "크게 늘어남/줄어듦"의 기준 (AC6.2.5, SG-21)

칩은 서버가 판정한 `Delta { state, pct, unit }`만 받는다. 직전 값은 받지 않는다. 직전 값이 0이거나 없으면 서버가 이미 `신규`로 보낸다(`hero-delta.ts`).

A. 칩 안에서 `|pct| ≥ 1000`이면 "크게 늘어남/줄어듦"으로 쓴다. 999%는 백분율로 쓴다. 정확한 값은 칩 툴팁에 둔다. 서버와 계약(C43)은 바꾸지 않는다. 퍼센트포인트(`%p`)에는 이 규칙을 쓰지 않는다.
B. A에 더해 C43에 선택 필드 `previous`를 더하고, 지표마다 "직전 값 최소 기준"을 두어 그 미만이면 크게로 쓴다. U8·U23 서버를 함께 고친다.
X. Other (please specify)

추천: A. 직전 값이 아주 작으면 백분율이 1000%를 넘기 마련이라, 지금 보이는 "+5285%"·"+3366%"는 A만으로 모두 바뀐다. B는 서버 두 곳과 계약을 바꾸고 지표마다 기준 값을 새로 정해야 해서 이 단위의 범위(공용 부품)를 넘는다.

[Answer]: A

## Q3. 17개 화면의 한 줄 설명 (AC6.1.1, SG-13)

새 머리는 제목 + 한 줄 설명 + 오른쪽 행동 버튼이다. 지금 설명 줄이 없는 화면이 많다.

A. 이 단위가 화면마다 한 줄 설명(ko·en)을 쓰고 기능 설계 표에 적는다. 요청자는 코드 계획 승인 때 함께 본다. 기록에서 온 글자(인텐트·팀 이름)는 설명에 넣지 않는다.
B. 설명 줄은 이미 있는 화면만 보이고, 없는 화면은 비워 둔다(AC6.1.1을 "설명이 있으면 그 자리"로 읽음).
X. Other (please specify)

추천: A. AC6.1.1이 17개 화면 모두에 설명을 요구한다. 문구는 화면이 무엇을 보이는지 한 줄로 적는 정도라, 표로 모아 한 번에 보면 검토 부담이 작다.

[Answer]: A
