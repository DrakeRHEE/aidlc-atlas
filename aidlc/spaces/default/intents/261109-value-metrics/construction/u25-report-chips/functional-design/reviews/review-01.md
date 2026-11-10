## Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-10T11:18:59Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/functional-design/frontend-components.md > 2.1 MetricCard / HeroMetricCard `valueAside` (그리고 functional-spec.md > Assumptions & Open Questions) | 설계는 "폭이 모자라면 칩이 다음 줄로 내려간다"를 정상 대체 동작으로 적었지만, 그렇게 되면 높이 상한(BR235.1)을 넘는다. 칩이 들어가는 `awsui-value-large` 값 줄은 실측 132px(라벨 20 + 값·보조 64 + 스파크라인 32 + 뜻 16)으로 보면 줄 높이가 약 48px이다(64 − 보조 16). 이 블록의 줄은 모두 같은 줄 높이를 가지므로, 칩이 한 줄 내려가면 카드가 약 +48px 커진다. 히어로는 약 180px, 보고 카드도 96~144px 범위를 벗어난다. 보고 6카드는 `ColumnLayout columns={3}`(ReportCharts.tsx 74행)라 900px에서 카드 폭이 좁다. 거기에 `$2,976.16`(28px 굵은 글꼴, `nowrap`)과 `▲ +2685% (전주)` 칩이 나란히 서면 줄바꿈이 일어날 가능성이 높다. 이 경우는 이미 U18 끝-끝 시험(dashboard.spec.ts 122~124행, 높이 96~144)에 걸린다. 지금 FD는 이 판단을 NFR 실측으로 미뤘지만, 줄바꿈을 허용하는 배치 자체가 상한과 맞지 않는다. | FD에서 줄바꿈 없는 배치 규칙을 정한다. 예를 들어 값 줄을 `nowrap` 가로 배치로 두고 폭이 모자랄 때 칩을 어디에 둘지 미리 정하거나, 보조 줄이 비어 있는 보고 카드(지금 16px 자리표시)에서는 칩을 보조 줄 자리(22px, +6px)에 둔다. 폭이 가장 좁은 경우(900px 보고 3열, ko·en의 가장 긴 칩)를 예시 계산으로 함께 적는다. 이 규칙이 Q2 A의 "같은 줄"을 바꾸는 것이면 요청자에게 묻는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/functional-design/rules.md > BR231.1 (그리고 functional-spec.md > 1절 "FD가 닫는 열린 항목") | 히어로 델타의 비교 창을 새로 정했다("지금 − 56일" 시각의 8주, 마지막 주는 같은 요일·시각까지). 그런데 이 단위의 질문 파일 머리말(functional-design-questions.md 7행)은 "이미 정해져 있어 묻지 않는 것: 히어로 비교 기간은 U23 BR216.2의 '직전 8주'"라고 적었다. U23 BR216.2도 "계약이 U23·U25로 넘긴 비교 기간 정의를 여기서 확정한다 … 그 직전 8주 창(같은 길이, 겹치지 않음)"이라고 이미 닫았다(u23 rules.md 273~283행). 요청자는 BR216.2 정의를 전제로 Q1~Q4에 답했는데, 정의가 바뀐 것은 질문 없이 rules.md의 가정 한 줄로만 남았다. 그 결과 같은 이름 "직전 8주"가 두 정의를 갖는다. 서버 코드에서도 `coreMetrics()`(index.ts 342~357행, `first − 1`까지 꽉 찬 8주)와 히어로 델타가 서로 다른 창을 쓴다. | 두 정의 중 하나를 고른다. 비용 합계의 주초 편향이라는 근거와 함께 요청자에게 묻고, 결정 결과를 질문 파일에 Q로 남긴다. BR231.1을 유지하면 U23 BR216.2와 계약 C40의 열린 항목이 히어로에는 이 정의가 적용된다고 바로잡히도록 소유 단위에 넘길 내용을 적는다. 또 칩 라벨이 같은 "직전 8주"여도 되는지도 함께 정한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/functional-design/rules.md > BR231.1·BR231.5 (서버 계산 경로) | "기존 함수 그대로, 캐시 키 그대로"라고만 적혀 있어 캐시가 맞을 때의 경로가 정해지지 않았다. 지금 `hero()`는 캐시가 맞으면 비용을 이번 주 하나만 묻는다(`cost.weekly(entry ? [thisWeek] : allStarts, lastDay)`, index.ts 296행). 비교 창은 마지막 주가 시각에 따라 움직이므로 요청마다 8주 비용과 `computeWeeks`가 다시 필요하다. 두 번째 비용 응답도 스냅샷 id 일치 검사(299행)에 넣어야 한다. 또 비용 문은 날짜(`lastDay`) 단위로만 자르므로, 비용 지표에서는 "같은 요일·시각까지"가 실제로는 "같은 날짜까지"가 된다. | 비교 창 값을 어떻게 얻는지 적는다(매 요청 계산인지, 지난 7주는 캐시하는지). 두 번째 비용 호출이 일관성 검사에 들어간다는 점과 비용은 날짜 단위로 자른다는 점을 규칙에 밝힌다. NFR 단계가 hero 계산 시간 한도(SLOW_HERO_MS 500ms)를 다시 확인하도록 넘긴다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C44 server-u8 행, "계약 소유 규칙" 292행 | 계약 요약은 server-u8의 기존 응답이 "C47의 선택 필드 추가 외 불변"이고, 기존 계약 파일은 C47·C45·C46 외에 바뀌지 않는다고 적는다. 그런데 이 설계(Q1 A)는 `value-metrics.ts`의 `HeroMetric`에 `delta?`를 더하고, 그 타입으로 `value-insights.ts`의 `Delta`를 가져온다(functional-spec.md 4절). 변경은 FD 안에만 적혀 있고, 계약 표에는 반영할 자리가 정해지지 않았다. NFR7의 허용 확장 범위 안이라 호환 문제는 없다. | 계약 요약에 C19 확장 행(또는 새 계약 번호)을 더하고, C44의 server-u8 행과 292행의 예외 목록에 히어로 `delta?`를 넣도록 FD에 명시한다. `value-metrics.ts`가 `value-insights.ts`를 가져오는 방향(순환 없음)도 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/functional-design/rules.md > BR231.4·BR232.1 | U23 BR216.1은 좋은 방향을 "비용이면 down, 아니면 up"으로 정했고 "보고 기간 응답(C47)에도 같은 기준"이라고 적었다. 이 단위는 Q3 A에 따라 사람 대기·사람 차례를 down으로, 진행 중·경과·결정 수를 중립으로 정해 그 기준과 다르다. 요청자가 승인한 결정이지만 U23 문서에는 반대 규칙이 그대로 남는다. | BR232.1의 출처에 "U23 BR216.1의 C47 문장을 이 규칙이 대신한다"를 적고, U23 쪽 문장을 정정할 항목으로 남긴다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/functional-design/rules.md > BR231.2 | 히어로 네 지표 중 셋은 퍼센트 값(27.7% 등)이다. 그런데 칩의 pct는 비율의 상대 변화율이다. 예를 들어 사람 차례가 27.7%에서 30%로 바뀌면 칩은 `▲ +8.3%`가 되어, 2.3%p 변화로 읽힐 수 있다. 또 비교 창 값이 0%(분모는 있음)일 때 "신규"가 되는데, 그 기간에도 자료는 있었으므로 낱말이 맞지 않는다. 둘 다 요청자에게 묻지 않은 표기 결정이다. | 퍼센트 지표의 변화를 상대 %로 보일지 %p로 보일지 정하고 근거를 적는다(필요하면 요청자에게 묻는다). 비교 값 0%일 때의 표기도 같이 정한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/functional-design/rules.md > BR234.2 ("일 단위 병기는 하지 않는다") | AC10.3.1은 "리드 문장과 지렛대 표기의 시간"에 일 단위를 병기하라고 한다. 이 단위의 히어로 지렛대 보조 문구는 병기하지 않는다. 목업(0.2절, 215·218행)은 "FD가 US10.3의 AC 문구를 이 적용 범위로 갱신한다"고 넘겼지만, 이 FD와 traceability.json에는 AC를 좁힌다는 기록이 없다. | FD 열린 항목에 "AC10.3.1은 히어로 지렛대 보조 문구에 적용하지 않음(높이 상한)"을 적고, US10.3 담당 단위가 AC를 고칠 때 함께 반영되도록 넘긴다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `aidlc engine sensor-traceability --stage functional-design --output-path .../u25-report-chips/functional-design/traceability.json` | PASS (`gaps: []`, `orphans: []`, `invalid_targets: []`, `findings_count: 0`) | 추적 구조(AC9개 커버, 역추적 BR12개)는 형식상 문제가 없다. 위 발견 사항은 형식이 아니라 내용(정의 충돌, 배치와 상한의 모순)에 관한 것이다. |

### Summary

보고 카드 결정표(BR233.2)는 기존 `deltaText` 동작과 행마다 맞고, 계약 C43·C47과 추적도 맞다. 승인 전에 따져 볼 점은 두 가지다. (1) 칩이 줄바꿈되는 대체 배치가 실측 줄 높이로 볼 때 144px 상한을 넘는다. (2) 히어로 비교 창이 U23 BR216.2와 질문 파일이 "이미 정해짐"이라 한 정의에서 질문 없이 바뀌었다. 둘 다 Major이고 Critical은 없다.

**Verdict:** READY
