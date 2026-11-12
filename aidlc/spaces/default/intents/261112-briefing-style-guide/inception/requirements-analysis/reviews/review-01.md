## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-11-12
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/requirements-analysis/requirements.md > FR2.1, FR2.2, FR2.3, FR1.5 | 바깥으로 나가는 데이터가 완전히 막혀 있지 않다. 가명 처리(FR2.3)는 사람 이름과 이메일에만 적용된다. 사실 묶음에 어떤 문자열 필드가 들어가는지는 열거되어 있지 않다. 스페이스·인텐트·프로젝트·단계 이름과 FR1.5의 deferred-backlog "행 제목"은 원격 저장소에서 온 자유 글이다. 이 글에 사람 이름이나 지시문이 섞일 수 있다. 그런데 이 글을 보내는지, 어떻게 제한하는지 적혀 있지 않다. Bedrock 자료 2장 2번이 기록 원문을 막는 이유가 바로 프롬프트 주입 위험과 전송량 축소인데, FR2.2의 시험도 "원문 표본이 안 나온다"만 본다. | 사실 묶음에 실릴 수 있는 문자열 필드를 허용 목록으로 열거한다(예: 인텐트 라벨, 단계 이름, 스페이스 이름). 목록 밖 문자열은 보내지 않는다고 못 박는다. 행 제목처럼 자유 글인 값은 길이와 문자 제한을 두고, "데이터이지 지시가 아니다"로 다룬다고 쓴다. 이름처럼 보이는 필드도 가명 처리 대상에 넣는다. FR2.2·FR2.3의 판정 기준에 "허용 목록 밖 문자열 0건" 시험을 더한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/requirements-analysis/requirements.md > FR7.3, FR7.4, 5절 "Assumptions & Open Questions"의 FD 목록 | FR7.3은 "파일별 바이트 상한"을 두라고만 한다. 상한 값은 정해져 있지 않다. FD 열린 질문 목록에도 `N KB`만 있고 이 상한 값은 없다. 상한을 넘은 감사 파일을 어떻게 다룰지도 없다(앞부분만 읽는지, 그 파일만 건너뛰는지, 부분 커서를 남겨 FR7.2처럼 다음 읽기에서 진척하는지). FR7.4는 건너뛰고 "읽기 문제"로 기록한다고 정했다. 판정 기준은 "해시 대상 바이트가 N KB 이하"뿐이라 상한 자체를 시험할 수 없다. | 감사 파일 상한 초과 시의 동작을 정한다(FR7.2의 커서와 어떻게 맞물리는지 포함). 판정 기준을 더한다. 예: 상한보다 큰 지어낸 감사 파일에서 메모리 할당이 상한 이하이고, 읽기 문제가 기록되고, 다른 파일 읽기는 영향이 없다. 상한 값이 FD에서 정해지도록 열린 질문 목록에 올린다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/requirements-analysis/requirements.md > FR3.5 | 요청서의 캐시 키(snapshotId + 사실 묶음 해시)와 5분 자동 다시 읽기 문제를 FD로 넘겼다. 이 넘김은 합당하다. 다만 통과 조건이 없다. 요청서대로 키에 snapshotId를 그대로 넣으면 자동 다시 읽기마다 같은 내용이어도 캐시가 비고, 호출 비용이 불필요하게 든다. | FR3.5에 결과 기준을 못 박는다. 예: 내용이 같은 사실 묶음은 자동 다시 읽기 뒤에도 Bedrock을 다시 부르지 않는다. 요청서 키 규칙과 달라지면 그 사실과 이유를 FD가 기록한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/requirements-analysis/requirements.md > FR3.1, FR3.3 | 부분 실패 구석이 비어 있다. (1) 검증에서 문장이 버려져 주요 안건이 3개 미만이 되거나 모두 버려지면 카드가 어떻게 보이는지 없다. (2) 숫자만 대조하므로 방향·대상 같은 질적 주장(예: 증가/감소, 어느 사람)은 검증되지 않는다. 이 한계가 적혀 있지 않다. (3) 문장 속 숫자를 어떻게 뽑는지(단위, 퍼센트, 한글 수사)는 말하지 않는다. | FR3.3에 다음을 더한다. 안건 3개 미만이거나 모두 버려졌을 때의 표시를 정한다. 검증이 보장하는 범위와 보장하지 않는 범위를 명시한다. 숫자 추출 규칙은 FD 항목으로 올린다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/requirements-analysis/requirements.md > FR3.4, FR4.5, FR4.8 | 비용 통제의 구석이 비어 있다. (1) 같은 키로 동시에 누른 요청(두 탭, 연타)을 한 번의 호출로 합치는지 없다. (2) 생성 횟수 상한에서 실패한 호출과 거부된 호출을 세는지 없다. (3) 생성 요청이 변경 요청 방식이어서 기존 Origin 검사가 적용되는지 확인되어 있지 않다. 비용이 드는 경로다. | 동시 요청은 호출 한 번으로 합친다는 기준을 더한다. 횟수에 포함되는 결과 코드를 정한다. 생성 요청이 Origin 검사 대상인 변경 요청 방식임을 FR4.8에 쓰고 시험하게 한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/requirements-analysis/requirements.md > FR3.10, FR9.2, 4절 "빼는 순서", traceability.json | Q1 B의 우선순위는 FR3.10과 4절에 "가장 먼저 뺀다"로 적혔다. 그런데 FR3 머리글은 Must이고 traceability.json에는 우선순위 필드가 없다. 읽는 사람이 FR3.10도 Must로 오해하기 쉽다. 또 FR3.10을 빼면 FR9.2의 대시보드 맨 위 "리드 문장 + 조직 브리핑 요약"과 FR1.3의 조직 전체 목록이 어떻게 되는지 없다. | FR3.10 제목에 우선순위 표시를 직접 쓴다(예: "Must 계열이지만 최후순위, 가장 먼저 뺌"). FR3.10을 뺄 때의 대시보드 대체 모습을 한 줄로 정한다. 예: 리드 문장만 두고 특이점 개수와 스페이스 브리핑 링크를 둔다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/requirements-analysis/requirements.md > NFR12, FR4.2, FR4.4 | 수동 실제 호출 1회(Q4 X)의 조건이 얇다. (1) 앱 기본이 아닌 관리자 권한 기본 프로필(Bedrock 자료 1.1)을 이 호출에 쓰지 않고 전용 최소 권한 프로필을 쓴다는 문장이 없다. FR4.4는 앱 일반만 말한다. (2) 요청자의 허락이 이 1회와 이번 사실 묶음에만 미치고, 앱 기본값이나 실명 전송으로는 넓어지지 않는다는 선이 없다. (3) 기본 모델이 `global.` 추론 프로필인데 FR4.2의 "어느 리전으로" 표시가 이 경우 어떻게 되는지 없다. | NFR12에 전용 최소 권한 프로필로 부른다는 문장과 허락의 범위(1회, 가명 사실 묶음만)를 쓴다. FR4.2에 global 프로필일 때 동의 화면이 보이는 표기(추론 리전이 고정되지 않음)를 FD 항목으로 올린다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/requirements-analysis/requirements.md > FR4.6, NFR2 | 로그 규칙이 정상 경로만 덮는다. 바깥 호출 클라이언트가 던지는 오류 객체에는 요청·응답 일부나 자격 증명 정보가 들어갈 수 있다. FR7.5가 `unhandledRejection`에 이름·코드만 남기게 한 것과 같은 규칙이 Bedrock 호출 오류 경로에는 명시되어 있지 않다. | FR4.6에 "Bedrock 호출에서 잡힌 오류도 오류 이름·코드만 기록한다"와 이를 확인하는 시험(오류 메시지에 원문이 든 가짜 클라이언트)을 더한다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/requirements-analysis/requirements.md > FR7.1, FR2.4, FR1.1 | 오래된 출처가 특이점에 미치는 영향이 없다. 마지막 정상 데이터를 지금 시각 기준으로 계산하면 "오래 머문 단계"와 "긴 사람 대기"가 거짓으로 커진다. 한 번도 성공하지 못한 출처와 설정에서 제거된 출처는 오래됨으로 남는지도 없다. | 오래된 출처에서 나온 특이점에 오래됨 표시를 붙이거나 시각 기준을 마지막 정상 읽기 시각으로 쓴다는 기준을 정한다. 처음부터 실패한 출처와 제거된 출처의 처리를 한 줄로 쓴다. | New |
| R-10 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/requirements-analysis/requirements.md > FR1.1, FR1.5 | 같은 승인 대기 단계가 "긴 사람 대기"와 "결정 대기(1)" 두 특이점으로 동시에 나올 수 있다. 중복을 합치는 규칙이 없다. | 한 대상에서 두 종류가 겹칠 때 하나로 합치거나 둘 다 보이는 규칙을 정한다. 위 둘을 서로 다른 특이점 id로 유지하는지도 함께 쓴다. | New |
| R-11 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/requirements-analysis/requirements.md > FR6.1, FR6.5, FR9.3, FR12.1 | 확정 SG 규칙 몇 개가 FR 문장에서 빠졌다. SG-14의 넓은 표 "가로 스크롤 + 첫 열 고정"(인텐트 목록·추적·비용 순위)이 FR6.1·FR6.5 어디에도 없다. SG-18의 "마지막 점만 그림", SG-32의 "숫자는 단계 3 이상 칸에만", SG-34의 확장 아이콘 통일도 문장에는 없다. 범위 참조(SG-17~21 식)로 받을 수는 있다. 하지만 FR12.1의 "약 27곳"은 "목록의 곳 전부"가 아니라 "약"이라 통과 기준이 모호하다. | 빠진 SG 규칙을 해당 FR에 한 줄씩 더한다. 또는 "SG 번호 범위의 모든 문장을 포함한다"고 명시한다. FR12.1의 판정 기준을 "deferred-backlog 목록에 적힌 모든 곳"으로 바꾼다. | New |

### Validation Tool Results

- 별도 검증 도구는 돌리지 않았다. 대신 `traceability.json`의 ID와 `requirements.md`의 ID를 눈으로 대조했다. FR1.1~1.6, FR2.1~2.5, FR3.1~3.10, FR4.1~4.8, FR5.1~5.8, FR6.1~6.7, FR7.1~7.5, FR8.1~8.3, FR9.1~9.5, FR10.1, FR11.1~11.2, FR12.1, FR13.1~13.2와 NFR1~NFR12가 양쪽에서 정확히 일치했다. 목록에 없는 ID도, 빠진 ID도 없다.
- 요청서와 비교한 결과: Must 1~8, Should 9~11, Could 12~13, 제외 항목, 제약이 모두 요구사항에 있다. 조용한 축소나 확장은 위 Minor에 적은 SG 문장 누락 외에는 찾지 못했다.
- 요청자 답변 반영: Q1 B는 FR3.10, FR1.3, FR9.2에 반영되었고 우선순위 표시는 위 Minor를 보라. Q2 A는 FR1.5에 두 원천으로 반영되었다. Q3 A는 FR2.3과 5절 범위 밖에 실명 스위치 없음으로 반영되었다. Q4 X는 NFR12에 반영되었고, 질문 파일에 요청자 원문이 그대로 남아 있다.
- 모순 점검: axe는 NFR3이 팀 규칙(등급 무관 0건)으로 풀었다. 실제 호출과 Forbidden 규칙은 가명 사실 묶음·1회·사전 승인으로 충돌하지 않는다. snapshotId와 5분 다시 읽기는 FD로 넘겼고 통과 조건이 빠져 있다(Minor).

### Summary

Critical은 없다. 요청서의 Must/Should/Could와 제외·제약, 요청자 답변 Q1~Q4가 충실하게 담겼고 traceability.json도 정확하다. 그래서 READY로 본다. 다만 두 Major(사실 묶음에 실릴 문자열 허용 목록 부재, CR-3 바이트 상한의 값과 초과 동작 부재)는 Functional Design 입력으로 반드시 넘겨야 한다. 가능하면 이 단계에서 문장 한두 줄로 먼저 정하는 편이 낫다.
