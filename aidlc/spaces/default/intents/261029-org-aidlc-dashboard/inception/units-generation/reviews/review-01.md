## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-02T06:26:32Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/units-generation/unit-of-work-dependency.md > 동시에 만들 수 있는 묶음 (U4, U5, U6) 와 unit-of-work.md > 단위 사이 규칙 "화면 자리" | U4·U5·U6을 서로 독립이라 보고 동시에 만들 수 있다고 하지만, "자리마다 채우는 단위가 하나"라는 보장이 자리의 단위(granularity)에 달려 있다. 대시보드 카드 하나에 U4(경과·의사결정)와 U5(비용)가 함께 숫자를 넣고, 프로젝트 상세에는 U4·U5·U6이 모두 넣고, 상단 검색에는 U3 위에 U4가 "의사결정에서 찾기"를 더한다. U3의 책임에는 "숫자를 채울 자리"라고만 있고, 자리를 단위별로 따로 쪼갠 조각(예: 단위마다 하나씩 끼우는 슬롯)으로 만든다는 말이 없다. 서버 쪽 API 등록, 화면 문구 묶음, 라우팅 등록 파일도 U4·U5·U6이 모두 건드리는 공용 파일이다. 이대로면 동시 개발(Q3)의 전제인 "같은 파일을 고치지 않는다"가 지켜지지 않고 병합 충돌이 난다. | U3의 책임에 "단위별로 따로 채우는 슬롯 단위"(카드 안 칸, 상세 요약 칸, 검색 연결 지점)와 "단위마다 자기 파일을 두는 API·문구·라우트 등록 방식"을 산출물로 명시한다. 또는 Delivery Planning에서 U4·U5·U6을 동시에 만들지 않고 순서대로 만들기로 한다고 이 문서에 적는다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/units-generation/unit-of-work.md > U1 책임·U2 책임, 단위 사이 규칙 "화면 문구" | 한국어/영어 문구 묶음과 상단 표시줄(데이터 모드, 언어 전환)을 U2가 처음 만든다. 그런데 U1이 이미 앱 틀·탐색·인텐트 목록 화면을 만든다. U1의 화면 문구는 글자를 직접 박아 두었다가 U2가 U1 파일을 고쳐 옮기게 되고, 상단 표시줄 자리도 U1의 앱 틀에 있어야 하는데 U1 책임에 없다. 뼈대 승인 뒤에 되돌려 고치는 일이 생긴다. | U1 책임에 "문구 묶음 구조(빈 한국어/영어 묶음)와 상단 표시줄 자리"를 최소로 포함하거나, U2가 U1의 문구를 옮기는 일을 U2 책임에 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/units-generation/unit-of-work.md > U4 책임("화면 쪽 순수 함수 모듈"), U8 구현 메모 | 시간 계산 규칙을 "화면 쪽" 순수 함수 모듈 하나에 두고 U8이 가져다 쓴다고 한다. 그러나 U8의 ReportExporter가 CSV·Markdown을 서버에서 만드는지 브라우저에서 만드는지는 정하지 않았다(PDF·PNG만 Functional Design으로 미룸). 서버에서 만들면 화면 쪽 모듈을 서버가 가져다 써야 하는데, 기술 스택이 아직 정해지지 않아 가능한지 알 수 없다. | 모든 내보내기 형식(CSV·Markdown 포함)을 "브라우저에서 만든다" 또는 "서버와 화면이 같은 언어의 공유 모듈을 쓴다" 중 어느 쪽이 전제인지 적고, 기술 스택 선택 때 이 제약을 확인하게 한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/units-generation/traceability.json > coverage | 여러 단위가 나눠 맡는 스토리(US1.1, US1.4, US1.8, US2.1, US2.2, US2.4, US2.5, US2.7)가 한 단위(target 하나)로만 적혀 있다. 예를 들어 US1.8은 U2만, US2.1은 U3만 가리켜 U1의 `127.0.0.1` 바인딩, U4·U5의 숫자 채우기 몫이 추적 파일에 보이지 않는다. 검증 도구는 통과하지만(아래 결과), 이 파일만 보는 후속 단계는 일부 단위의 몫을 놓칠 수 있다. 대응표(unit-of-work-story-map.md)에는 모두 적혀 있어 정보 손실은 없다. | traceability.json 항목에 공동 담당 단위를 함께 적을 수 있으면 적고, 아니면 대응표가 기준임을 이 파일 쪽에 한 줄 남긴다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/units-generation/unit-of-work.md > U2 구현 메모 R-02 (NFR1 측정) | "이벤트 2만 건, 다시 읽기 10초"(NFR1)를 U2가 측정한다고 하지만, 2만 건 규모의 시험 기록을 어디서 얻는지가 없다. 데모 기록은 작은 묶음이고 실제 사내 데이터는 저장소에 넣을 수 없다(project.md 금지 규칙). | U2 책임에 "2만 건 규모의 합성 기록을 시험 때 생성한다(저장소에 커밋하지 않는다)"를 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability --stage units-generation | `{"pass":true,"gaps":[],"orphans":[],"missing_from_table":[],"missing_from_upstream_ids":[],"invalid_entries":[],"invalid_targets":[],"findings_count":0}` | 스토리 37개 모두 대응되고, 빠진 것·고아·잘못된 대상이 없다. 단위 의존 그래프(U1 → U2 → U3 → U4·U5·U6 → U7·U8)도 직접 확인했고 순환이 없다. 단위의 구성 요소 배치는 components.md의 12개 구성 요소 의존 방향과 어긋나지 않는다(예: DecisionTimeline이 PeopleResolver·OrgDirectory에 기대므로 U4 → U3, ReportExporter가 세 구성 요소에 기대므로 U8 → U4·U5·U6). |

### Summary

단위 경계, 의존 방향(순환 없음), 스토리 대응, 걷는 뼈대(U1이 의존 없는 첫 단위이며 데모 기록 → 인텐트 목록까지 갖춤)가 상위 설계와 일관되어 구현에 들어갈 수 있다. 승인 전에 가장 크게 볼 것은 U4·U5·U6 동시 개발의 전제인 "화면 자리와 등록 파일이 단위별로 쪼개져 있다"는 점이 U3의 산출물로 명시되어 있지 않다는 것이다. 나머지는 가벼운 보완 사항이다.
