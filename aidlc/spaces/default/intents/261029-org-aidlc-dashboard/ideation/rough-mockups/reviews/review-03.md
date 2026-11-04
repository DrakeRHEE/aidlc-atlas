## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-10-31T06:58:47Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/ideation/rough-mockups/wireframes.md > S5 인텐트 상세, 시연 가이드 패널 2막 ③ | 범위 정의서 C3와 성공 기준("인텐트별 소요 시간·산출물 100% 표시")은 산출물 표시를 요구하고, 2막 ③도 "S5 산출물"을 보여주기로 한다. 그러나 S5에는 산출물 목록 영역이 없다. 요약 줄의 "Docs 9"와 이벤트 펼침 안의 링크만 있어서, 2막 마지막 장면에서 무엇을 보여줄지 정해져 있지 않다. Q3에서 탭(산출물 등)을 빼고 타임라인+피드로 정했기 때문에 생긴 빈칸으로 보인다. | S5에 인텐트 산출물 목록 영역(또는 단계별 산출물 링크)을 추가하고, 2막 ③이 가리킬 대상을 명시한다. 또는 산출물 표시를 피드 링크로 충분하다고 판단하고 그 근거를 적는다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/ideation/rough-mockups/wireframes.md > 2절 공통 레이아웃, S1; rough-mockups-questions.md > Q7 | Q7 답변으로 "데모 모드 배지"와 실제 데이터 노출 방지 장치를 두지 않기로 했다. 결과적으로 어느 화면에도 지금 데모 데이터인지 실제 데이터인지 알려주는 표시가 없다. 이 앱은 실제 결정자 이름과 이메일, 비용을 보여주며 내부/외부 고객 교육에 쓰인다. 실현 가능성 RAID R4가 이 위험을 지적했다. 사람의 결정이므로 막지는 않지만, 이 결정이 낳는 사고(외부 시연 중 실제 이름·비용 노출, 데모 수치를 실제로 오인)는 승인 전에 알고 있어야 한다. | 승인 시 이 위험을 수용한다는 점을 확인한다. 장치를 늘리지 않더라도 최소한 상단 막대의 스위치 상태(켜짐/꺼짐)가 글자로 분명히 보이게 하고, 이 위험을 위험 목록에 남긴다. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/ideation/rough-mockups/wireframes.md > S3 팀 상세 요약 ("학습된 규칙 수") | 범위 정의서에서 C16(학습된 규칙 확산)은 Could다. 그런데 S3 요약에 학습된 규칙 수가 들어가 있어 Must 일정(1인, 한 달)에 부담을 더한다. | 이 항목을 Could로 표시하거나 초안에서 뺀다. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/ideation/rough-mockups/wireframes.md > S1 요약 카드 "Total cost" | S1의 총 비용 카드에는 "추정" 표기만 있고, 비용이 Claude Code 작업만 포함한다는 안내와 제외된 작업 건수가 없다. 이 안내는 S7에만 있다. 대시보드 첫 화면의 합계가 전체 비용으로 읽힐 수 있다. | S1 비용 카드와 S2·S3 비용에도 "Claude Code만 포함" 보조 표시를 넣거나 S7 안내로 연결한다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/ideation/rough-mockups/wireframes.md > 시연 가이드 패널; user-flow.md > F1 | 시연 도중 데모 모드를 끄거나 켜면 가이드 장면이 어떻게 되는지 정해져 있지 않다. 데이터 없음 오류 경로만 정의되어 있다. 또 상단 검색과 S6 의사결정 찾기의 역할 구분이 불분명하다. | 모드 전환 시 장면 유지/초기화 규칙을 한 줄로 정하고, 상단 검색이 S6으로 연결되는지 밝힌다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/ideation/rough-mockups/wireframes.md > 정보 구조, S6 | C11 보고·내보내기(Should), C12 역할별 뷰(Should)에 해당하는 화면이 없다. 우선순위상 의도된 것으로 보이나 초안에 제외했다는 말이 없다. | "Should 항목(C11, C12)은 이번 초안에 포함하지 않음"을 한 줄로 밝힌다. | Resolved (reviewer) |
| R-07 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/ideation/rough-mockups/wireframes.md > S5-a 참여자별 의사결정 그래프, 선(가지)과 목적 | 요청은 "몇 시간 동안" 일했는지를 보여 달라는 것인데, 선 위 시간은 "단계 참여 시작(질문받은 시점)부터 결정 시점까지"로 정의되어 있다. 이는 실제 작업 시간이 아니라 경과 시간이며 승인 대기와 밤샘 공백이 포함된다. 목적 문장은 "몇 시간 동안 일하고"라고 써서 오해를 부른다. S5 타임라인에서 승인 대기(wait)를 따로 보여주는 것과도 맞지 않는다. | 선 위 숫자를 "경과 시간"으로 부를지 "작업 시간(활동 간격 기준 추정)"으로 부를지 정한다. 대기 구간은 점선이나 "wait"로 구분한다. 목적 문장과 라벨을 그 정의에 맞춘다. | Resolved (reviewer) |
| R-08 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/ideation/rough-mockups/wireframes.md > S5-a 범위, Assumptions & Open Questions; 정보 구조 표 | 그래프는 범위 정의서에 없는 새 기능(임시 C18)이다. 그런데 정보 구조 표와 시연 1막 ③, 2막 ①에 이미 편입되어 있고, 우선순위는 미정이며 `[assumption]`으로만 남아 있다. 요청자가 요청한 기능이라는 점은 충분하지만, 범위 문서와 백로그에는 반영이 없어 승인 전 범위가 어긋난다. | 승인 시 C18의 우선순위(Must/Should/Could)를 확정하도록 Open Questions에 질문으로 올린다. 범위 정의서와 백로그 반영 필요를 명시한다. 시연 1막·2막이 C18에 의존함을 밝힌다. | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/ideation/rough-mockups/wireframes.md > S5-a 와이어프레임 예시 | 예시가 서로 맞지 않는다. Intent 단계 시간대는 07:35~08:05(30분)인데 kim 선은 2.1h이다. 상단 Time 열에는 단계 시작/끝 구분이 없다. 본문이 말한 "레인 사이 연결선(되돌아감)"과 "미확인" 레인, "기타" 레인은 그림에 없다. 발표용 예시가 틀어지면 설명이 어긋난다. | 예시 시각과 시간을 서로 맞춘다. 연결선과 미확인 레인을 한 가지씩이라도 그림에 넣는다. | Resolved (reviewer) |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/ideation/rough-mockups/wireframes.md > S5-a 접근성 | 레인 구분은 색이지만 레인 이름 라벨과 점 모양 문자(A/R/a/D/RV)가 있어 색만 의존하지 않는다. 표 대체와 Tab 이동도 있어 방향은 적절하다. 다만 축소/확대 시 문자 크기, 8명 초과 시 "기타" 레인 안의 점 접근 방법, 프로젝터에서의 최소 글자 크기(Q5)가 정해져 있지 않다. | 한 줄로 "기타" 레인 펼치기 동작과 최소 글자 크기 원칙을 적는다. | Resolved (reviewer) |
| R-11 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/ideation/rough-mockups/wireframes.md > Assumptions & Open Questions; 1절 정보 구조 (C18 문단) | 본문에는 C18이 승인된 범위 정의서·인텐트 백로그에 없는 Must 추가이고 일정 부담이 늘었다고 적혀 있다. 그런데 Assumptions & Open Questions는 "None."이라 후속 단계가 이 이월 사항을 놓칠 수 있다. | Open Questions에 "C18 Must 추가를 요구사항 분석에서 범위·백로그에 반영해야 함"을 한 줄 올린다. | New |
| R-12 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/ideation/rough-mockups/wireframes.md > S1 요약 카드 "Total time", S5 단계 타임라인과 "Summary: Elapsed 4.1h" | 타임라인에는 Mockups "wait 3d"가 보이는데 요약의 경과 4.1h는 대기를 뺀 값처럼 보인다. "Total time"/"Elapsed"/"총 소요 시간"이 대기 포함 여부 없이 섞여 쓰여 합계 정의가 불명확하다. | 합계 시간이 대기를 포함하는지 한 줄로 정하고 S1·S3·S5 라벨을 같은 용어로 맞춘다. | New |

> R-01 Reviewer note: S5에 "Artifacts" 영역(단계·파일·[Open], 유닛/코드 변경/문서 수)이 추가됐고 시연 2막 ③이 이 영역을 명시적으로 가리킨다.

> R-02 Reviewer note: 상단 막대에 "데이터: 데모/실제" 글자 상태가 상시 표시되고, 노출 방지 장치 없음과 요청자의 위험 수용이 Q7과 5절 위험 표에 기록됐다.

> R-03 Reviewer note: S3에서 학습된 규칙 수를 빼고 Could(C16)라 제외했다고 밝혔다.

> R-04 Reviewer note: 비용 별표가 "Claude Code 작업만 포함, 다른 하니스 N건 제외" 보조 글로 이어지고 S1~S5 공통 규칙이며 S7 안내로 연결된다.

> R-05 Reviewer note: 시연 중 모드 전환 규칙(장면 유지, 데이터 재읽기, 데이터 없음 안내)과 상단 검색 → S6 연결이 명시됐고 F1에도 반영됐다.

> R-06 Reviewer note: 1절에 C11·C12(Should)와 C13~C17(Could)을 이번 초안에서 그리지 않았다고 밝혔다.

> R-07 Reviewer note: 그래프 시간을 경과 시간으로 정의하고 참여(실선)와 승인 대기(점선)를 분리했으며 "경과 2.1h (대기 0.9h)" 라벨과 목적 문장이 일치한다. 작업 시간 추정은 하지 않는다고 명시했다.

> R-08 Reviewer note: C18을 Must로 확정하고, 시연 1막 ③·2막 ①에 의존함을 밝혔으며, 범위 문서 미반영은 요구사항 분석에서 반영한다고 적었다. 2주 전 첫 단순화(그래프 → 표만)도 지정했다.

> R-09 Reviewer note: 예시 시각과 시간이 맞고(07:40→09:45 ≈ 2.1h 등) 변경 요청 연결선과 "미확인" 레인이 와이어프레임에 들어갔다.

> R-10 Reviewer note: "기타 N명" 레인은 그 자리에서 펼치고 Tab 이동이 가능하며, 최소 글자 12px와 축소 시 라벨 숨김 규칙이 정해졌다.

### Summary

이전 지적 R-01~R-10은 모두 해소됐고, 사용자가 결정한 내용(C18 Must, 경과·대기 분리, 데이터 노출 위험 수용)이 와이어프레임과 흐름도에 일관되게 반영됐다. 남은 것은 Open Questions 기재와 시간 합계 정의라는 경미한 항목뿐이라 요구사항 분석으로 넘겨도 된다.
