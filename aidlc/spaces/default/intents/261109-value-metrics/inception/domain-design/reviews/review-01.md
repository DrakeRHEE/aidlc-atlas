**Collaborator:** aidlc-architect-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-09T07:51:37Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/components.md > 기계가 읽는 목록 (YAML) 의 ValueMetricsEngine·visual-kit·DeltaChip·ValueInsightsScreens 항목 | depends_on과 dependents가 맞물리지 않는 곳이 네 군데 있다. (1) web-u8-reports-analytics가 ValueMetricsEngine을 depends_on에 두는데(히어로 지렛대 값), ValueMetricsEngine의 dependents에는 ValueInsightsScreens만 있다. 요약 표(Dependents 열)에는 web-u8이 적혀 있어 표와 YAML도 어긋난다. (2) ValueInsightsScreens가 visual-kit을 depends_on에 두는데 visual-kit의 dependents에는 DeltaChip만 있다. (3) DeltaChip의 dependents에 ValueInsightsScreens가 있지만 ValueInsightsScreens의 depends_on에는 DeltaChip이 없다(visual-kit으로 적혀 있음). (4) visual-kit의 dependents에 DeltaChip이 있는데 DeltaChip의 depends_on은 빈 목록이다. 근본 원인은 DeltaChip을 별도 구성 요소로 선언하면서 동시에 "visual-kit 안의 부품"이라고 적어 둘의 관계가 포함인지 의존인지 정해지지 않은 것이다. 이 단계 정의의 well-formedness 규칙(depends_on/dependents 대칭)을 만족하지 못한다. | 네 군데를 대칭으로 맞춘다. 먼저 DeltaChip을 독립 구성 요소로 둘지 visual-kit의 변경 항목으로 흡수할지 정한다. 독립으로 두면 DeltaChip의 depends_on에 visual-kit을 넣고 ValueInsightsScreens는 DeltaChip과 visual-kit 중 실제로 쓰는 쪽을 depends_on에 쓰며, 흡수하면 DeltaChip 항목을 없애고 의존·추적(US5.1·US5.2·US10.x)을 visual-kit으로 옮긴다. ValueMetricsEngine의 dependents에 web-u8-reports-analytics를 추가하고, 다이어그램과 요약 표도 같이 고친다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/components.md > ValueMetricsEngine responsibilities 마지막 항목(FR11) 과 record-reader 항목; decisions.md > ADR-004 Decision | FR11(Could) 구현 시 "소비는 ValueMetricsEngine이 한다"(ADR-004)고 하면서, ValueMetricsEngine의 depends_on에 record-reader가 없고 record-reader의 dependents는 빈 목록이다. 숨은 의존이다. 소비 경로(스냅샷에 실려 오는지, record-reader의 index.ts를 요청 때 직접 호출하는지)가 정해지지 않았다. 기존 ESLint 경계는 서버 단위가 앞 번호 단위의 문만 가져오게 하고 기록 읽기는 U9처럼 record-reader의 index.ts를 통해서만 허용하므로, 새 단위가 record-reader를 직접 가져오는 것이 허용되는지, 아니면 U9 문이나 스냅샷으로 우회해야 하는지에 따라 구현이 달라진다. Could 항목이라도 미구현 분기를 남기려면 경계 위치는 지금 정해야 한다. | FR11의 소비 경로를 하나로 정하고 YAML에 반영한다. record-reader를 depends_on에 추가하고 record-reader의 dependents에 ValueMetricsEngine을 넣거나, 파싱 결과가 스냅샷·U9 문으로 흘러온다고 적어 새 직접 의존을 만들지 않는다. 어느 쪽이든 ESLint 경계 목록(새 단위의 허용 가져오기)에 필요한 변경을 "기존 구성 요소 변경" 표에 더한다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/components.md > ValueInsightsScreens 항목(인텐트 상세 요약 탭 지렛대 줄)과 web-u4-decisions-time 항목; decisions.md > ADR-002 Consequences | 요약 탭의 지렛대 줄(FR1.3)을 web-u4가 ValueInsightsScreens를 직접 가져와 배치한다고 설계한다. 그런데 기존 ESLint 경계(NFR11.11)는 인텐트 상세(web-u4)가 다른 단위 화면 파일을 가져오지 못하게 하고, 비용·추적 같은 값은 숫자 자리(C26 slot)로만 들어오게 한다(eslint.config.js의 u4ScreenBoundary). ADR-002는 "web-u1이 web-u3 부품을 가져오는 선례"만 들고 이 규칙과 숫자 자리 선례는 다루지 않는다. 현재 규칙은 U5·U6·U9 화면만 막아 새 단위 import가 우연히 린트를 통과할 수 있지만, 규칙의 취지와 기존 확장 패턴(숫자 자리)을 거스른다. 대시보드·설정에는 같은 문제가 없다(자리 주인이 부품을 import하는 선례가 맞는지는 별개). | web-u4 요약 탭의 지렛대 줄은 기존 숫자 자리(C26) 메커니즘으로 새 단위가 등록하는 방식으로 바꾸거나, 직접 가져오기를 택한다면 NFR11.11의 예외를 ADR-002에 명시하고 ESLint 경계 변경(어떤 규칙을 어떻게 고치는지)을 "기존 구성 요소 변경" 표에 올린다. | New |
| R-04 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/components.md > ValueMetricsEngine behaviour(snapshotId 키 캐시 슬롯)와 BaselineStore | 캐시 슬롯을 U8 선례대로 snapshotId로 키 잡는다고만 적었다. 그런데 이 값 중 절감 추정은 스냅샷이 아닌 BaselineStore의 사용자 입력(저장 즉시 바뀜)에 의존하므로, 기준선을 저장해도 snapshotId가 그대로면 이전 절감 값이 캐시에서 계속 나간다. 실제/샘플 모드가 구역별 기준선을 읽는데 모드도 키에 없다. 같은 문제를 U6가 "키 snapshotId \| 카탈로그 updatedAt \| 모드"로 풀어 놓은 선례가 있다. 또 여러 단위 문을 한 요청에서 읽을 때 U8이 쓰는 snapshotId 일치 확인·재시도(최대 5회, 불일치 시 409) 같은 일관성 규칙이 이 설계에는 없다. | 캐시 키에 Baseline.updatedAt(또는 기준선 해시)과 모드를 포함한다고 명시하고, 여러 문에서 읽은 값의 스냅샷 일관성 확인 방식(U8 선례 복제 또는 이유 있는 생략)을 behaviour에 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/components.md > server-u8-reports-analytics behaviour 와 Assumptions; 기존 구성 요소 변경 표 | U8 핵심 지표(결정 추적률·사람 차례 %) 재사용 방식을 "문 함수 노출 또는 같은 계산 재호출"로 열어 두었고, server-u8 항목은 "변경 없음 또는 문 노출만"이라 적는다. 그런데 "기존 구성 요소 변경" 표에는 server-u8이 없다. U8 index.ts는 HTTP용 ReportsAnalytics 클래스를 내보내고 핵심 지표 계산은 value-metrics/ 하위에 있어, "문 노출"이 필요할 가능성이 크다. 이렇게 두면 변경 범위(U8 시험·응답 불변 확인)가 다음 단계에서야 드러난다. | server-u8 변경 여부를 확정하거나, 확정할 수 없다면 변경 표에 "(조건부) U8 문 노출, 기존 응답 모양 불변"을 올리고 판단 기준을 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/decisions.md > ADR-001 Consequences | "U3~U9 여섯 문에 의존"이라 적었으나 components.md의 depends_on은 U3·U4·U5·U8·U9 다섯 문과 BaselineStore다(U6·U7 없음). 숫자가 산출물끼리 어긋난다. | "다섯 단위 문(U3·U4·U5·U8·U9)과 BaselineStore"로 고친다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/components.md > Assumptions & Open Questions 첫 항목 | 새 단위 번호를 "u22류"라 적었지만 현재 서버·화면 폴더는 u1~u9까지이고, 서버 ESLint 규칙은 폴더 번호 순서(앞 번호만)에 걸려 있다. ADR-001의 "U9 뒤 번호"는 u10이어야 하는데 번호 체계가 문서마다 다르다(인텐트 단위 번호와 폴더 번호 혼재). Units Generation에 넘기기 전에 어느 체계인지 구분이 필요하다. | 폴더 번호(u10)와 작업 단위 번호(Units Generation의 U22류)를 구분해 적거나, 폴더 번호는 Units Generation이 정한다고 명시한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 수동 대칭 검사 (YAML depends_on/dependents) | 네 군데 불일치 | 첫 번째 지적 참조. 순환 의존은 없음: ValueMetricsEngine, BaselineStore, ValueInsightsScreens, 기존 서버 단위 사이 방향이 한쪽이고 화면 쪽도 DeltaChip과 visual-kit 이외에는 단방향이다. |
| 이름 유일·참조 선언·자기 의존·엔티티 소유 | 통과 | 참조된 구성 요소는 모두 선언돼 있다(api-client는 본문에만 나오고 YAML 참조 아님). Baseline 소유는 BaselineStore 하나이고 식별자 mode가 있다. |
| traceability.json 대 stories.md | 통과 | US 28개가 모두 코드 구성 요소로 이어지며 존재하지 않는 대상은 없다. |
| ADR 필수 항목 | 통과 | ADR-001~006에 Context·Decision·Consequences·Alternatives Rejected가 있고 대안은 각각 구체적이다(ADR-004는 대안 하나뿐이나 제약 귀결로 근거가 적혀 있다). |

### Summary

구성 요소 경계(새 서버 단위 하나, 기준선 구역, 화면 부품 소유와 배치의 분리)와 추적·ADR은 대체로 견고하다. 다만 YAML 의존 대칭 불일치 네 군데, FR11의 숨은 record-reader 의존, web-u4 요약 탭의 기존 숫자 자리 경계와의 충돌, 기준선 저장이 캐시에 반영되지 않는 키 설계 구멍이 구현 전에 정리돼야 한다.

**Verdict:** NOT-READY
