## Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-10T14:58:29Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Critical | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-requirements/security-requirements.md > NFR3.282 (그리고 nfr-requirements-questions.md > Questions "없음") | 에이전트 9색의 조건(라이트·다크 대비 3:1, 모델 9색 모두와 ΔE ≥ 20, 서로 ΔE ≥ 10)을 지키는 9개가 설치된 Cloudscape 테마에 없다. 기능 설계 BR262.1은 "선택·순서 확정은 NFR 단계"이고 "세 조건을 지키는 9개가 없으면 NFR 단계가 멈추고 요청자에게 묻는다"고 정했는데, 이 단계는 토큰을 고르지도 않았고 "질문 없음"으로 넘어갔다. 기존 시험 도우미(`tests/u10-visual-kit/helpers/cloudscape-tokens.ts`의 `tokenValues`)로 21~24·26~50번을 직접 재 보니(sRGB→Lab D65, CIE76): 대비 3:1은 모두 통과하지만 모델 9색(7·8·9·10·16~20번)과 라이트·다크 둘 다 ΔE ≥ 20인 토큰은 21번 하나뿐이다(36번은 라이트 19.976으로 경계에서 탈락). 기준을 낮춰도 ΔE ≥ 15면 최대 2색(21·36), ≥ 12면 6색(21·26·30·34·36·38), ≥ 10이어도 서로 ΔE ≥ 10을 지키는 집합은 최대 8색(21·26·30·32·34·36·38·40)이다. NFR3.282를 그대로 두면 코드 생성의 색 목록 시험이 반드시 실패하고, 시험을 맞추려면 기준을 몰래 낮추게 된다(팀 규칙 위반) | 승인 전에 BR262.1의 멈춤 조건대로 요청자에게 묻는다. 위 실측을 근거로 선택지를 보인다 — 예: (a) 이름 붙은 에이전트 조각 수를 줄인다(ΔE ≥ 12면 6개, 나머지는 기타), (b) 모델 쪽과의 ΔE 기준을 실측 가능한 값으로 바꾼다(예: ≥ 10에서 8색 + 9위는 기타), (c) 범주 차트 토큰 밖의 테마 토큰까지 후보를 넓힌다. 고른 안으로 NFR3.282에 토큰 번호·순서·기준값을 확정해 적고, 질문 파일에 그 질문과 답을 남긴다 | New |
| R-02 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-requirements/security-requirements.md > NFR3.282 검증 열 | ΔE 계산 방법(색 공간 변환, 기준 백색 D65, CIE76 공식, 반올림 여부)이 적혀 있지 않다. 36번 토큰의 모델 색과의 라이트 최소 ΔE가 19.976이라, 반올림하거나 다른 변환식을 쓰면 통과·실패가 뒤집힌다 | 시험이 쓸 변환식과 비교 규칙(반올림 없이 원 값으로 ≥ 비교)을 요구에 고정한다 | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-requirements/security-requirements.md > NFR11.281 | 계약 C43의 가져오기 경로 규칙은 "U28도 이 규칙"이라며 index.ts가 값을 다시 내보내면 지연 묶음이 깨진다고 적었는데, 지금 `src/web/app-shell/visual/index.ts` 31번 줄은 `EmptyStateKit` 값을 내보낸다. 요구는 "지연 묶음 쪽 파일만 가져온다"고만 해서, index.ts의 값 내보내기를 없앨지(U25 칩 선례)와 `empty-states`를 check-bundle의 이름 붙은 묶음 목록(CHART_CHUNKS — 진입에서 정적으로 닿지 않음 검사)에 등재할지가 정해지지 않았다. 지금 index.ts로 이 부품을 가져오는 시험은 없다(`tests/u22-value-kit/web/EmptyStateKit.test.tsx`는 파일을 직접 가져옴)라 없애도 기존 시험 영향은 없다 | NFR11.281에 index.ts의 `EmptyStateKit` 값 내보내기 제거(타입만 남김)와 `empty-states`를 check-bundle 이름 붙은 묶음 목록에 넣어 정적 도달을 막는 시험을 요구로 적는다 | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-requirements/performance-requirements.md > NFR6.281 | "묶음 적재 실패 → 지금 문구 한 줄 그대로(재시도 없음)"라고 했지만, `React.lazy`가 실패하면 가장 가까운 오류 경계까지 던지므로 각 빈 상태 자리를 감싸는 오류 경계가 있어야 화면 전체가 안 깨진다. U24·U25는 이를 요구로 적었는데(오류 경계 + 대체), 여기서는 경계의 위치(자리마다 / 공용 하나)와 대체 문구에 남는 [필터 지우기] 행동이 경계 밖에서도 살아 있는지가 비어 있다 | 빈 상태 자리마다 오류 경계로 감싸 실패 시 기존 문구(와 기존 행동 버튼)만 남는다는 것을 요구로 적고, 실패 흉내 화면 시험이 그것을 확인하게 한다 | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability --stage nfr-requirements | PASS (gaps 0, orphans 0, invalid 0, findings 0) | NFR1~NFR11이 모두 이 단위의 요구 ID로 이어진다. 추적은 문제없다 |
| 에이전트 색 실측(node, 기존 `cloudscape-tokens.ts` 도우미로 21~24·26~50번 읽음) | 모델 색과 ΔE ≥ 20을 지키는 후보 1개(21번), 9색 집합 없음. ≥ 15: 최대 2색, ≥ 12: 6색, ≥ 10: 8색 | Critical 지적의 근거다. NFR3.282는 지금 테마로는 충족할 수 없다 |
| 묶음 산술 확인(NFR10.281) | 708,281 + 600 = 708,881B, + 369 = 709,250B ≤ 709,610B. U29 몫 200B를 남겨도 160B 여유 | 몫·여유 순서는 U24 NFR10.241·BR263.3과 맞다 |

### Summary

묶음 몫, 지연 묶음 `empty-states`, 시험 보존·커버리지 소유 규칙은 근거와 맞고 추적도 통과한다. 하지만 에이전트 전용 9색 조건(NFR3.282)은 설치된 Cloudscape 토큰으로 충족할 수 없다는 것이 실측으로 확인됐다. 기능 설계가 정한 대로 이 단계에서 멈추고 요청자에게 물어 색 수나 기준을 정해야 하므로, 승인 전에 이 부분을 확정해야 한다.

**Verdict:** NOT-READY
