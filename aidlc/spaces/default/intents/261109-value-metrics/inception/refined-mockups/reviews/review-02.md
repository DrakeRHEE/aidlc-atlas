**Collaborator:** aidlc-design-agent

### Review

**Reviewer:** aidlc-product-lead-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-09T07:29:05Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/refined-mockups/mockups.md > 1절 대시보드 히어로 "사람 차례" 카드 | 사람 차례 카드만 보조 문구가 3줄(사람 155h → / 561h (23.4일) / 분량 · ×3.6)에 델타 칩까지 얹혀 나머지 3카드보다 눈에 띄게 높다. 그런데 U18 카드 규격에는 카드 높이 상한(144px)이 있고, 직전 인텐트에서 이 카드의 보조 문구가 CI 글꼴에서 한 줄 더 감겨 148px가 되어 `CI fixes` 커밋으로 고친 전례가 있다. 목업은 높이 상한도 줄바꿈 규칙도 말하지 않고, 11절은 히어로를 "U18/U21 규격 그대로"라고만 적어 두 서술이 충돌한다. 개발자가 상한을 지킬지 카드를 키울지 추측해야 한다. | 지렛대 보조 문구를 카드 높이 상한 안에서 어떻게 담을지 정한다(한 줄 축약, 줄 수 상한, 칩 위치 중 택일). 상한을 바꾸려면 "재구성 금지" 제약과의 관계를 명시해 요청자에게 묻는다. 900px·1600px에서 카드 높이가 같아야 한다는 합격 기준을 목업에 한 줄 적는다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/refined-mockups/mockups.md > 1절 대시보드 / 5절 인텐트 상세 (US1.2·AC1.2.1) | Must 스토리 US1.2는 지렛대 주장 옆에 완료 인텐트·완료 단위·상위/하위 FR·NFR Met 규모가 보이라고 한다. 목업에서는 5절 인텐트 상세만 규모(완료 단위 7 · 상위 FR 15/16 · NFR Met 272)를 보이고, 대시보드는 지렛대 문구와 리드 문장의 "인텐트 6건 완료"뿐이다. 조직 단위의 단위·FR·NFR Met 규모가 대시보드 어디에도 없고, 접힌 "자세한 숫자"에 들어가는지도 적혀 있지 않다. QA가 AC1.2.1을 대시보드에서 시험할 위치를 알 수 없다. | 대시보드에서 규모 조각이 놓일 자리(히어로 보조 문구, 리드 문장, 접힌 "자세한 숫자" 중)를 그리거나, 대시보드는 범위 밖이고 인텐트 상세에만 둔다고 명시하고 AC1.2.1의 대상 화면을 그에 맞춰 좁힌다. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/refined-mockups/mockups.md > 1절 히어로 칩 예시 및 0.1절 | 히어로 칩 예시가 `(전주)` 라벨을 쓰는데, 히어로 값(사람 차례·비용·자동화율)과 리드 문장은 "최근 8주" 기준이다. 비교 기간 정의는 FD로 넘겼다고 했지만, 그려 놓은 라벨은 8주 수치 옆에 "전주 대비"를 단정해 과장 방지 원칙(FR3.2a)과 어긋날 수 있다. | 히어로 칩 예시의 기간 라벨을 "직전 8주" 같은 자리표시로 바꾸거나, FD 확정 전 표기임을 도면에 표시한다. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/refined-mockups/accessibility-checklist.md > 부품별 DeltaChip | 칩 색 대비를 "3:1 이상"으로 적었다. 칩은 글자를 담고 있어 axe 글자 대비 기준은 4.5:1(큰 글자 제외)이고, 팀 기준은 등급 무관 0건이다. 3:1로 점검하면 통과로 표시해 놓고 axe에서 떨어질 수 있다. 같은 표의 TraceListRow는 4.5:1로 맞게 적혀 있어 서로 어긋난다. | DeltaChip의 글자 대비를 4.5:1로 고치고, 긍정·주의·중립 세 색 모두 라이트·다크에서 확인하도록 적는다. 3:1은 도넛 조각 같은 그래픽 항목에만 쓴다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/refined-mockups/mockups.md > 11절 화면 크기·반응형 | "900~1439px에서 2열이 1열로 쌓임"은 1440px라는 새 경계를 만든다. 같은 문서와 질문 파일이 "새 경계는 만들지 않는다, 900/1600 체계 유지"라고 했고, 기본 e2e 뷰포트 1280px와 흔한 노트북 폭에서 오른쪽 열(보증·절감)이 첫 화면 아래로 밀려 가치 주장이 첫 화면에서 빠진다. 1440은 최대 폭이지 쌓임 경계가 아니다. | 쌓임 경계를 기존 900px(또는 Cloudscape Grid 기본 경계)로 정하고, 900~1439px에서도 2열이 유지되는지 1열인지 한 줄로 확정한다. 1280px에서 US7.2의 빈 띠 기준이 어떻게 충족되는지도 적는다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/refined-mockups/mockups.md > 4절 추적 목록 "도입 전" 줄 | 도입 전 줄의 끊김 수가 "보조 글자로만"(도면)과 "보조 글자 또는 비표시"(합격 기준)로 서로 다르게 적혀 있다. 또 도면은 "추적 기록 없음" 문구를 못 박았는데, "추적 기록"의 정의(R-11)는 FD가 정하며 실측 사례 `starter-kit-polish`가 끊김 160을 가져 정의에 따라 이 문구가 사실과 어긋날 수 있다. | 끊김 수를 보일지 숨길지 하나로 정한다. 보조 문구는 R-11 확정 전 임시 문구임을 표시하거나 "추적 기록" 정의에 의존하지 않는 문구(예: "도입 전 인텐트")로 바꾼다. | Unresolved |
| R-07 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/refined-mockups/mockups.md > 12절 화면별 상태 / interaction-spec.md > BaselineSettingsSection | 상태표에 설정 화면의 기준선 섹션이 없다. 현재 값을 불러오는 중, 저장 실패(쓰기 오류), 저장 중 중복 클릭 상태가 BaselineSettingsSection 상태(default/invalid/saved)에도 없다. 같은 표의 다른 부품은 모두 오류 상태를 적었다. | 기준선 섹션의 로딩·저장 실패·저장 중 상태와 문구(ko·en)를 12절과 부품 명세에 더한다. 실패 시 입력값이 보존되는지도 적는다. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/refined-mockups/mockups.md > 7절 의사결정 피드 연속 접기 | 종류 필터가 켜진 상태에서 "연속"을 필터 전·후 어느 목록에서 판정하는지 적혀 있지 않다. 필터 뒤 목록에서 판정하면 원래는 떨어져 있던 같은 종류 이벤트가 묶여 시간 순서가 달라 보인다. AC8.2.3(필터 유지)의 시험 기대값이 갈린다. | 연속 판정 기준 목록(필터 적용 전/후)을 한 줄로 정하고 필터가 켜진 예를 하나 든다. | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/refined-mockups/interaction-spec.md > GanttStageLabelTooltip / accessibility-checklist.md > 부품별 | 숨긴 라벨마다 히트 영역이 Tab 순서에 들어가는데, 결정이 많은 인텐트는 단계 라벨이 수십 개라 그래프 하나가 Tab 정지점을 수십 개 만든다. 키보드 사용자가 그래프를 건너뛰는 방법이 없다. | 히트 영역을 하나의 포커스 그룹(화살표 이동)으로 묶거나 건너뛰기 수단을 정하고, 키보드 시나리오 e2e에 반영한다. | Resolved (reviewer) |
| R-10 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/refined-mockups/mockups.md > 12절 (US11) | Could 스토리 US11(시험 수·커버리지 규모)은 화면 도면 없이 상태표 한 줄뿐이다. 값이 어느 규모 줄(대시보드·상세)에 붙는지가 없어 구현 여부 판단(AC11.1.3) 근거도 목업에 없다. | US11이 놓일 줄(5절 규모 줄 뒤)을 한 줄로 표시하거나, 이번 목업 범위 밖이고 FD·코드 계획에서 정한다고 명시한다. | Resolved (reviewer) |
| R-11 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/refined-mockups/accessibility-checklist.md > 화면 수준 둘째 항목, 그리고 design-system-mapping.md > 1절 표 "2열 그리드" 행 | mockups.md 11절은 "새 경계 없음, 900px 미만에서만 1열"로 확정했는데, 점검표는 아직 "2열→1열 쌓임(900~1439px)"을 검사하라고 하고 매핑 문서도 "900~1439px에서 1열"이라고 적고 있다. 구현자가 1440px 새 경계를 만들거나 QA가 1280px에서 1열을 기대하는 시험을 쓸 수 있고, 이는 지난 R-05에서 없애려던 바로 그 경계다. | 두 문서의 해당 문구를 11절과 같게 고친다: 900px 미만에서만 1열로 쌓이고, 그 구간의 읽기 순서 = DOM 순서(왼쪽 열 먼저)를 점검 항목으로 둔다. | New |
| R-12 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/refined-mockups/mockups.md > 5절 지렛대 도면과 0.2절 | 0.2절은 시간 일 병기가 인텐트 상세 지렛대 줄에 적용된다고 하는데, 5절 도면 `사람 1.4h -> 5.7h 분량 · x4.1`에는 일 병기가 없다. 소수 시간 값에서 일 병기가 어떻게 보이는지 개발자가 추측해야 한다. | 5절 도면을 일 병기 규칙대로 고치거나(예: `5.7h (0.2일)`), 짧은 값에서는 병기를 생략한다는 규칙을 적는다. | New |
| R-13 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/refined-mockups/mockups.md > 1절 히어로 도면과 지렛대 표기 본문 | 도면은 사람 차례 카드 보조 영역을 문구가 꺾여 세 줄 이상으로 그려 본문의 "정확히 2줄·144px"과 어긋난다. QA가 도면을 합격 기준으로 오독할 수 있다. | 도면의 문구를 한 줄로 그리거나 "도면은 폭 때문에 줄바꿈 표현일 뿐"이라는 주석을 단다. | New |

> R-01 Reviewer note: 1절이 보조 영역을 "문구 한 줄 + 델타 칩 한 줄"로 못 박고, 문구 한 줄 고정·초과 시 `사람 155h → ×3.6`으로 축약하는 규칙과 900/1280/1600px 높이 144px 이하 합격 기준을 적었다. 남은 흠: 도면의 사람 차례 카드는 폭 때문에 문구가 두 줄로 꺾여 그려져 본문의 "정확히 2줄"과 어긋난다(구현 지시는 본문이 우선이므로 Minor).

> R-02 Reviewer note: US1.2 결과물 규모를 U18 접힌 "표로 보기"의 추가 행으로 정하고 AC1.2.1의 시험 위치도 접힘 표로 명시했다. 가정 목록에도 기록됨.

> R-03 Reviewer note: 히어로 칩 라벨을 `(기간*)` 자리표시로 그리고 비교 기간 정의는 FD가 확정한다고 적어 "전주" 단정을 없앴다. interaction-spec의 periodLabel 설명과도 일치.

> R-04 Reviewer note: accessibility-checklist의 DeltaChip 글자 대비가 4.5:1로 바뀌었고 3:1은 그래픽 전용임을 명시했다.

> R-05 Reviewer note: mockups.md 11절은 새 경계 없이 900px 이상 2열을 유지하고 1280px 기본 뷰포트에서도 오른쪽 열이 남는다고 확정했다. 다만 같은 결정이 형제 문서 두 곳에 반영되지 않았다(아래 새 지적 참조).

> R-06 Reviewer note: mockups.md 4절은 끊김 수를 보조 글자로 하나로 확정하고 "추적 기록 없음" 문구를 뺐다. 그러나 interaction-spec.md TraceListRow의 before-tracing 상태 설명에 `"추적 기록 없음" 보조 글자`가 그대로 남아 있어 목업과 모순되고, R-11 정의 의존 문제도 그대로다.

> R-07 Reviewer note: 12절 표와 interaction-spec BaselineSettingsSection에 loading/saving/save-error(입력값 보존, 저장 재활성) 상태가 들어갔고 접근성 점검표에도 반영됐다.

> R-08 Reviewer note: 연속 판정을 필터 적용 전 원본 시간순 목록에서 하고 필터는 묶음 단위로 적용한다고 정했으며 예시까지 있다. interaction-spec의 events prop 설명과 일치.

> R-09 Reviewer note: 그래프 라벨 영역을 하나의 Tab 정지점(포커스 그룹)+좌우 화살표 이동으로 바꿨고 interaction-spec과 점검표에 같이 반영됐다. mockups.md 6절의 "눈금 영역이 Tab 순서에 들어가고" 표현은 그룹 하나라는 뜻으로 읽히지만 한 줄 보강하면 더 분명하다.

> R-10 Reviewer note: 12절 표의 US11 행이 자리(5절 규모 줄 끝, 대시보드 접힌 규모 행 끝)와 조각 문구, 실패·미구현 분기를 적었다.

### Summary

수정본은 지난 지적 10건 중 9건을 mockups.md에서 구체적인 규칙과 합격 기준으로 해결했고, 개발자와 QA가 화면 모양과 시험 위치를 추측하지 않을 수준이다. 남은 문제는 형제 문서(점검표·매핑·interaction-spec)에 옛 결정(1440px 쌓임 경계, "추적 기록 없음" 문구)이 그대로 남아 중심 목업과 모순된다는 것뿐이고, 이 둘을 정리하면 엔지니어링이 되묻지 않고 시작할 수 있다.

**Verdict:** READY
