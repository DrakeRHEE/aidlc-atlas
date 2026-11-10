## Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-10T11:59:55Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/nfr-design/performance-design.md > 4. 묶음 > 진입(히어로) 행 | 진입 묶음 어림(약 +1,000B, 몫 +1,200B 안)은 DeltaChip·delta-format이 이미 진입 묶음에 있고 "pp 분기"만 더해진다는 전제에 서 있습니다. 실제로는 `src/web` 안에서 visual-kit 바깥의 어떤 화면도 `DeltaChip`·`delta-format`을 가져오지 않습니다(`grep -rn "delta-format\|DeltaChip" src/web`의 결과는 visual 폴더 안 파일과 U22 시험뿐이고, U24 `u10-value-insights`도 쓰지 않습니다). 그래서 지금은 트리 셰이킹으로 빠져 있고, 진입 묶음의 HeroSlot이 처음 쓰는 순간 두 파일 전체가 진입으로 들어옵니다. `DeltaChip.tsx` + `delta-format.ts`를 따로 묶어 줄이고 gzip하면 825B입니다(react·Cloudscape·문구·색·CSS는 외부로 뺀 값). 여기에 hero-chips.ts, 히어로 문구 4쌍, MetricCard·HeroMetricCard 변경까지 더하면 몫 +1,200B를 넘을 가능성이 큽니다. 멈춤 조건은 있지만, 그 조건의 후보(히어로 문구를 지연 쪽으로)가 스스로 "어렵다"고 적혀 있어 사실상 대안이 없습니다. | 어림표의 진입 행을 "DeltaChip·delta-format 전체 신규 진입(약 0.7~0.8KB)"으로 고쳐 다시 계산하세요. 몫을 넘을 때 쓸 수 있는 구체적인 대안도 미리 적어 두세요(예: 히어로 칩을 `React.lazy` 경계 뒤에 두고 같은 높이의 자리표시를 쓰는 안(U24 선례), U28·U29 몫의 재배분을 요청자에게 묻는 안). | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/nfr-design/performance-design.md > 2. 16주 규모 세계 | 요구 NFR1.251(`nfr-requirements/performance-requirements.md` 7행)은 측정 세계를 "16주에 걸쳐 **두 창 각각에** 설계 규모(2,000 인텐트·4만 실행·10만 이벤트)가 들어간 세계"로 정했습니다. 그런데 설계는 같은 전체 규모를 16주에 고르게 펼칩니다. 그러면 창마다 약 절반만 들어가므로 측정 대상이 요구와 달라집니다. 설계가 든 근거("모든 실행 훑기라 전체 크기가 좌우")는 캐시 없는 계산에는 맞을 수 있습니다. 하지만 캐시 라우트(마지막 주 입력의 밀도)와 비교 창 셀·비용 합의 일은 창 안의 밀도에 비례해서, 요구보다 가벼운 세계에서 한도를 재게 됩니다. 요구를 고친 기록도 없습니다. | 둘 중 하나로 맞추세요. (a) 생성기를 "창마다 설계 규모"(16주 동안 전체 4,000 인텐트 상당)로 부르도록 설계를 고칩니다. (b) 요청자와 함께 NFR1.251의 측정 세계 문장을 "전체 설계 규모를 16주에 펼침"으로 고치고, 그 근거를 요구 문서에 남깁니다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/nfr-design/performance-design.md > 1. 히어로 비교 창 계산 > 비용 증가 요인(캐시 맞음 10.1ms → 15~20ms 예상) | 캐시 칸 `prevLastWeek`는 기존 `lastWeekInputs`를 비교 창과 `now − 56일`로 부른 값입니다. 그런데 이 함수(`metrics.ts` 172~192행)는 "실행 끝 ≥ 마지막 주 시작"인 실행과 "발생 ≥ 마지막 주 시작"인 이벤트를 모두 담고, 비교 시점 뒤의 기록을 거르지 않습니다. 그래서 비교 창의 마지막 주 입력에는 그 주부터 지금까지 약 9주 치의 실행·이벤트가 다 들어가고, 매 요청 다시 계산하는 양은 "한 주 한 벌"이 아니라 전체의 절반을 넘습니다. 한도 200ms 안에는 들 것으로 보이지만, "소폭 증가" 어림과 캐시 설계의 전제는 근거가 없습니다(값은 `splitByWeeks`·`weekIndexOf`가 잘라 내므로 정확성 문제는 아닙니다). | 신설 순수 파일(hero-delta.ts)에서 `prevLastWeek`를 비교 시점 이전 기록(실행 시작 < 비교 시점, 이벤트 발생 < 비교 시점)으로 한 번 더 걸러 캐시에 넣으세요. 그렇게 하지 않을 거라면 어림을 실제 비율에 맞게 고치세요. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/nfr-design/performance-design.md > 1. 히어로 비교 창 계산 > "지금 − 56일"의 달력 기준 | 정한 방식("8주 앞 월요일 0시 + 이번 주 월요일 0시부터 지금까지의 경과")은 경과를 밀리초로 더하므로, 두 주의 길이가 다를 때(일광 절약 시간 전환 주 167h·169h) 같은 어긋남이 남습니다. 예를 들어 이번 주가 168h이고 비교 주가 167h인데 경과가 167.5h이면, 비교 시점이 다음 주 월요일 00:30이 되어 `heroWeeks`가 한 주 밀리고 현재 창의 첫 주와 겹칩니다. | 경과를 현지 벽시계 기준(요일·시각)으로 옮기거나, 비교 시점을 "비교 마지막 주의 끝(다음 월요일 0시) − 1ms"로 묶는 규칙을 더하세요. 단위 시험의 일광 절약 시간 사례에 "경과가 비교 주 길이를 넘는 경우"를 넣으세요. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/nfr-design/performance-design.md > 2. 16주 규모 세계 > 새 시간 시험 위치 | 새 시간 시험 `tests/u25-report-chips/server/hero-delta-scale.test.ts`는 보안·품질 설계 7절의 include(server 프로젝트 `tests/u25-report-chips/server/**/*.test.ts`)에 걸려, 바쁜 server 풀 옆에서 돕니다. 팀 규칙(team.md Testing Posture)은 흔들리는 시간 시험을 perf 프로젝트(`fileParallelism: false`, `vitest.config.ts` 233~249행)로 분리하는 것입니다. 계산량이 지금의 약 2배가 되는 시험의 실행 그룹을 설계가 정하지 않았습니다(기존 `hero-scale.test.ts`는 server 풀에 있습니다). | 새 시간 시험을 `tests/u25-report-chips/server/perf/`에 두고 server 프로젝트에서 제외한 뒤 perf 프로젝트에 넣을지, 기존 hero-scale 선례대로 server 풀에 둘지 정해 적으세요(U23 선례: `tests/u23-value-server/server/perf/**`). | New |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/nfr-design/security-design.md > 6. 문구 (NFR8.251) | 설계와 기능 설계(`frontend-components.md` 96~98행)는 visual-kit 키를 `u10.visual.delta.ppValue`(틀 "{value}%p")로 확정했습니다. 그런데 요구 NFR8.251(`security-requirements.md` 14행)은 아직 `u10.visual.delta.ppUnit` 한 쌍이라고 적고 있어, 코드 생성과 키 검사 시험이 어느 이름을 따를지 엇갈립니다. | 설계 6절에 "NFR8.251의 `ppUnit`은 FD에서 `ppValue`로 확정됨"을 적거나, 요구 문서의 키 이름을 `ppValue`로 맞추세요. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability --stage nfr-design | PASS (gaps 0, orphans 0, invalid 0, findings_count 0) | 추적표의 구조는 온전합니다. 위 발견은 내용(어림·측정 세계·계산 규칙)에 관한 것입니다. |
| esbuild 최소화 + gzip(`DeltaChip.tsx` + `delta-format.ts`, react·Cloudscape·문구·색·CSS는 외부) | 825B | 진입 묶음에 새로 들어올 두 파일의 대략적인 크기입니다. 큰 묶음 안에서는 압축이 더 잘 되므로 실제 증가는 약 0.6~0.8KB로 봅니다. 첫 번째 Major의 근거입니다. 참고: `npx`가 esbuild를 npx 캐시에 받았고, 프로젝트 의존은 바꾸지 않았습니다. |
| grep(`src/web`에서 DeltaChip·delta-format 사용처) | visual-kit 내부와 U22 시험뿐 | 지금 진입 묶음에 DeltaChip이 없다는 근거입니다. |

### Summary

계약 정정, 캐시 키 불변 논리, 경로별 기준 소유, 순환 없는 계약 가져오기(`value-metrics.ts`→`value-insights.ts` 단방향 확인)는 검증됐습니다. 남은 큰 위험은 두 가지입니다. 하나는 진입 묶음 어림이 DeltaChip·delta-format의 첫 진입을 빠뜨려 몫 +1,200B를 넘기 쉽다는 점이고, 다른 하나는 16주 측정 세계가 요구 NFR1.251의 "창마다 설계 규모"와 다르다는 점입니다. 두 Major 모두 코드 생성 전에 요청자가 정할 일입니다.

**Verdict:** READY
