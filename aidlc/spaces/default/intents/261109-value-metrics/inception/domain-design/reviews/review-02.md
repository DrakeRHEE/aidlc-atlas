**Collaborator:** aidlc-architect-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-09T08:02:13Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/components.md > 기계가 읽는 목록 (YAML) 의 ValueMetricsEngine·visual-kit·DeltaChip·ValueInsightsScreens 항목 | depends_on과 dependents가 맞물리지 않는 곳이 네 군데 있다. (1) web-u8-reports-analytics가 ValueMetricsEngine을 depends_on에 두는데(히어로 지렛대 값), ValueMetricsEngine의 dependents에는 ValueInsightsScreens만 있다. 요약 표(Dependents 열)에는 web-u8이 적혀 있어 표와 YAML도 어긋난다. (2) ValueInsightsScreens가 visual-kit을 depends_on에 두는데 visual-kit의 dependents에는 DeltaChip만 있다. (3) DeltaChip의 dependents에 ValueInsightsScreens가 있지만 ValueInsightsScreens의 depends_on에는 DeltaChip이 없다(visual-kit으로 적혀 있음). (4) visual-kit의 dependents에 DeltaChip이 있는데 DeltaChip의 depends_on은 빈 목록이다. 근본 원인은 DeltaChip을 별도 구성 요소로 선언하면서 동시에 "visual-kit 안의 부품"이라고 적어 둘의 관계가 포함인지 의존인지 정해지지 않은 것이다. 이 단계 정의의 well-formedness 규칙(depends_on/dependents 대칭)을 만족하지 못한다. | 네 군데를 대칭으로 맞춘다. 먼저 DeltaChip을 독립 구성 요소로 둘지 visual-kit의 변경 항목으로 흡수할지 정한다. 독립으로 두면 DeltaChip의 depends_on에 visual-kit을 넣고 ValueInsightsScreens는 DeltaChip과 visual-kit 중 실제로 쓰는 쪽을 depends_on에 쓰며, 흡수하면 DeltaChip 항목을 없애고 의존·추적(US5.1·US5.2·US10.x)을 visual-kit으로 옮긴다. ValueMetricsEngine의 dependents에 web-u8-reports-analytics를 추가하고, 다이어그램과 요약 표도 같이 고친다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/components.md > ValueMetricsEngine responsibilities 마지막 항목(FR11) 과 record-reader 항목; decisions.md > ADR-004 Decision | FR11(Could) 구현 시 "소비는 ValueMetricsEngine이 한다"(ADR-004)고 하면서, ValueMetricsEngine의 depends_on에 record-reader가 없고 record-reader의 dependents는 빈 목록이다. 숨은 의존이다. 소비 경로(스냅샷에 실려 오는지, record-reader의 index.ts를 요청 때 직접 호출하는지)가 정해지지 않았다. 기존 ESLint 경계는 서버 단위가 앞 번호 단위의 문만 가져오게 하고 기록 읽기는 U9처럼 record-reader의 index.ts를 통해서만 허용하므로, 새 단위가 record-reader를 직접 가져오는 것이 허용되는지, 아니면 U9 문이나 스냅샷으로 우회해야 하는지에 따라 구현이 달라진다. Could 항목이라도 미구현 분기를 남기려면 경계 위치는 지금 정해야 한다. | FR11의 소비 경로를 하나로 정하고 YAML에 반영한다. record-reader를 depends_on에 추가하고 record-reader의 dependents에 ValueMetricsEngine을 넣거나, 파싱 결과가 스냅샷·U9 문으로 흘러온다고 적어 새 직접 의존을 만들지 않는다. 어느 쪽이든 ESLint 경계 목록(새 단위의 허용 가져오기)에 필요한 변경을 "기존 구성 요소 변경" 표에 더한다. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/components.md > ValueInsightsScreens 항목(인텐트 상세 요약 탭 지렛대 줄)과 web-u4-decisions-time 항목; decisions.md > ADR-002 Consequences | 요약 탭의 지렛대 줄(FR1.3)을 web-u4가 ValueInsightsScreens를 직접 가져와 배치한다고 설계한다. 그런데 기존 ESLint 경계(NFR11.11)는 인텐트 상세(web-u4)가 다른 단위 화면 파일을 가져오지 못하게 하고, 비용·추적 같은 값은 숫자 자리(C26 slot)로만 들어오게 한다(eslint.config.js의 u4ScreenBoundary). ADR-002는 "web-u1이 web-u3 부품을 가져오는 선례"만 들고 이 규칙과 숫자 자리 선례는 다루지 않는다. 현재 규칙은 U5·U6·U9 화면만 막아 새 단위 import가 우연히 린트를 통과할 수 있지만, 규칙의 취지와 기존 확장 패턴(숫자 자리)을 거스른다. 대시보드·설정에는 같은 문제가 없다(자리 주인이 부품을 import하는 선례가 맞는지는 별개). | web-u4 요약 탭의 지렛대 줄은 기존 숫자 자리(C26) 메커니즘으로 새 단위가 등록하는 방식으로 바꾸거나, 직접 가져오기를 택한다면 NFR11.11의 예외를 ADR-002에 명시하고 ESLint 경계 변경(어떤 규칙을 어떻게 고치는지)을 "기존 구성 요소 변경" 표에 올린다. | Resolved (reviewer) |
| R-04 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/components.md > ValueMetricsEngine behaviour(snapshotId 키 캐시 슬롯)와 BaselineStore | 캐시 슬롯을 U8 선례대로 snapshotId로 키 잡는다고만 적었다. 그런데 이 값 중 절감 추정은 스냅샷이 아닌 BaselineStore의 사용자 입력(저장 즉시 바뀜)에 의존하므로, 기준선을 저장해도 snapshotId가 그대로면 이전 절감 값이 캐시에서 계속 나간다. 실제/샘플 모드가 구역별 기준선을 읽는데 모드도 키에 없다. 같은 문제를 U6가 "키 snapshotId \| 카탈로그 updatedAt \| 모드"로 풀어 놓은 선례가 있다. 또 여러 단위 문을 한 요청에서 읽을 때 U8이 쓰는 snapshotId 일치 확인·재시도(최대 5회, 불일치 시 409) 같은 일관성 규칙이 이 설계에는 없다. | 캐시 키에 Baseline.updatedAt(또는 기준선 해시)과 모드를 포함한다고 명시하고, 여러 문에서 읽은 값의 스냅샷 일관성 확인 방식(U8 선례 복제 또는 이유 있는 생략)을 behaviour에 적는다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/components.md > server-u8-reports-analytics behaviour 와 Assumptions; 기존 구성 요소 변경 표 | U8 핵심 지표(결정 추적률·사람 차례 %) 재사용 방식을 "문 함수 노출 또는 같은 계산 재호출"로 열어 두었고, server-u8 항목은 "변경 없음 또는 문 노출만"이라 적는다. 그런데 "기존 구성 요소 변경" 표에는 server-u8이 없다. U8 index.ts는 HTTP용 ReportsAnalytics 클래스를 내보내고 핵심 지표 계산은 value-metrics/ 하위에 있어, "문 노출"이 필요할 가능성이 크다. 이렇게 두면 변경 범위(U8 시험·응답 불변 확인)가 다음 단계에서야 드러난다. | server-u8 변경 여부를 확정하거나, 확정할 수 없다면 변경 표에 "(조건부) U8 문 노출, 기존 응답 모양 불변"을 올리고 판단 기준을 적는다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/decisions.md > ADR-001 Consequences | "U3~U9 여섯 문에 의존"이라 적었으나 components.md의 depends_on은 U3·U4·U5·U8·U9 다섯 문과 BaselineStore다(U6·U7 없음). 숫자가 산출물끼리 어긋난다. | "다섯 단위 문(U3·U4·U5·U8·U9)과 BaselineStore"로 고친다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/components.md > Assumptions & Open Questions 첫 항목 | 새 단위 번호를 "u22류"라 적었지만 현재 서버·화면 폴더는 u1~u9까지이고, 서버 ESLint 규칙은 폴더 번호 순서(앞 번호만)에 걸려 있다. ADR-001의 "U9 뒤 번호"는 u10이어야 하는데 번호 체계가 문서마다 다르다(인텐트 단위 번호와 폴더 번호 혼재). Units Generation에 넘기기 전에 어느 체계인지 구분이 필요하다. | 폴더 번호(u10)와 작업 단위 번호(Units Generation의 U22류)를 구분해 적거나, 폴더 번호는 Units Generation이 정한다고 명시한다. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/components.md > ValueInsightsScreens behaviour 및 Assumptions의 자리 계약 항목 | 자리 등록이 app-shell의 C13 등록 수집을 통해 이뤄진다고만 적혀 있다. app-shell과의 의존 방향(ValueInsightsScreens가 app-shell 등록 API를 쓰는지, main.tsx가 조립하는지)은 YAML에 없고, 요약 탭의 "지렛대 줄"이 숫자 자리(C26)에 맞는지, 새 자리 종류가 필요한지도 열린 가정으로 남아 있다. 기존 화면들도 app-shell을 YAML에 선언하지 않으므로 그 방식과는 일관된다. 다만 R-03이 의존하는 핵심 계약이 미확정이다. | Contract Design 또는 Functional Design의 필수 산출물로 "자리 계약"(자리 종류, 등록 주체, 조립 위치)을 명시한다. 요약 탭 지렛대 줄이 기존 C26 숫자 자리로 표현되지 않으면 이 단계의 가정을 되돌려 자리 주인 변경으로 기록한다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/domain-design/components.md > record-reader FR11 항목 | FR11을 구현하면 스냅샷 모양이 바뀐다. 스냅샷 타입과 적재의 소유 단위, 그리고 시험 수·커버리지 필드가 기존 스냅샷 소비자에 영향 없음을 보장하는 방식이 적혀 있지 않다. Could 항목이라 지금은 차단 사항이 아니다. | FR11을 채택하는 시점에 스냅샷 확장 필드를 선택 필드로 정의하고, 기존 응답 불변(NFR7)을 시험 항목에 넣는다. | New |

> R-01 Reviewer note: DeltaChip이 독립 구성 요소 선언에서 visual-kit의 변경으로 흡수되어 이중 선언이 사라졌다. depends_on/dependents 대칭을 전 항목에 대조한 결과 모두 일치한다. 예: ValueMetricsEngine의 U3·U4·U5·U8·U9·BaselineStore와 web-u8·ValueInsightsScreens, BaselineStore와 app-settings, ValueInsightsScreens와 visual-kit·web-u2, visual-kit의 dependents 3곳. 자리 등록은 점선으로만 그려지고 YAML 간선이 아니라는 구분도 일관된다.

> R-02 Reviewer note: FR11 소비 경로가 스냅샷 경유로 확정되었다. record-reader가 읽기 때 값을 싣고 ValueMetricsEngine은 스냅샷 값만 소비한다. components.md의 ValueMetricsEngine과 record-reader 항목, ADR-004가 서로 맞는다. 숨은 모듈 의존은 없다.

> R-03 Reviewer note: 대시보드(web-u3)와 요약 탭(web-u4)은 자리 등록으로 전달하고, web-u2만 직접 배치로 구분했다. web-u4의 "다른 단위 화면 가져오기 금지" 경계와 더 이상 충돌하지 않는다. 남은 미확정 사항은 New findings에 별도로 적었다.

> R-04 Reviewer note: 캐시 키가 `snapshotId \| 현재 모드 기준선의 updatedAt \| 데이터 모드`로 바뀌었다. BaselineStore가 저장 성공 시 updatedAt을 올리는 책임도 명시되어, components.md와 ADR-001이 서로 맞는다.

> R-05 Reviewer note: U8 재사용 방식이 "문 노출"로 확정되었다. server-u8의 behaviour와 "기존 구성 요소 변경" 표에 모두 반영되었다.

> R-06 Reviewer note: ADR-001이 "다섯 문(U3·U4·U5·U8·U9)"으로 고쳐져 YAML의 depends_on 5개와 일치한다.

> R-07 Reviewer note: Assumptions에서 폴더 번호(u10)와 작업 단위 번호(U22~)를 다른 체계로 구분했다. 다만 domain-design-questions.md Q1 본문에는 "U22류"라는 표기가 남아 있다. 이는 질문 기록이라 설계 산출물에는 영향이 없다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| YAML depends_on/dependents 대칭 수동 대조 | PASS | 전 항목에서 양방향이 일치한다. |
| traceability.json 대조 | PASS | US 29건이 모두 target을 가지며 reverse는 비어 있다. |

### Summary

앞선 지적 R-01~R-07은 모두 수정본에서 해소되었고 의존 그래프는 대칭이며 순환이 없다. 남은 것은 자리 등록 계약 확정과 FR11 스냅샷 확장이라는 Minor 두 건뿐이라 개발자가 판단을 되묻지 않고 구현에 들어갈 수 있다.

**Verdict:** READY
