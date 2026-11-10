## Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-10T11:48:25Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/nfr-requirements/performance-requirements.md > NFR1.251 검증 열 | 검증 수단이 "기존 `hero-scale.test.ts` 세 시험 녹색(같은 한도)"인데, 그 시험의 규모 데이터는 `tests/u12-dashboard-hero/fixtures/hero-world.ts` 4행 주석대로 "spread over the eight weeks before NOW" — 지금 창 8주 안에만 있다. BR231.1의 비교 창(지금 − 56일까지의 8주)은 이 데이터에서 거의 비어 있으므로, 비교 창 계산(셀 계산·두 번째 비용 응답의 주별 합)이 실제로 더하는 일이 측정되지 않는다. "약 2배(약 220ms)"라는 기대값도, 2,000 대 200 비(10.46 / 한도 12)가 유지된다는 가정도 이 시험으로는 확인되지 않은 채 녹색이 된다. 실제 사내 기록(16주 이상 쌓인 기록)에서 처음 드러날 수 있다 | NFR1.251에 "비교 창에도 설계 규모 데이터가 들어 있는 상태에서 잰다"를 요구로 적는다. 예: 16주에 걸친 규모 세계(지금 창과 비교 창 각각 설계 규모)를 새 fixture 변형으로 더하고, 캐시 없음 계산 500ms·라우트 1초·캐시 라우트 200ms·크기 비 12배를 같은 한도로 그 데이터에서도 잰다. 기존 세 시험과 `[40_000, 100_000]` 단언은 그대로 두고 더하는 방식으로(단언 수 유지), 시험 위치는 U12 소유 경로 규칙에 맞춘다 | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/nfr-requirements/security-requirements.md > NFR3.252 (a) 히어로 칩 배치 기준과 Assumptions 첫 항목 | (1) "칩 경계 상자의 위·아래가 값 줄 안"은 칩이 값 줄 요소의 자식이면 줄이 바뀌어도 늘 참이 되고(줄이 바뀌면 값 줄 상자가 함께 커짐), 가로 방향 기준이 없다. `visual-kit.css` 232~237행의 `.atlas-number`는 `white-space: nowrap`이고, U18 규격 (c)(`dashboard.spec.ts` 92행)는 숫자 span 너비 − 값 줄 너비만 재므로, 칩이 카드 오른쪽 밖으로 넘치거나 잘려도 지금 기준 중 어느 것도 실패하지 않는다. 글자 단계(28→24→20, 컨테이너 질의 W(F))도 숫자가 카드 폭 전체를 쓴다고 보고 정한 값이라 칩이 옆에 오면 그 전제가 바뀐다. (2) 가정 "U18 규격 (a)는 보조 줄 상자 자신을 읽는다"는 칩이 값 Box **안에** 그려질 때만 맞다. `dashboard.spec.ts` 80행은 `valueRow.nextElementSibling`을 보조 줄로 읽으므로, `valueAside`가 값 Box의 형제로 들어가면 칩의 글꼴·줄 높이가 보조 줄로 읽혀 히어로와 다른 카드 사이에서 (a)가 깨진다 | NFR3.252 (a)를 측정 가능한 모양으로 고친다: 칩의 세로 중심이 숫자 span(`.atlas-number`) 상자 안에 있고, 칩 오른쪽 끝 ≤ 카드 안쪽 오른쪽 끝(가로 넘침 0), 숫자 span이 잘리지 않음(span 오른쪽 끝 + 간격 ≤ 칩 왼쪽 끝)을 900·1280·1600px, ko·en, 가장 긴 경우에서 잰다. 그리고 `valueAside`가 값 Box(`.atlas-number`의 부모) 안에 그려져야 한다는 DOM 위치 조건을 요구로 적어, U18 시험이 고치지 않고 그대로 통과한다는 가정의 근거로 삼는다 | New |
| R-03 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/nfr-requirements/security-requirements.md > NFR9.251 이미 등재된 경로 목록 | 소유 단위 규칙을 화면 파일 네 개(`hero-format.ts`·`trend-format.ts`·`MetricCard.tsx`·`delta-format.ts`)에만 적용했고, 서버 쪽 소유 경로를 빠뜨렸다. `vitest.config.ts` 57~58행: `value-metrics/{metrics,weeks}.ts`는 `u12-dashboard-hero`, `value-metrics/{trend,activity}.ts`는 `u13-cost-report-charts`가 소유한다. BR231.1은 히어로 창 함수(`weeks.ts`의 `heroWeeks`)와 계산 함수(`metrics.ts`)를 다시 쓰고, BR232.1의 좋은 방향 표는 `PeriodDelta`를 만드는 `trend.ts`에 들어갈 가능성이 크다. 이 파일들에 더한 코드의 시험을 `tests/u25-report-chips/`에만 두면 U12·U13 소유 단위 실행에서 95%가 깨져 `npm run verify`가 멈춘다 | NFR9.251 목록에 `value-metrics/{metrics,weeks}.ts`(u12)와 `value-metrics/trend.ts`(u13)를 더하고, 그 파일에 더하는 코드의 시험은 각각 `tests/u12-dashboard-hero/`·`tests/u13-cost-report-charts/`에 둔다고 적는다. 아니면 새 코드를 소유 없는 `index.ts`에만 둔다고 명시한다 | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/nfr-requirements/performance-requirements.md > NFR1.252 검증 열 | "화면 시험에서 C40 요청 0회 단언"이 어느 시험인지 정하지 않았다. 대시보드에는 U24 부품(`use-value-insights` 훅, 커밋 64e5275)이 이미 `/value/insights`를 부르므로, 페이지 수준(e2e) 시험에서 0회를 단언하면 늘 실패한다. 이 요구가 뜻하는 것은 "web-u8 히어로 부품이 C40을 부르지 않는다"이다 | 검증을 "web-u8 히어로 부품의 jsdom 화면 시험에서 `/value/insights` 요청 0회"로 좁히고, e2e에서는 "히어로 요청(`/metrics/hero`)이 데이터 버전당 1회로 그대로"만 단언한다고 적는다 | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/nfr-requirements/security-requirements.md > NFR7.251 계약 요약 갱신 시점 | 지금 `contract-summary.md` 260행("기존 라우트·응답은 C47의 선택 필드 추가 외 불변")과 292행("기존 계약 파일은 C47 … 외에 불변")은 이 단위가 더하는 C19 히어로 `delta?`와 C40 `Delta.unit?`를 허용하지 않는다. NFR7.251은 이 정정을 코드 생성으로 미루므로, NFR 설계 단계 동안 공유 계약과 이 단위의 요구가 서로 다르다. 순환 import는 없다(`value-insights.ts`·`value-metrics.ts` 둘 다 다른 계약 파일을 가져오지 않음, 확인함) | 승인할 때 이 차이를 알고 승인하거나, 계약 요약 정정(C19 확장 행·예외 목록)을 코드 생성보다 앞서 NFR 설계 산출물에 적는다 | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability --stage nfr-requirements | PASS (`gaps` 0, `orphans` 0, `findings_count` 0) | 추적표는 구조상 완전하다. 위 지적은 추적 누락이 아니라 검증 수단이 실제로 요구를 확인하는지에 대한 것이다 |
| `tests/u12-dashboard-hero/server/hero-scale.test.ts` 코드 확인(브리프의 실측값 사용, 다시 돌리지 않음) | 한도 500·1,000·200ms, 비 12배, CI 2배(`FACTOR`), 데이터는 지금 8주에만 분포 | 기준값은 맞지만 비교 창이 비어 있어 NFR1.251의 증가분을 재지 못한다(첫 Major) |
| 묶음 산술(`check-bundle.mjs`, U24 NFR10.241) | 709,610 − 707,450 = 2,160B 남음, U25 +1,200 → 708,650B, U28·U29 몫 800B를 더해도 709,450B로 한도 안 | NFR10.251의 몫 배분은 앞뒤가 맞는다 |

### Summary

요구 대부분은 기존 한도를 그대로 이어받아 구현 가능하고, 묶음 몫·계약 순환·추적에는 문제가 없다. 다만 히어로 성능 검증이 비교 창이 빈 데이터로 돌고, 히어로 칩 배치 기준이 넘침·잘림을 잡지 못하며, 서버 쪽 경로별 기준 소유 규칙이 빠져 있다. 이 세 가지는 승인 전에 고려할 만하다.

**Verdict:** NOT-READY
