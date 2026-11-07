# 성능 설계 — U18 숫자 카드·대시보드 재배치

> 입력: 이 단위의 `nfr-requirements/performance-requirements.md`(NFR1.181~NFR1.184, NFR10.181), `functional-design/`(BR115~BR118), `inception/contract-design/contract-summary.md`(C37), `src/web/app-shell/visual/{MetricCard.tsx, visual-kit.css}`.
>
> 서버·요청 변경이 없는 단위라 성능 설계의 실체는 "CSS만으로 맞추는 글자 크기"와 "묶음 크기 지키기" 두 가지다.

## 1. 글자 크기 단계 축소 — CSS 컨테이너 쿼리 설계 (NFR1.183, NFR1.184)

- **구조**: 카드 바깥 래퍼가 컨테이너다. `.atlas-metric`을 컨테이너로 삼으면 `container-type: inline-size`의 크기 포함 때문에 카드 자신의 폭이 내용에 기대는 자리에서 0으로 무너질 수 있다(NFR10.182 적용 조건). 그래서:
  - 래퍼 `.atlas-metric-box`(새 클래스, MetricCard 루트를 감쌈)에 `container-type: inline-size`를 준다. 폭은 바깥(격자 칸·슬롯)이 정한다.
  - 값 줄 `.atlas-number`의 기본 글자 크기는 28px(컨테이너 쿼리 밖의 기본 규칙 — 미지원 브라우저의 점잖은 저하).
  - **문턱값 도출식(검토 M1 반영)**: `W(F)` = 최장 합격 값 `$1,234,567.89`(13자)가 글자 크기 F에서 차지하는 폭(코드 생성에서 chromium 실측 — tabular-nums 실제 자폭) + 카드 가로 안쪽 여백. 각 단계의 조건은 "그 글자 크기에서 13자 폭 ≤ 그 단계의 최소 컨테이너 폭"이다:
    ```css
    @container (max-width: calc(W(28px) - 1px)) { … font-size: 24px; }  /* 28px가 안 들어가는 폭부터 24px */
    @container (max-width: calc(W(24px) - 1px)) { … font-size: 20px; }  /* 24px가 안 들어가는 폭부터 20px */
    ```
    자폭 0.62em/자 추정으로 환산한 제안값: W(28)≈226+여백, W(24)≈193+여백, W(20)≈161+여백. 상수 두 개는 실측 W값으로 확정해 코드 요약에 도출 근거와 함께 적는다.
  - **20px 밑의 동작**: 값 줄은 20px에서도 `white-space: nowrap`을 유지한다(줄바꿈·말줄임 없음). 잘림 없음 보장은 "컨테이너 폭 ≥ W(20)"일 때까지다. 그래서 폭이 W(20) 아래로 내려갈 수 있는 모든 배치(인라인 배치, `Dashboard.tsx`의 `ColumnLayout minColumnWidth={160}` 칸 등 내용·격자에 따라 좁아지는 자리)는 래퍼에 `min-inline-size: W(20)`을 줘 바닥을 깐다. 다만 카드별 합격 값 집합이 다르다: 13자 보장은 통화 카드(비용 자리) 몫이고, 개수 카드(조직 n 등, ≤7자)는 자기 최장 값 기준으로 더 좁은 폭에서도 들어간다 — 측정 시험은 화면의 실제 값으로 카드마다 단언한다.
- **측정 훅 금지**: `ResizeObserver`·resize 리스너·측정 useEffect를 쓰지 않는다. 확인은 이중이다(NFR1.183): `src/web/app-shell/visual/` 원문 정적 검사 시험 + jsdom spy 시험.

## 2. AC3.1.3 측정 시험 설계 (NFR1.184)

- 끝-끝(chromium)에서 네 화면(대시보드 펼침 포함·인텐트 요약·비용·보고)의 모든 `.atlas-metric`에 대해:
  - **측정 전 준비**: 대시보드의 접힌 영역은 먼저 펼친다. 접힌 내용은 숨김 상태로 DOM에 남아 `scrollWidth`·`clientWidth`가 둘 다 0이라, 그대로 재면 빈 통과가 된다(검토 m4). 그래서 측정하는 모든 카드에 대해 먼저 "보임 + 폭 > 0"을 단언한 뒤 잰다.
  - 라벨 줄·보조 줄: `getComputedStyle` font-size·line-height가 화면 안 모든 카드에서 서로 같음.
  - 값 줄: font-size ∈ {28, 24, 20}px, `scrollWidth <= clientWidth`, 카드 높이 96~144px.
- **세 단계와 경계 폭 실행**: 샘플 값·앱 코드를 바꾸지 않고 시험 안에서 잰다.
  - 화면 측정: 자연 폭에서 각 카드의 실제 값으로 위 단언(대부분 28px 단계).
  - 경계 측정(검토 M1 근거 3): 시험이 `page.evaluate`로 실제 스타일시트가 적용된 탐침 노드(래퍼 + `.atlas-metric` + 13자 값)를 만들어, 폭을 각 문턱값 바로 아래(W(28)−1, W(24)−1)와 바닥(W(20))으로 놓고 font-size 24px·20px와 `scrollWidth <= clientWidth`를 단언한다 — 세 단계 모두 실제 CSS 계산으로 실행되고 최장 값이 각 단계의 최소 폭에서 확인된다.

## 3. 요청·렌더 비용 (NFR1.181, NFR1.182)

- 수 요약 줄·접힌 영역은 이미 받은 `/dashboard` 응답(`DashboardCounts`)과 자리 칸 데이터로 그린다 — fetch 추가 없음. 펼침은 React 상태 토글뿐이다.
- 접힌 내용은 `ExpandableSection` 기본 동작대로 숨김 상태로 DOM에 남는다 — 9개 카드는 가볍고(글자뿐) 첫 렌더 비용 증가는 무시 가능, 대신 펼침이 즉시다. 지연 마운트는 쓰지 않는다(복잡도만 늘고 AC2.1.2의 보이는 요소 기준 단언으로 중복 문제는 이미 풀림).
- 준비 신호는 `dashboard-summary-line`으로 옮긴다(같은 응답으로 그리는 첫 화면 요소, 한도·CI 배수 불변).

## 4. 진입 묶음 (NFR10.181)

- 순증가 0B 이하가 목표, 한도 709,610B가 강제 기준. 상쇄 수단: IntentCostSlot·GovernanceSlots·TraceSummaryLine·TrendLine의 직접 그리던 카드 마크업 제거, Dashboard.tsx의 `Cards` 그리드 제거.
- 코드 생성 마지막에 `check:bundle` 실측 → 전후 차이를 코드 요약에 기록(남은 단위의 여유 계획용).

## Assumptions & Open Questions

- 검토(NOT-READY, Major 1·Minor 6) 반영: 문턱값을 고정 제안값(220px·170px) 대신 도출식 W(F)로 정의하고 경계 폭 탐침 시험을 더함(M1), 측정 전 펼침·폭>0 단언(m4), "inert" 표현 교정(m4), W(20) 바닥(`min-inline-size`)의 적용 대상을 "폭이 W(20) 아래로 갈 수 있는 모든 배치"로 확장(M1 근거 4).
- [assumption] 자폭 0.62em/자는 추정이고 실제 자폭은 더 좁을 수 있다(그 경우 W값이 줄어 문턱값도 좁아진다). 도출식이 기준이므로 추정 오차는 코드 생성의 실측에서 자동으로 흡수된다.
