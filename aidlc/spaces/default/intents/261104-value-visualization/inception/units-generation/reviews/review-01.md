## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-05
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/inception/units-generation/unit-of-work.md > U10 책임, U13 의존 이유(unit-of-work-dependency.md), U14 구성 요소·Assumptions | 모델·에이전트 색의 주인이 갈린다. U10은 공통 색 정의에 모델·에이전트를 넣고 U13 도넛이 U10의 그 색을 쓴다고 적었다. 그런데 요구사항 FR7.2와 US7.2는 "모델·에이전트 색을 공통 색 정의에 더한다"를 Could(U14)의 일로 두었고, U14 가정은 "U13이 없어도 할 수 있다"고 적었다. U14에서 색을 더하는 것이 맞다면 U13은 U10만으로는 도넛 색을 얻지 못하고 U13 -> U14 간선이 없어서 따로 만든 사본에서 시험이 깨진다. U10에서 정의하는 것이 맞다면 U14의 "색 넓히기"는 지난 화면(비용·거버넌스)에 적용하는 일뿐이다. 문서가 어느 쪽인지 정하지 않았다. | 모델·에이전트 색 정의를 U10에서 하는지 U14에서 하는지 하나로 적는다. U10이면 FR7.2의 "더한다"를 U14의 지난 화면 적용으로 좁혀 쓰고 US7.2 단위 메모도 맞춘다. U14이면 U13의 도넛 색을 U13 안 임시 색으로 두거나 U13 -> U14 간선을 더하고 U10 책임과 의존 이유 표를 고친다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261104-value-visualization/inception/units-generation/unit-of-work-dependency.md > 의존 그래프, U14 간선 | U14에서 빠진 간선이 있다. AC7.1.1은 "모든 숫자 카드"를 세 줄 규격(라벨/큰 숫자/보조 정보)으로 통일하라고 하는데, 그 안에 U12가 만드는 히어로 카드 넷과 U13의 증감 카드가 들어간다. 스토리 문서도 "US7.1은 US2.1 뒤"라고 적었다. 그러나 U14는 U10과 U11에만 의존한다. 서로 의존이 없다고 한 U12와 U14는 둘 다 DashboardScreens의 배치를 고치므로, 따로 만든 사본에서는 U14가 히어로 카드를 보지 못해 AC7.1.1을 닫을 수 없다. 같은 방식으로 U14의 "색 넓히기"는 U13이 새로 만든 CostScreens를 같이 고친다. | U14가 U12·U13의 카드를 대상으로 하는지 정한다. 대상이면 U14 -> U12 (필요하면 U13)을 간선과 YAML에 더하고 "같이 만들 수 있는 단위" 목록을 고친다. 대상이 아니면 AC7.1.1의 "모든"이 U14 단위에서 가리키는 화면 목록을 적고, U12·U13의 카드는 U10 숫자 카드 부품이 이미 규격을 지킨다는 확인 시험을 U12·U13 쪽에 둔다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/units-generation/unit-of-work.md > "코드 폴더와의 관계"와 U10~U14 시험 위치, vitest.config.ts PATH_TARGETS | 시험 위치가 U9 외에는 정해지지 않았다. vitest.config.ts의 include 목록은 `tests/uN-...` 폴더를 하나씩 적고, 단위 한정 실행은 `/^tests/(ud-[a-z-]+)/`로 단위를 알아본다. `d`가 한 자리라서 `tests/u10-...`부터 `tests/u14-...`는 인식되지 않고, 한정 실행에서 5개 경로 기준 95%가 모두 적용되어 다른 단위 경로 때문에 실패한다. U10의 TimeRules(`src/shared/time-rules/**`)와 U12·U13의 `src/server/u8-reports-analytics/calc/**`·`src/server/u5-cost/ledger/**` 95% 기준은 소유자가 u4·u8·u5로 적혀 있어 새 단위의 시험으로는 검사되지 않는다. 새 시험 폴더를 include에 더하지 않으면 시험이 조용히 돌지 않는다. | 단위 설명에 U10~U14의 시험 폴더 이름과 Vitest include 변경을 U9처럼 적고, 두 자리 번호를 알아보도록 정규식을 `d+`로 바꾸는 일과 95% 경로 기준의 소유자 표 갱신(또는 "전체 실행에서만 검사")을 코드 생성 몫으로 명시한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/units-generation/unit-of-work-dependency.md > 같이 만들 수 있는 단위 | 서로 의존이 없다고 한 단위들이 같은 파일을 고친다. 실제로 겹치는 곳은 `register.ts`와 메시지 카탈로그(U9·U14), vitest.config.ts·eslint.config.js(U9 등), DashboardScreens 배치(U12·U14), CostScreens(U13·U14), U5 비용 문 `index.ts`(U12·U13), 앱 틀 사이드바(U9의 "추적" 메뉴, U14)다. 문서는 "통과해야 한다"만 적고 어디가 겹치는지, 어떻게 합칠지는 적지 않았다. 팀은 혼자 개발하며 `main`에 바로 커밋하므로 위험은 크지 않지만, 사본을 따로 만들면 충돌 해결이 단위마다 조용히 끝나고 기대값이 서로 어긋날 수 있다. | 겹치는 파일 목록을 한 줄씩 적고, 겹치는 쪽이 나중에 합칠 때 쓸 규칙(예: 나중 커밋이 앞 커밋의 시험 기대값을 이유와 함께 고침)을 한 문장으로 더한다. 순서는 정하지 않는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/units-generation/unit-of-work.md > U11 책임 "시연 장면 1~8 끝-끝", U12·U13 책임 | 시연 장면 끝-끝 확인(NFR7, US5.3)이 U11에만 걸려 있다. 장면 1(대시보드 카드)은 U12·U14가, 장면 5(`u5-share-model`)는 U13·U14가 바꾸는 화면이다. U11이 끝난 뒤 이 단위들이 장면을 깨뜨려도 U11의 시험은 이미 끝나 있다. U13 메모만 장면 5를 언급한다. | U12의 시험 목록에 장면 1, U14의 시험 목록에 장면 1·5의 끝-끝 확인을 더한다. 또는 U11 책임을 "장면 3·4·6"으로 좁히고 8장면 전체 확인은 U14(마지막 화면 단위)의 완료 조건에 명시한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/units-generation/unit-of-work-dependency.md > "같이 만들 수 있는 단위" 순서 예 | 위상 순서 둘이 예로 적혀 있다(U10 -> U11 -> U12 -> U9 -> U13 -> U14 등). "전달 계획이 정한다"는 문구가 있어 순서를 권고한 것은 아니고, 이 문서는 권고하지 않았다. 다만 구체적인 순서 열이 적혀 있으면 다음 단계에서 앵커처럼 읽힐 수 있다. | 예시 두 줄을 지우고 "가능한 위상 순서가 여럿이다"만 남긴다. 막지는 않는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 의존 간선 직접 추적(YAML 블록 대 mermaid 그림 대 의존 이유 표) | 세 곳 일치, 순환 없음 | U9 -> U10, U11; U11 -> U10; U12 -> U10; U13 -> U10, U12; U14 -> U10, U11. 위상 정렬 가능. U10이 유일한 뿌리다. |
| 구성 요소 18개 대 단위 배치 | 모두 배치됨 | RecordReader·TraceIndex·TraceScreens·SnapshotStore·DirectoryQuery(U9), VisualKit·TimeRules(U10, 일부 U14), IntentDetailScreens·DemoGuide(U11), ValueMetrics·DecisionIndex·CostLedger·ReportsScreens·DashboardScreens(U12), CostScreens(U13·U14), AppShell·HttpBoundary(U14), DemoData(U9·U11). 주인 없는 구성 요소 없음. |
| 스토리 27개 대 story-map 대 traceability.json | 일치 | 27개 모두 한 줄씩 단위가 있고 JSON의 target이 표의 주된 단위와 같다(US3.2는 U10, US5.1은 U11로 문서에 이유 기록). |
| 코드 대조: slots.tsx SLOT_OWNERS, scenes.ts, eslint.config.js 경계, vitest.config.ts | 위 Minor 1건 확인, 나머지 합치함 | 새 숫자 자리 id 셋을 더할 곳이 SLOT_OWNERS라는 설명은 맞다. 장면 3·4·6이 쓰는 `u4-graph-point`·`u4-timeline`·`u4-outputs`가 scenes.ts에 있어 U11의 유지 약속과 맞다. Vitest 정규식 `u\d`가 두 자리 단위 번호를 못 알아본다. |

### Summary

단위 경계와 의존 그래프는 대체로 건전하다. 순환 없음, 구성 요소 18개와 스토리 27개 모두 단위가 있고, 만드는 순서는 정하지 않았다. 다만 모델·에이전트 색의 주인이 U10과 U14로 갈리고 U14에 U12·U13 간선이 빠진 두 가지는 따로 만든 사본에서 시험이 깨질 수 있어 승인 전에 고치기를 권한다. Major 둘이라 판정은 READY이며, 이 검토는 자문(advisory)이다.

READY
