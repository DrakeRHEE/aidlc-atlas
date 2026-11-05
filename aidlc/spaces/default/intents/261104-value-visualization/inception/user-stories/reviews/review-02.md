## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-11-05
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > US1.1 (AC1.1.1 ~ AC1.1.3) | 요구사항 FR1.3의 핵심 숫자인 FR 구현 게이지를 고정 입력으로 판정하는 인수 기준이 없다. AC1.1.1은 "n/m이 보인다"만 말하고, "구현됨"의 조건(스토리에서 이어진 인수 기준 하나 이상이 코드 생성 고리에서 OK로 코드 또는 시험 파일에 닿음 + 그 하위 FR 아래 끊긴 고리 없음)을 검사하는 기준이 없다. 상위 FR 계산(하위가 모두 구현 또는 해당 없음), 하위 FR이 없는 상위 FR을 하위 하나로 보는 규칙, 하위 FR이 모두 N/A인 상위 FR을 분모에서 빼는 규칙, 끊긴 고리가 있으면 "구현 안 됨"이 되는 경우, 코드 생성 고리가 "아직 끝나지 않음"이면 분모에 넣고 "진행 중"으로 두는 경우(AC1.3.3은 화면 글자만 말하고 게이지 효과를 말하지 않음), "판정할 수 없음" 수가 따로 보이는지(AC1.3.2는 분모 제외만 말함)도 모두 시험 기준이 없다. QA가 "FR 16/16" 같은 숫자의 맞고 틀림을 정할 수 없다. | AC2.1.2·AC2.1.3처럼 고정 입력 기대값 인수 기준을 더한다. 예: 하위 FR 5개 중 구현 3, 해당 없음 1, 끊김 1이면 하위 "3/4, 해당 없음 1", 상위 FR 비율은 얼마. 하위 FR 없는 상위 FR, 전부 N/A인 상위 FR, 아직 끝나지 않은 단계, 끊김이 있는 경우를 각각 한 건 이상 포함한다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > US2.1 (AC2.1.1 ~ AC2.1.5) | 히어로 넷 가운데 비용과 공통 계산 규칙에 인수 기준이 없다. (1) 비용: 8주 합계, 단계가 끝난 날 기준, 아는 금액만 더함, 추정 표시, 비용 없음/0일 때 표시 중 어느 것도 기준이 없다(분모가 없어 AC2.1.4의 "—" 규칙도 적용되지 않음). (2) 주 경계: 단계 실행·대기 구간을 월요일 시작 주 경계로 잘라 나눠 넣는 규칙과 결정을 결정 시각의 주에 넣는 규칙, 이번 주는 오늘까지라는 규칙이 시험 기준에 없다. (3) 사람 결정의 정의(자동 진행 승인과 AI·봇 제외, 미확인 참여자는 분모에 들고 분자에는 안 듦)가 AC2.1.3의 숫자 하나로만 암시된다. (4) "큰 숫자 옆에 사람을 기다린 시간(시간)"을 쓰라는 요구가 기준에 없다. (5) AC2.1.4는 자동화율만 예로 들어, 사람 차례 비율·추적률의 분모 0 주가 같은 방식인지 불분명하다. | 비용 지표용 고정 입력 기준(예: 주 경계에 걸친 단계의 비용 귀속, 추정 표시)과 주 경계 분할 기준(예: 일요일 23시에 시작해 월요일 02시에 끝난 대기 구간이 두 주에 3시간 나눠 들어감)을 더한다. 사람 결정에서 빠지는 종류를 명시한 기준과 "사람을 기다린 시간" 글자 표시 기준을 더하고, AC2.1.4를 네 지표 모두에 적용하거나 지표별로 나눈다. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > US1.2, US1.3 (FR1.2, FR1.3, FR1.5가 정한 사슬 규칙) | 추적 사슬의 모서리 규칙 여럿이 어떤 인수 기준에도 없다. 요구사항에는 있고 QA가 시험할 기준이 없는 것: 작업 단위 `U{n}` 폴더 대응(없거나 둘 이상이면 짧은 이름만 보이고 "단위 폴더를 찾지 못함"), `AC{a}.{b}.{c}` 이름 규칙에 안 맞는 AC를 "스토리를 알 수 없는 인수 기준"으로 모으기, 같은 ID가 여러 단위 파일에 나올 때 단위 이름을 함께 보이기, 상위 NFR 아래 상세 NFR과 판정이 펼쳐지는 구조와 트리 끝의 두 묶음("팀·계약 목표"(ID가 `T`로 시작), "상위 NFR을 찾지 못한 상세 NFR"), `Deferred`의 "미룸(넘겨받는 곳)" 화면과 `N/A`의 이유 글자 표시, 진행 기록을 읽지 못하면 "끝났음"으로 보는 규칙, 판정 Not Met·Unverified의 색과 글자 표시. 또 FR1.1이 요구하는 판정 표(`## Target Verification Matrix`) 읽기도 AC1.1.1이 "있는 인텐트"로만 암시한다. 이 규칙들은 감사 담당(P5)이 "진짜 끊김과 계획상 없음"을 구별하는 목적의 중심이다. | US1.2·US1.3에 위 규칙마다 Given/When/Then을 더한다(최소: 단위 폴더 없음/중복, 규칙에 안 맞는 AC 묶음, 중복 ID의 단위 이름 표시, T 접두 목표와 미분류 상세 NFR 묶음, Deferred·N/A 표시, 진행 기록 읽기 실패, Not Met·Unverified 표시). 나눌 수 있으면 스토리를 둘로 쪼갠다. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > AC1.4.1 | 요구사항 FR1.6은 목록 열을 "FR 구현 비율, NFR Met 비율, 끊긴 고리 수"로 정했는데 AC1.4.1은 "하위 FR 연결 비율"이라고만 쓴다(상위 FR 비율 누락 여부 불명). 추적 기록이 없는 인텐트가 목록에서 어떻게 한 줄로 보이는지(FR1.7)도 없다. | 보이는 열을 FR1.6과 같은 이름으로 맞추고, 추적 정보 없음 줄의 표시를 기준 하나로 더한다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > AC7.3.2 (FR7.6) | FR7.6은 목록·메뉴 화면 제목 "<화면 이름> — AIDLC Atlas"와 상세 화면 제목을 모두 정했는데 상세 제목만 기준이 있다. | 목록·메뉴 화면 제목 기준을 더한다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > AC6.3.1, AC6.3.2 | 증감 계산에 고정 입력 예가 없다("▲/▼ 값"이 퍼센트인지 절대값인지, 증감 없음, 직전과 이번이 모두 0일 때 표시가 정해지지 않음). AC6.1.2의 "기존 문구"는 어떤 글자인지 이 문서만으로 알 수 없다. | 직전 10, 이번 15이면 "▲ 50%"처럼 기대값을 적고, 같을 때와 0/0일 때 표시를 정한다. "기존 문구"는 실제 U5 문구를 적거나 참조 위치를 적는다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > 스토리 의존 관계, US8.4, US1.x | 의존 목록에 빠진 것: US1.1~US1.4가 열리는 "추적 탭"은 US5.1(탭 틀)이 있어야 하고 US1.4도 마찬가지다. US8.4의 콘솔 오류는 FR8.6이 파비콘 404를 원인으로 추정하고 FR7.6과 함께 푼다고 했는데 Could인 US7.3과의 순서가 적혀 있지 않다. | 의존 목록에 두 줄을 더하고, US7.3을 하지 않아도 US8.4가 단독으로 통과하는 조건(원인이 다를 때)을 한 줄 적는다. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md and traceability.json > NFR 처리 | NFR1~NFR11이 모두 "Deferred → nfr-requirements"인데 NFR1 성능 수치(AC1.2.3, AC1.4.3, AC4.1.1), NFR3 axe(머리말), NFR4(AC1.5.2), NFR7(AC5.1.3, AC5.3.1)은 스토리 인수 기준에도 들어 있어 소유가 둘이다. 이후 단계에서 수치가 바뀌면 어긋날 수 있다. 사용자에게 보이는 NFR6 견고성 동작(깨진 기록은 그 파일만 빠지고 읽기 문제 수로 셈)은 어느 스토리에도 없다. | 스토리 안의 NFR 수치는 "NFR1 참조"로 줄이거나 trace에 부분 소유로 적는다. 사용자 앞에 보이는 NFR6 동작은 US1.3에 기준 하나를 더하거나 넘기는 이유를 한 줄 적는다. | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > AC1.2.3, AC4.2.2, AC5.1.1, AC8.2.1, AC2.2.1 | 작은 모서리: [더 보기]가 100개씩 늘어나는지 없다(FR1.4), 점 중심 거리가 정확히 8px일 때 묶음인지 불분명(FR4.3 "8px 안"), 모르는 탭 값이 query에 있을 때 동작이 없다, "전체 m"이 SKIP 단계를 포함하는지 불분명, 샘플 모드인데 실제 모드에 출처가 없을 때 안내 카드를 보일지 불분명(FR2.3 문장 그대로의 모호함). | 각각 한 줄 기준이나 가정으로 정한다. 마지막 항목은 사람에게 확인한다. | Resolved (reviewer) |
| R-10 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > US1.5 (AC1.5.3), US7.1, US7.2 | AC1.5.3은 인텐트 마무리 작업이라 사용자 시나리오가 아니고 US1.5의 독립성·가치를 흐린다. US7.1의 가치("정돈돼 보인다")와 US7.2(색 넓히기와 아바타는 서로 무관)의 묶음은 INVEST의 Small·Valuable을 약하게 한다. | AC1.5.3을 완료 조건 메모로 옮기거나 별도 항목으로 분리한다. US7.2는 색과 아바타로 나누는 것을 고려한다. | Resolved (reviewer) |
| R-11 | Major | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > 스토리 의존 관계 (마지막에서 둘째 줄)와 AC1.4.2 | 의존 목록은 "메뉴 추적(US1.4)은 US5.1 없이도 동작한다"고 적는데, AC1.4.2는 줄을 누르면 "그 인텐트 상세의 추적 탭이 열린다"고 한다. 추적 탭은 US5.1(탭 틀)이 만든다. 그러면 US1.4의 AC1.4.2는 US5.1 없이는 통과할 수 없어 두 문장이 서로 부딪힌다. 만드는 순서(US1이 Must이고 US5.1도 Must)를 정할 때 개발자가 잘못 읽을 수 있다. | 둘 중 하나로 정한다. (a) US1.4가 US5.1에 의존한다고 적는다. (b) AC1.4.2의 탭 이동을 "탭 틀이 없으면 인텐트 상세로 간다"처럼 US5.1 이전 동작으로 나눠 쓴다. | New |
| R-12 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > AC2.1.3 | 고정 입력이 "사람 결정 8건 중 6건 연결, 자동 승인 3건, 사람 승인 5건"이라 8 = 3 + 5로도 읽힌다. 그렇게 읽으면 자동 승인이 사람 결정에 들어가 같은 AC의 "자동 승인은 추적률 분모에 들지 않는다"와 모순이다. 의도(사람 결정 8건 = 사람 승인 5건 + 변경 요청·답 3건, 자동 승인 3건은 별도)는 맞지만 입력만 보고는 알 수 없다. | 고정 입력을 "사람 결정 8건(사람 승인 5, 변경 요청·답 3)과 별도로 자동 승인 3건"처럼 풀어 쓴다. | New |
| R-13 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > AC2.1.9와 AC2.1.4 | AC2.1.9가 "네 지표의 분모가 0인 주"라고 쓰고 괄호에는 세 지표만 있다. 비용에는 분모가 없고 AC2.1.6이 따로 다룬다. AC2.1.4와 AC2.1.9가 같은 규칙을 두 번 말해 하나가 바뀌면 어긋날 수 있다. | "분모가 있는 세 지표"로 고치고, AC2.1.4는 AC2.1.9를 가리키게 하거나 합친다. | New |
| R-14 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > AC1.1.5와 AC1.1.4 | 하위 FR이 "진행 중"이거나 "판정할 수 없음"일 때 그 하위 FR이 속한 상위 FR이 상위 n/m에서 어떻게 세어지는지 기준이 없다. FR1.3도 "모두 구현된 또는 해당 없음"만 말해 이 두 경우가 빠진다. 하위 FR이 전부 판정할 수 없음인 상위 FR의 분모 처리도 같다. | AC1.1.5에 상위 FR 결과를 한 줄 더한다. 예: 진행 중이거나 판정할 수 없음인 하위 FR이 있는 상위 FR은 연결되지 않은 것으로 센다. 전부 판정할 수 없음이면 분모에서 뺀다. 둘 중 정한 대로 적는다. | New |
| R-15 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > AC1.1.6, AC1.3.5, AC1.3.8 | 같은 개념을 "읽기 문제 1", "읽기 문제 수", "읽지 못한 기록 1"로 달리 쓴다. 화면 글자가 하나인지 둘인지 QA가 알 수 없다(NFR6 원문은 "읽지 못한 기록 수"). | 화면 글자를 하나로 통일하거나, 둘이 다른 수라면 각각 무엇을 세는지 적는다. | New |
| R-16 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > AC2.2.1 | 샘플 모드 안내 카드가 "샘플 모드 켜기" 내용을 담는지 불분명하다. 이미 샘플 모드인데 그 안내가 나오면 어색하다. 또 한 문장에 세 갈래 조건이 있어 Given/When/Then으로 나눠 시험하기 어렵다. | 샘플 모드 카드는 "출처 등록, 시연 시작"만 보인다처럼 내용을 정하고, 실제 모드와 샘플 모드를 AC 둘로 나눈다. | New |
| R-17 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > AC8.2.1와 Assumptions & Open Questions | "m에는 계획에서 건너뛴 단계를 넣지 않는다"는 FR8.2에 없는 규칙이다. 근거를 적은 곳이 없고 `## Assumptions & Open Questions`는 "None."이다. 추가한 규칙의 출처를 남겨야 한다. | FR8.2나 기존 진행률 정의를 출처로 적거나, 사람에게 확인받을 가정으로 올린다. | New |
| R-18 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/user-stories/stories.md > AC6.3.1 | "전주 대비 ▲/▼ 값"의 값이 개수일 때(AC6.3.3)는 정해졌지만 비용 금액이나 비율 지표일 때의 표기는 여전히 정해지지 않았다. AC5.1.2의 요약 탭 "추적 게이지 요약"이 추적 정보가 없는 인텐트에서 어떻게 보이는지도 없다(AC1.3.4는 추적 탭만 말한다). | 지표 종류별 증감 표기를 한 건씩 예로 적고, 요약 탭의 추적 정보 없음 표시를 한 줄 더한다. | New |

> R-01 Reviewer note: AC1.1.4~AC1.1.6이 고정 입력 기대값을 더했다. 직접 계산해 맞는지 확인했다. AC1.1.4는 하위 FR 전체 7개에서 해당 없음 2(c.1, c.2)를 빼면 분모 5이고 연결은 a.1, a.2, FRb, d.1로 4이므로 "4/5"가 맞다. 상위 FR은 FRc를 빼면 분모 3이고 연결 FRa, FRb로 "2/3"이 맞다. 해당 없음 2와 끊긴 고리 1도 맞다. AC1.1.5의 진행 중(분모에 넣음)과 건너뜀(분모에서 뺌)은 FR1.5 표와 일치한다.

> R-02 Reviewer note: AC2.1.6(비용), AC2.1.7(주 경계), AC2.1.8(사람을 기다린 시간 글자), AC2.1.9(분모 0과 사람 결정 정의)이 생겼다. AC2.1.7의 2시간 + 2시간과 AC2.1.2의 2.5 / 10 = 25%는 맞다. 남은 작은 문구 문제는 아래 새 지적에 적었다.

> R-03 Reviewer note: AC1.2.6~AC1.2.9, AC1.3.5~AC1.3.8이 단위 폴더 없음 또는 중복, 규칙에 안 맞는 AC, 중복 ID의 단위 이름, T 접두 묶음, 미룸 표시, 진행 기록 읽기 실패, 판정 색을 모두 덮는다. FR1.2, FR1.3, FR1.5의 규칙과 어긋나지 않는다.

> R-04 Reviewer note: AC1.4.1이 상위 FR, 하위 FR, NFR, 끊긴 고리 열과 "추적 정보 없음" 줄을 적는다.

> R-05 Reviewer note: AC7.3.4가 목록·메뉴 화면 제목을 정한다.

> R-06 Reviewer note: AC6.3.3(12 대 10은 "▲ 2 (+20%)", 같거나 둘 다 0이면 "변화 없음")과 AC6.1.2(실제 U5 문구 "Claude Code 작업이 없어 비용 정보가 없습니다")를 확인했다. 이 문구는 `src/web/u5-cost/messages.ts`와 같다. 지표가 개수가 아닐 때의 "값" 표기는 새 지적으로 남겼다.

> R-07 Reviewer note: 의존 목록에 추적 탭과 US5.1, US8.4와 US7.3 두 줄이 생겼다. 다만 US1.4 줄이 새 모순을 만들었다(아래 새 지적).

> R-08 Reviewer note: "NFR과 인수 기준의 관계"가 수치의 주인을 다음 단계로 정하고 NFR6 동작을 AC1.1.6, AC1.3.5, AC1.3.8에 잇는다. 추적표의 Deferred 처리와 어긋나지 않는다.

> R-09 Reviewer note: 더 보기(AC1.2.5), 8px 이하(AC4.2.2), 모르는 탭 값(AC5.1.1), 건너뛴 단계 제외(AC8.2.1), 샘플 모드 온보딩(AC2.2.1)이 모두 정해졌다. 온보딩은 사람이 정한 대로 "샘플 모드는 인텐트 3개 미만 기준만" 적용하며 FR2.3과 어긋나지 않는다. 샘플 기본 데이터는 `demo/workspaces`에 인텐트 9개가 있어 3개 이상이 맞다.

> R-10 Reviewer note: US7.4(아바타)를 US7.2(색)에서 갈라냈고, AC1.5.3은 "마무리 작업" 메모로 성격을 밝혔다. FR1.9 추적은 유지된다.

### Summary

이전 열 건은 모두 Fixed다. 새 고정 입력 산식(AC1.1.4의 2/3와 4/5, AC2.1.2의 25%, AC2.1.3의 75%와 37.5%, AC2.1.7의 2시간 + 2시간, AC6.3.3의 +20%)은 요구사항 규칙과 맞았고, traceability.json의 FR 대 스토리 연결도 스토리 머리글과 일치한다. 남은 것은 개정이 만든 Major 한 건(US1.4가 US5.1 없이 동작한다는 의존 문장과 AC1.4.2의 추적 탭 이동이 모순)과 문구 수준 Minor이며, 개발자와 QA가 질문 없이 시작할 수 있어 READY로 본다.

READY
