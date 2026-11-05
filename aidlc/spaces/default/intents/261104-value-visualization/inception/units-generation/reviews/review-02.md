## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-05
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/inception/units-generation/unit-of-work.md > U10 책임, U13 의존 이유(unit-of-work-dependency.md), U14 구성 요소·Assumptions | 모델·에이전트 색의 주인이 갈린다. U10은 공통 색 정의에 모델·에이전트를 넣고 U13 도넛이 U10의 그 색을 쓴다고 적었다. 그런데 요구사항 FR7.2와 US7.2는 "모델·에이전트 색을 공통 색 정의에 더한다"를 Could(U14)의 일로 두었고, U14 가정은 "U13이 없어도 할 수 있다"고 적었다. U14에서 색을 더하는 것이 맞다면 U13은 U10만으로는 도넛 색을 얻지 못하고 U13 -> U14 간선이 없어서 따로 만든 사본에서 시험이 깨진다. U10에서 정의하는 것이 맞다면 U14의 "색 넓히기"는 지난 화면(비용·거버넌스)에 적용하는 일뿐이다. 문서가 어느 쪽인지 정하지 않았다. | 모델·에이전트 색 정의를 U10에서 하는지 U14에서 하는지 하나로 적는다. U10이면 FR7.2의 "더한다"를 U14의 지난 화면 적용으로 좁혀 쓰고 US7.2 단위 메모도 맞춘다. U14이면 U13의 도넛 색을 U13 안 임시 색으로 두거나 U13 -> U14 간선을 더하고 U10 책임과 의존 이유 표를 고친다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261104-value-visualization/inception/units-generation/unit-of-work-dependency.md > 의존 그래프, U14 간선 | U14에서 빠진 간선이 있다. AC7.1.1은 "모든 숫자 카드"를 세 줄 규격(라벨/큰 숫자/보조 정보)으로 통일하라고 하는데, 그 안에 U12가 만드는 히어로 카드 넷과 U13의 증감 카드가 들어간다. 스토리 문서도 "US7.1은 US2.1 뒤"라고 적었다. 그러나 U14는 U10과 U11에만 의존한다. 서로 의존이 없다고 한 U12와 U14는 둘 다 DashboardScreens의 배치를 고치므로, 따로 만든 사본에서는 U14가 히어로 카드를 보지 못해 AC7.1.1을 닫을 수 없다. 같은 방식으로 U14의 "색 넓히기"는 U13이 새로 만든 CostScreens를 같이 고친다. | U14가 U12·U13의 카드를 대상으로 하는지 정한다. 대상이면 U14 -> U12 (필요하면 U13)을 간선과 YAML에 더하고 "같이 만들 수 있는 단위" 목록을 고친다. 대상이 아니면 AC7.1.1의 "모든"이 U14 단위에서 가리키는 화면 목록을 적고, U12·U13의 카드는 U10 숫자 카드 부품이 이미 규격을 지킨다는 확인 시험을 U12·U13 쪽에 둔다. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/units-generation/unit-of-work.md > "코드 폴더와의 관계"와 U10~U14 시험 위치, vitest.config.ts PATH_TARGETS | 시험 위치가 U9 외에는 정해지지 않았다. vitest.config.ts의 include 목록은 `tests/uN-...` 폴더를 하나씩 적고, 단위 한정 실행은 `/^tests/(ud-[a-z-]+)/`로 단위를 알아본다. `d`가 한 자리라서 `tests/u10-...`부터 `tests/u14-...`는 인식되지 않고, 한정 실행에서 5개 경로 기준 95%가 모두 적용되어 다른 단위 경로 때문에 실패한다. U10의 TimeRules(`src/shared/time-rules/**`)와 U12·U13의 `src/server/u8-reports-analytics/calc/**`·`src/server/u5-cost/ledger/**` 95% 기준은 소유자가 u4·u8·u5로 적혀 있어 새 단위의 시험으로는 검사되지 않는다. 새 시험 폴더를 include에 더하지 않으면 시험이 조용히 돌지 않는다. | 단위 설명에 U10~U14의 시험 폴더 이름과 Vitest include 변경을 U9처럼 적고, 두 자리 번호를 알아보도록 정규식을 `d+`로 바꾸는 일과 95% 경로 기준의 소유자 표 갱신(또는 "전체 실행에서만 검사")을 코드 생성 몫으로 명시한다. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/units-generation/unit-of-work-dependency.md > 같이 만들 수 있는 단위 | 서로 의존이 없다고 한 단위들이 같은 파일을 고친다. 실제로 겹치는 곳은 `register.ts`와 메시지 카탈로그(U9·U14), vitest.config.ts·eslint.config.js(U9 등), DashboardScreens 배치(U12·U14), CostScreens(U13·U14), U5 비용 문 `index.ts`(U12·U13), 앱 틀 사이드바(U9의 "추적" 메뉴, U14)다. 문서는 "통과해야 한다"만 적고 어디가 겹치는지, 어떻게 합칠지는 적지 않았다. 팀은 혼자 개발하며 `main`에 바로 커밋하므로 위험은 크지 않지만, 사본을 따로 만들면 충돌 해결이 단위마다 조용히 끝나고 기대값이 서로 어긋날 수 있다. | 겹치는 파일 목록을 한 줄씩 적고, 겹치는 쪽이 나중에 합칠 때 쓸 규칙(예: 나중 커밋이 앞 커밋의 시험 기대값을 이유와 함께 고침)을 한 문장으로 더한다. 순서는 정하지 않는다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/units-generation/unit-of-work.md > U11 책임 "시연 장면 1~8 끝-끝", U12·U13 책임 | 시연 장면 끝-끝 확인(NFR7, US5.3)이 U11에만 걸려 있다. 장면 1(대시보드 카드)은 U12·U14가, 장면 5(`u5-share-model`)는 U13·U14가 바꾸는 화면이다. U11이 끝난 뒤 이 단위들이 장면을 깨뜨려도 U11의 시험은 이미 끝나 있다. U13 메모만 장면 5를 언급한다. | U12의 시험 목록에 장면 1, U14의 시험 목록에 장면 1·5의 끝-끝 확인을 더한다. 또는 U11 책임을 "장면 3·4·6"으로 좁히고 8장면 전체 확인은 U14(마지막 화면 단위)의 완료 조건에 명시한다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/units-generation/unit-of-work-dependency.md > "같이 만들 수 있는 단위" 순서 예 | 위상 순서 둘이 예로 적혀 있다(U10 -> U11 -> U12 -> U9 -> U13 -> U14 등). "전달 계획이 정한다"는 문구가 있어 순서를 권고한 것은 아니고, 이 문서는 권고하지 않았다. 다만 구체적인 순서 열이 적혀 있으면 다음 단계에서 앵커처럼 읽힐 수 있다. | 예시 두 줄을 지우고 "가능한 위상 순서가 여럿이다"만 남긴다. 막지는 않는다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/units-generation/unit-of-work-story-map.md > 빠짐 확인 | "U11(9줄)"이라고 적었지만 스토리별 표에서 U11이 나오는 줄은 US3.1, US3.2, US4.1, US4.2, US5.1, US5.2, US5.3의 7줄이다. 다른 단위(U9 6, U10 1, U12 3, U13 4, U14 8)는 맞다. | 숫자를 7줄로 고친다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/units-generation/unit-of-work.md > U10 구현 메모, Assumptions (요구사항 FR7.2, US7.2와의 관계) | requirements.md FR7.2와 US7.2는 "모델·에이전트 색을 공통 색 정의에 더한다"를 Could(U14)의 일로 적고 있고, 이 문서는 정의를 Must인 U10으로 옮겼다. 단위 문서 쪽 설명은 일관되지만 요구사항 원문과는 다르다. 또 US7.2는 U14에만 매핑되어 있어 U10 쪽 색 정의 시험이 어느 스토리를 닫는지 story-map에 없다. | story-map의 US7.2 메모나 "여러 단위에 걸친 스토리"에 "정의는 U10, 지난 화면 적용은 U14"를 한 줄 더한다. FR7.2 원문은 건드리지 않아도 된다. | New |

> R-01 Reviewer note: 모델·에이전트 색의 주인을 U10으로 정했다. unit-of-work.md U10 구현 메모와 Assumptions가 같은 말을 하고, 의존 이유 표의 U13 -> U10 줄("모델·에이전트 색")과 맞는다. U14 책임은 지난 화면 적용으로 좁혀졌다. 남은 어긋남은 아래 새 Minor 1건이다.

> R-02 Reviewer note: U14 -> U12, U14 -> U13 간선이 mermaid, 글 설명, 의존 이유 표, YAML 블록(depends_on 네 개)에 모두 들어갔다. 이유 칸이 AC7.1.1과 겹치는 파일(대시보드 배치, 비용 화면)을 가리킨다. 순환은 없고 U14는 여전히 말단이다.

> R-03 Reviewer note: U10 "시험 설정"이 정규식을 `ud+`로 넓히고, 시험 폴더와 include, PATH_TARGETS 소유자를 정리하는 일을 이 단위 몫으로 적었다. vitest.config.ts 38행의 현재 정규식은 아직 `ud`이므로 코드 생성 몫으로 남아 있는 것이 맞다.

> R-04 Reviewer note: "같이 만들 수 있는 단위"에 겹치는 파일 목록(register.ts, 메시지 카탈로그, vitest/eslint 설정, 사이드바, U5 index.ts)과 합치기 규칙이 생겼다. 순서를 정하지 않았다.

> R-05 Reviewer note: Assumptions에 장면 1~8 끝-끝 시험이 verify에 들어 있고 U12(장면 1), U13(장면 5), U14가 선택자 유지를 자기 설계의 확인 항목에 넣는다고 적었다. 충분하다.

> R-06 Reviewer note: 위상 순서 예시 두 줄이 사라졌고 "맞는 위상 순서는 여럿이다"만 남았다. 새로 만드는 순서 권고는 없다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 간선 대조(mermaid 대 의존 이유 표 대 YAML 블록) | 일치 | U9->U10,U11; U11->U10; U12->U10; U13->U10,U12; U14->U10,U11,U12,U13. 순환 없음, U10이 유일한 뿌리, 위상 정렬 가능. |
| 글 설명, 같이 만들 수 있는 단위, Assumptions의 U14 문장 | 일치 | 새 간선을 반영했고 서로 모순되는 문장 없음. U13을 하지 않을 때의 처리도 양쪽이 같다. |
| 스토리 27개 대 story-map 대 traceability.json | 일치 | upstream_ids 27개, coverage 27개, target이 표의 주된 단위와 같다(US3.2 U10, US5.1 U11). U11 줄 수만 틀림(위 Minor). |
| 구성 요소 배치와 U10~U14 책임 | 일치 | 구성 요소 17개(새 3, 바뀌는 12, 기존 문 2)가 모두 단위에 있다. 모델·에이전트 색이 U10, 적용이 U14로 분리되어 중복 소유자 없음. |
| 만드는 순서 권고 여부 | 없음 | 순서를 정하는 문장은 없다. 단위 안 구현 순서만 있고 전달 계획에 맡긴다고 명시됨. |

### Summary

이전 여섯 건은 네 파일에서 일관되게 고쳐졌고, 새 모순이나 순서 권고는 없다. 남은 것은 줄 수 오기와 요구사항 FR7.2 원문과 스토리 매핑의 설명 보강뿐인 Minor 둘이다.

READY
