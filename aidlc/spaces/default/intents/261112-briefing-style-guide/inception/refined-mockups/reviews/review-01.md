## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-11-12T11:22:43Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/refined-mockups/interaction-spec.md > F3 Error paths, ConsentModal States (loading) | 계정을 확인하지 못해도 동의가 막히지 않고, 계정 확인 중에도 [동의하고 켜기]가 켜져 있다. 사용자가 "받는 곳"을 보지 못한 채 되돌릴 수 없는 바깥 전송에 동의할 수 있다. AC4.1.2는 동의 화면이 계정·리전·모델을 보여야 한다고 하는데, 이 설계는 계정 칸이 비거나 "확인 못함"이어도 동의가 성립한다. | 계정 확인이 끝나기 전에는 [동의하고 켜기]를 꺼 두거나, 확인 못함일 때는 동의 대신 "프로필 확인" 안내만 보이게 할지 정한다. 어느 쪽이든 목업의 동의 모달 상태(loading, error)와 AC4.1.2 사이의 차이를 Functional Design이 닫도록 열린 질문에 명시한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/refined-mockups/mockups.md > Assumptions & Open Questions 첫 항목(캡처 표의 "모달 두 줄") 및 5절 | 동의 모달과 미리보기 모달은 실제 모드에서만 뜬다(AC3.7.5: 샘플 모드는 동의·미리보기 없음). 그런데 팀 관행은 화면 캡처를 샘플 모드로만 찍으라고 한다. 모달 캡처 두 줄을 어떻게 찍을지 정해지지 않았다. 5.1의 계정 번호 칸은 실제 AWS 프로필이 있어야 채워진다. | 모달 캡처를 가짜 클라이언트와 고정 계정 값을 쓰는 실제 모드(자격 증명 없음)로 찍는지, 아니면 캡처 표에서 뺄지 정한다. 어느 쪽이든 Build and Test에서 팀 관행(샘플 모드만, 실제 계정 번호 미기록)과 어긋나지 않게 이 단계에서 명시한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/refined-mockups/mockups.md > 2절 "리드 문장 영역" 셋째 항목 | 대시보드의 "브리핑 보기" 링크가 "interaction-spec.md 2절"의 펼침 방식으로 간다고 하지만, 그 문서에는 조직 브리핑을 펼치는 동작이 없다(BriefingCard의 `headingLevel` 3 언급뿐). 조직 브리핑을 아직 만들지 않았을 때 대시보드에서 "만들기"를 누를 자리도 없어, 조직 브리핑을 어떻게 처음 만드는지 알 수 없다. 해당 스토리(US3.8)는 Could다. | 조직 브리핑의 펼침 위치(대시보드 안 인라인인지, 다른 화면인지)와 처음 만드는 진입점을 그리거나, US3.8을 뺄 때만 없어지는 부분임을 목업에 명시한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/refined-mockups/mockups.md > 3.1 카드 머리 | 비용을 "약 $0.04"로 그렸지만 AC3.5.2는 화면에 "추정"으로 표시하라고 한다. 단가를 모를 때 "비용 모름"(AC3.5.4)은 있다. | 머리 오른쪽 표기를 "추정 $0.04" 같이 AC3.5.2와 맞춘다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/refined-mockups/interaction-spec.md > BriefingCard States | 화면 언어를 ko에서 en으로 바꾸면(AC3.1.3: 언어별 캐시) 카드가 어떤 상태가 되는지 없다. 다른 언어의 결과가 있는지, `ready`로 돌아가 [만들기]를 눌러 횟수를 쓰게 되는지 알 수 없다. | 언어 전환 때의 카드 상태(예: 다른 언어 브리핑은 숨기고 `ready`, 또는 안내 한 줄)를 상태 표에 한 줄로 정한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/refined-mockups/interaction-spec.md > 1.5 마지막 두 항목 | 같은 키 동시 요청에서 미리보기 모달은 처음 누른 탭에만 뜨고 다른 탭은 Spinner로 기다린다고 했다. 첫 탭이 [취소]하거나 모달을 열어 둔 채 두면 다른 탭의 Spinner가 어떻게 풀리는지 없다. | 첫 탭이 취소하면 다른 탭이 `ready`로 돌아간다는 규칙(또는 대기 시간 상한)을 한 줄 더한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/refined-mockups/interaction-spec.md > SpaceStatusCards | 스페이스가 많을 때(예: 20개 이상)의 처리가 없다. 한 줄에 3~4개로 넘치면 다음 줄로 간다고만 있어, 대시보드가 "팀 상황" 때문에 길어질 수 있다. | 표시 상한이나 쪽 나눔 여부를 정하거나, 상한 없음을 가정으로 적는다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/refined-mockups/mockups.md > 9절 히트맵 그림 | "칸 안 첫 숫자 = 농도 단계 1~5, 값 숫자는 단계 3 이상 칸에만"이라는 그림이 AC9.7.4(숫자는 단계 3 이상 칸에만)와 달리 단계 숫자를 칸에 직접 그리는 것으로 읽힌다. 개발자가 단계 숫자를 화면에 그려야 하는지 알 수 없다. | 단계 숫자는 설명용이고 화면에는 색과 단계 3 이상의 값만 보인다고 그림 주석을 고친다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/refined-mockups/mockups.md > 전체(US13.1, US13.2) | Could인 US13.1(보고에 담긴 브리핑)과 US13.2(직전 브리핑과의 차이)에 해당하는 그림이 없다. 보고 화면(9절)에도 브리핑 내보내기 항목이 없다. 입력에 없는 것을 지어내지 않으려는 의도는 알겠지만, 빠졌다는 사실이 가정으로 적혀 있지 않다. | `Assumptions & Open Questions`에 US13을 이 단계에서 그리지 않았고 구현 시 Functional Design이 정한다고 한 줄 적는다. | New |

### Summary

스토리 US1~US12의 화면과 상태, 접근성 점검, 토큰 대응이 대부분 갖춰져 있어 개발자가 큰 되묻기 없이 시작할 수 있다. 다만 동의 모달이 계정을 확인하지 못해도 동의를 받는 문제와 모달 캡처 방법이 팀 관행과 어긋나는 문제 두 가지는 승인 전에 가볍게라도 정하고 가는 것이 좋다. 나머지는 Functional Design에서 닫아도 되는 모서리다.
