## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-07
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261107-screen-plugins/inception/units-generation/traceability.json > coverage (US4.1, US4.2, US4.3, US13.1) | 이 네 스토리는 `unit-of-work-story-map.md`에서 각각 `U15; U16`, `U15; U16; U17`로 여러 단위에 걸리는데, `traceability.json`의 target은 `U15` 하나뿐이다. 그래서 추적 기록으로는 U16(카탈로그 카드, 설정 양식, 사내 도구 탭, 적용 상태 시연)과 U17(플러그인 단계 간트 시연)이 이 스토리를 맡았다는 사실이 보이지 않는다. 스토리 맵 쪽 "대응 확인"은 이 기록과 어긋난다. | 해당 네 행의 target을 스토리 맵과 같게 `U15; U16`, `U15; U16; U17`로 고치거나(`;` 구분 형식이 이 기록에서 허용되는지 확인), 행을 단위별로 나눈다. 고친 뒤 스토리 맵과 행 단위로 다시 대조한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261107-screen-plugins/inception/units-generation/unit-of-work-dependency.md > 의존을 두지 않은 근거 (U18과 나머지), unit-of-work.md > U18 구성 요소와 카드 규격 적용 > Assumptions & Open Questions | "U18은 MetricCard props를 지키니 다른 단위와 의존이 없다"는 근거는 U18이 공유 부품만 넓힌다는 전제다. 그러나 U18의 "카드 규격 적용"은 다른 단위가 맡은 파일을 직접 고친다. `GovernanceSlots`(U16이 프로젝트 상세 플러그인 칸 내용을 바꾸는 자리), `TraceSummaryLine`(U20의 `/trace` 화면), `IntentCostSlot`/요약 탭 카드(U17이 같은 IntentDetailScreens 간트를 고침), `TrendLine`/핵심 지표 카드(U21의 ReportsScreens)가 그것이다. 따라서 U18은 이 단위들과 같은 파일·같은 시험의 선택자를 함께 건드린다. 단위별로 따로 복사한 프로젝트에서는 각자 통과해도, 어느 쪽이 먼저 들어가든 나중 단위가 앞 단위의 화면 코드와 시험 기대값(team.md의 단언 수 유지 규칙 대상)을 고쳐야 한다. 겹침 목록에는 VisualKit과 위 표시줄만 있고 이 파일들은 빠져 있다. | (1) U18이 건드리는 다른 단위 소유 파일(`GovernanceSlots`, `TraceSummaryLine`, `IntentCostSlot`, `TrendLine`, 요약 탭 카드)을 "함께 만들 수 있는 묶음" 아래 겹침 목록에 더하고, (2) 이 파일들의 시험 기대값을 어느 단위가 고치는지 정한다. 또는 U16·U20·U21이 U18에 기대는 의존 간선을 추가하거나, U18의 카드 교체 범위를 U18이 소유한 화면으로 줄인다. (3) Assumptions의 "시험이 U18 없이도 통과한다"는 문장을 위 결정에 맞게 고친다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/units-generation/unit-of-work-dependency.md > 함께 만들 수 있는 묶음, unit-of-work.md > U21 | U21은 대시보드 900px 정리(FR11)와 대시보드 첫 로드 콘솔 오류 0건(FR12)을 끝-끝 시험으로 확인하는데, 대시보드 배치는 U18이 다시 짠다. U21이 U18 없이 먼저 들어가면 옛 배치에서 0건을 확인하고, U18이 오류를 되살릴 수 있다. 콘솔 오류 원인이 대시보드 카드나 앱 틀 어디 있을지는 아직 모른다. 간선은 U16·U19만 있다. | U21 → U18 간선을 더할지 판단해서 기록한다. 더하지 않으면 FR11·FR12 시험이 U18 이후 배치에서도 통과하는지 확인하는 책임을 어느 단위가 지는지 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/units-generation/unit-of-work.md > U20, U21 구현 메모·제약 | 경로별 95% 기준의 소유 단위 갱신이 U16(`rules/**`)과 U17(`gantt-rows.ts`)에만 적혀 있다. `vitest.config.ts` PATH_TARGETS에는 `src/server/u8-reports-analytics/calc/**`(소유 u8)와 `src/server/record-reader/trace.ts`(소유 u9)가 있다. U21의 확산 계산과 U20의 추적 상태 판정 순수 함수가 이 경로에 놓이면 해당 소유 단위 규칙(자기 시험만으로 경로 전체를 덮는 단위가 소유자)이 적용되는데, 두 단위 모두 이를 적지 않았다. U15도 `record-reader`에 파일을 더하므로 `trace.ts`와 겹치는지 확인이 필요하다. | U20과 U21의 구현 메모에 새 순수 함수가 놓일 경로와 그 경로가 PATH_TARGETS에 속하는지 적고, 속하면 소유자 갱신 여부를 U16·U17과 같은 방식으로 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/units-generation/unit-of-work.md > U15 샘플 데이터 | U15가 샘플 프로젝트·인텐트·감사 기록을 더하면 대시보드 개수, 탐색 트리, 추적 목록, 보고 숫자가 바뀌어 U18·U19·U20·U21의 시험이 쓰는 기대값에 닿는다. FR13.5는 "값만 고치고 이유를 남긴다"만 말하고, 다른 단위의 시험 기대값을 U15가 고치는지 각 단위가 새 숫자에 맞추는지 정하지 않는다. 이 네 단위는 U15에 간선이 없다. | U15 메모에 "다른 단위 시험의 샘플 의존 숫자는 U15 커밋이 고친다"를 적고, U18·U19·U20·U21의 새 시험은 샘플 총계를 하드코딩하지 말고 고정 선택 대상을 쓰도록 적는다. 또는 해당 의존 간선을 추가한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/units-generation/unit-of-work-story-map.md > 대응 확인 | "U17: 3"이라고 적었으나, 스토리 맵의 U17 행은 US6.1, US6.2, US8.1, US13.1로 네 개다. 합계(U15 4, U16 9, U17 3, U18 4, U19 5, U20 3, U21 3 = 31)도 27개 스토리와 다중 단위 행 수를 설명하지 않는다. | U17을 4로 고치고, 합계가 단위별 스토리 수의 합(다중 단위 행 중복 포함)임을 한 줄로 적는다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/units-generation/unit-of-work.md > 단위 목록 (U16 XL, U18 M) | U16은 구성 요소 5개, 서버 판정·카탈로그, 화면 탭 넷, 설정 양식, 프로젝트 칸, VisualKit 배지까지 담아 스토리 9개를 맡는다. 한 `main` 커밋으로 `npm run verify`를 통과시키기에 크다. 반대로 U18은 최소 8개 화면 파일에서 카드를 교체하고 이동한 시험의 단언 수를 유지해야 해 M으로는 작아 보인다. 요청자가 Q3 A로 분해를 승인했으므로 구조 문제는 아니다. | 코드 생성 전에 U16과 U18의 크기를 다시 가늠한다. 필요하면 U16의 설정 양식이나 프로젝트 칸을 분리할 수 있다는 점을 전달 계획에 남긴다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 의존 그래프 수동 검사 (YAML 7개 단위) | 순환 없음. 간선 4개(U16→U15, U17→U15, U21→U16, U21→U19) | DAG는 올바르다. 간선 4개는 모두 근거가 있다. 누락 의심은 위 Major 2와 Minor 1에 적었다. |
| 단위 ID와 디렉터리 대조 (unit-of-work, dependency, story-map) | u15~u21 모두 일치 | 문제 없음 |
| 스토리 27개 대조 (stories.md 대비 story-map, traceability.json upstream_ids) | 27개 모두 대응. target 불일치 4건 | 위 Major 1 |
| 구성 요소 소유 대조 (components.md 20개) | DirectoryQuery(변경 없음)를 뺀 19개 모두 단위에 배정 | 누락 없음 |
| 빌드 순서·임계 경로 권고 여부 | 권고 없음. "함께 만들 수 있는 묶음"은 위상 순서가 여럿임을 말하는 중립 서술 | 문제 없음 |

### Summary

DAG는 순환이 없고 간선 4개는 모두 타당하며 구성 요소와 스토리도 빠짐없이 단위에 배정됐다. 다만 추적 기록의 target 4건이 스토리 맵과 어긋나고, U18이 다른 단위의 파일을 직접 고치는데도 "의존 없음" 근거가 이를 다루지 않는다. 이 둘을 고치면 구현에 넘길 수 있다.
