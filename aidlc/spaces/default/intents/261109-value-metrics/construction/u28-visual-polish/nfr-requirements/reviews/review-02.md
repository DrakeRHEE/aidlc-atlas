## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-11
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Critical | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-requirements/security-requirements.md > NFR3.282 (그리고 nfr-requirements-questions.md > Questions "없음") | 에이전트 9색의 조건(라이트·다크 대비 3:1, 모델 9색 모두와 ΔE ≥ 20, 서로 ΔE ≥ 10)을 지키는 9개가 설치된 Cloudscape 테마에 없다. 기능 설계 BR262.1은 "선택·순서 확정은 NFR 단계"이고 "세 조건을 지키는 9개가 없으면 NFR 단계가 멈추고 요청자에게 묻는다"고 정했는데, 이 단계는 토큰을 고르지도 않았고 "질문 없음"으로 넘어갔다. 기존 시험 도우미(`tests/u10-visual-kit/helpers/cloudscape-tokens.ts`의 `tokenValues`)로 21~24·26~50번을 직접 재 보니(sRGB→Lab D65, CIE76): 대비 3:1은 모두 통과하지만 모델 9색(7·8·9·10·16~20번)과 라이트·다크 둘 다 ΔE ≥ 20인 토큰은 21번 하나뿐이다(36번은 라이트 19.976으로 경계에서 탈락). 기준을 낮춰도 ΔE ≥ 15면 최대 2색(21·36), ≥ 12면 6색(21·26·30·34·36·38), ≥ 10이어도 서로 ΔE ≥ 10을 지키는 집합은 최대 8색(21·26·30·32·34·36·38·40)이다. NFR3.282를 그대로 두면 코드 생성의 색 목록 시험이 반드시 실패하고, 시험을 맞추려면 기준을 몰래 낮추게 된다(팀 규칙 위반) | 승인 전에 BR262.1의 멈춤 조건대로 요청자에게 묻는다. 위 실측을 근거로 선택지를 보인다 — 예: (a) 이름 붙은 에이전트 조각 수를 줄인다(ΔE ≥ 12면 6개, 나머지는 기타), (b) 모델 쪽과의 ΔE 기준을 실측 가능한 값으로 바꾼다(예: ≥ 10에서 8색 + 9위는 기타), (c) 범주 차트 토큰 밖의 테마 토큰까지 후보를 넓힌다. 고른 안으로 NFR3.282에 토큰 번호·순서·기준값을 확정해 적고, 질문 파일에 그 질문과 답을 남긴다 | New |
| R-02 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-requirements/security-requirements.md > NFR3.282 검증 열 | ΔE 계산 방법(색 공간 변환, 기준 백색 D65, CIE76 공식, 반올림 여부)이 적혀 있지 않다. 36번 토큰의 모델 색과의 라이트 최소 ΔE가 19.976이라, 반올림하거나 다른 변환식을 쓰면 통과·실패가 뒤집힌다 | 시험이 쓸 변환식과 비교 규칙(반올림 없이 원 값으로 ≥ 비교)을 요구에 고정한다 | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-requirements/security-requirements.md > NFR11.281 | 계약 C43의 가져오기 경로 규칙은 "U28도 이 규칙"이라며 index.ts가 값을 다시 내보내면 지연 묶음이 깨진다고 적었는데, 지금 `src/web/app-shell/visual/index.ts` 31번 줄은 `EmptyStateKit` 값을 내보낸다. 요구는 "지연 묶음 쪽 파일만 가져온다"고만 해서, index.ts의 값 내보내기를 없앨지(U25 칩 선례)와 `empty-states`를 check-bundle의 이름 붙은 묶음 목록(CHART_CHUNKS — 진입에서 정적으로 닿지 않음 검사)에 등재할지가 정해지지 않았다. 지금 index.ts로 이 부품을 가져오는 시험은 없다(`tests/u22-value-kit/web/EmptyStateKit.test.tsx`는 파일을 직접 가져옴)라 없애도 기존 시험 영향은 없다 | NFR11.281에 index.ts의 `EmptyStateKit` 값 내보내기 제거(타입만 남김)와 `empty-states`를 check-bundle 이름 붙은 묶음 목록에 넣어 정적 도달을 막는 시험을 요구로 적는다 | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-requirements/performance-requirements.md > NFR6.281 | "묶음 적재 실패 → 지금 문구 한 줄 그대로(재시도 없음)"라고 했지만, `React.lazy`가 실패하면 가장 가까운 오류 경계까지 던지므로 각 빈 상태 자리를 감싸는 오류 경계가 있어야 화면 전체가 안 깨진다. U24·U25는 이를 요구로 적었는데(오류 경계 + 대체), 여기서는 경계의 위치(자리마다 / 공용 하나)와 대체 문구에 남는 [필터 지우기] 행동이 경계 밖에서도 살아 있는지가 비어 있다 | 빈 상태 자리마다 오류 경계로 감싸 실패 시 기존 문구(와 기존 행동 버튼)만 남는다는 것을 요구로 적고, 실패 흉내 화면 시험이 그것을 확인하게 한다 | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/functional-design/rules.md > BR262.1 logic 첫 문단(50~56줄) | BR262.1의 본문 첫 부분이 아직 처음 설계 그대로다 — "agent의 9색 — 아직 어느 범위도 쓰지 않는 Cloudscape 범주 차트 토큰(21~24·26~50번) 가운데 아래 세 조건을 모두 지키는 9개", (b) "모델 9색 모두와 ΔE ≥ 20", (c) "에이전트 9색끼리". 그 뒤에 결과(Q1 A·Q2 A)가 덧붙어 있어 읽는 사람은 "범주 21~50번 안에서만 고른다"는 규칙과 이름 붙은 팔레트 토큰 5개(`colorChartsYellow900`·`colorChartsGreen1200`·`colorChartsYellow500`·`colorChartsGreen700`·`colorChartsRed800`)를 쓴 확정 조합이 서로 어긋난다고 읽을 수 있다. 시험을 쓰는 사람이 이 문단을 기준으로 삼으면 "범주 토큰만" 단언을 넣을 위험이 있다 | 첫 문단을 지금 규칙으로 고친다(후보 = Cloudscape 차트 토큰 중 상태·문턱 토큰을 뺀 것, 8색, 조건 (a)~(e)는 NFR3.282). 처음 조건(9색·범주 21~50번·ΔE ≥ 20)은 "처음 설계(대체됨)"라고 표시해 이력으로만 남긴다 | New |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-requirements/security-requirements.md > NFR3.282 조건 (d) | (d)의 비교 대상을 두 문서가 다르게 적었다. Q2 본문은 "모든 고정 의미 색(결정 종류·페이즈·상태·값 계열·플러그인·**중립**)"인데, NFR3.282는 "중립 범위 행을 뺀 전부 … kind.autonomous 포함"이다. 실제로 비교되는 값은 같다. `colorChartsStatusNeutral`(#8c8c94) 값이 status 행(trace.not-applicable·delta.neutral 등)과 kind.autonomous를 통해 어차피 들어오기 때문이다. 그래도 "중립 행을 뺀다"는 표현은 오해를 부른다. 도넛의 "기타" 조각이 바로 중립색이라 중립과의 거리가 가장 중요한데, 빠진 것처럼 읽힌다. 재측정한 중립과의 최소 ΔE는 라이트 41.75·다크 37.51로 문제는 없다 | (d)를 "`SEMANTIC_COLORS`의 모든 행(중립 포함)의 그래픽 값"으로 단순하게 고치거나, Q2 본문과 표현을 맞춘다. 시험이 `range !== 'neutral'` 필터를 쓸지 정해 한 줄로 적는다 | New |
| R-07 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-requirements/security-requirements.md > NFR3.282 조건 (e) | (e) "앱이 정의한 어떤 변수(`ALL_THEME_VALUES`의 그래픽·글자 값)와도 값이 같지 않음"은 두 가지가 정해지지 않았다. (1) 같은 모드끼리만 비교하는지, 모드를 가로질러서도 비교하는지. 기존 U17 겹침 시험(`semantic-colors.test.ts` 70~80줄)은 같은 모드의 그래픽 값만 본다. (2) frontend-components.md대로 AGENT_COLORS가 `ALL_THEME_VALUES`에 들어가면 agent 행이 자기 자신과 같아지므로 비교에서 빼야 한다. 기존 시험 모양을 그대로 넓히면 글자 값이 빠지고, 문서를 그대로 구현하면 자기 자신과 겹쳐 실패한다 | (e)를 "라이트·다크 각각, agent 행을 뺀 `ALL_THEME_VALUES`의 그래픽·글자 값 모두와 다름"으로 한 줄 고친다(필요하면 "모드를 가로질러서도"를 더한다 — 재측정 결과 모드를 가로질러도 겹침 0이다) | New |
| R-08 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-requirements/security-requirements.md > NFR3.282 조건 (a)·실측 | 라이트 대비 최솟값이 `colorChartsPaletteCategorical34` 3.00995로 기준 3:1과 0.01 차이다. 지금은 통과하지만, Cloudscape를 올려 값이 조금만 어두워지거나 밝아져도 실패한다. BR80.3 시험이 설치된 테마를 다시 읽으므로 조용히 깨지지는 않는다. 다만 그때 무엇을 할지(멈추고 요청자에게 묻기 / 조합 다시 고르기)가 적혀 있지 않다 | 실측 줄 옆에 "여유 0.01 — Cloudscape 갱신으로 실패하면 기준을 낮추지 않고 조합을 다시 고르거나 요청자에게 묻는다"는 한 줄을 더한다 | New |

> R-01 Not re-checked this round

> R-02 Not re-checked this round

> R-03 Not re-checked this round

> R-04 Not re-checked this round

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 기존 도우미 `installedTables`·`variableOf`·`tokenValues`로 8개 토큰 읽기(프로젝트 안 임시 스크립트, 실행 뒤 삭제) | PASS — 8개 모두 변수가 정확히 하나: `--color-charts-palette-categorical-36-du1qgm` #5978e3/#6384f5, `--color-charts-yellow-900-wytl1w` #5d4503/#f1cf65, `--color-charts-palette-categorical-32-x8feer` #da7596/#c64a70, `--color-charts-green-1200-5khqha` #0d4000/#e4f7d5, `--color-charts-palette-categorical-34-gntua7` #a783e1/#8d59de, `--color-charts-yellow-500-zfdiku` #8a6b05/#c59600, `--color-charts-green-700-1oiq14` #176702/#8fca61, `--color-charts-red-800-t6l8rp` #972709/#ffb3b0 | Q2 A에 적힌 hex와 모두 같다. 이름 붙은 팔레트 토큰도 `kebabOf` 규칙으로 읽힌다 |
| `tokens.js` 내보내기 확인 | PASS — `colorChartsGreen1200`·`Green700`·`Red800`·`Yellow500`·`Yellow900` 각각 1번씩 나온다 | Cloudscape가 내보내는 테마 토큰이다. FR9.3의 "Cloudscape 디자인 토큰 안에서"를 지킨다 |
| (a) 대비(앱 `contrastRatio`와 같은 식, #ffffff / #161d26) | PASS — 라이트 최소 3.009947(34번), 다크 최소 3.727948(32번) | 문서 값 3.0099·3.7279와 같다. 라이트 여유가 얇다(Minor) |
| (b) 모델 9색과 ΔE(CIE76, sRGB→XYZ D65→Lab D65, 원 값) | PASS — 라이트 최소 11.9087, 다크 최소 10.760939(32번 ↔ 17번) | 문서 값 ≥ 10.7609(32번)와 같다 |
| (c) 에이전트끼리 ΔE | PASS — 라이트 최소 20.708377(36 ↔ 34), 다크 최소 24.3154(Yellow900 ↔ Yellow500) | 문서 값 ≥ 20.7084와 같다 |
| (d) 고정 의미 색(그래픽, range ≠ neutral)과 ΔE | PASS — 라이트 최소 10.881080(36번 ↔ phase.ideation), 다크 최소 11.3780 | 문서 값 ≥ 10.8811(36번)과 같다. 중립(기타)과는 41.75/37.51. 참고로 글자 값과는 라이트 최소 10.12(Yellow500 ↔ trace.deferred 글자색)로 조건 밖이지만 역시 10을 넘는다 |
| (e) `ALL_THEME_VALUES`(그래픽·글자, 라이트·다크 값 전부)와 같은 값 | PASS — 0건(모드를 가로질러도 0건) | 문서의 "값 겹침 0"과 같다. 첫 조합 40번 `#cc5f21` = `colorChartsStatusMedium` 라이트도 재현했다 |
| 도넛 이웃 조각·같은 순위 모델 색 ΔE | PASS — 이웃 최소 46.88(라이트)/50.60(다크), 같은 순위 최소 40.34/55.02 | Q2 A의 46.88·40.34와 같다. FR9.2 합격 기준(첫 세 조각 순서가 다름)도 만족한다 |
| 문서 사이 일관성(FD rules·functional-spec·frontend-components, NFR 4개 파일, traceability.json) | 대체로 PASS — 토큰 목록·순서·조건 (a)~(e)·`--atlas-g-agent-1..8`이 서로 맞는다. 21·26·30·38·40을 말하는 곳은 이력 문장뿐이다. BR262.1 첫 문단만 낡았다(Minor) | 승인 이력이 정직하다: Q1 A(개수 8·ΔE ≥ 10)는 그대로 두고, Q2 A(조합)가 왜 되돌아왔는지(40번 값 겹침, Q1 실측이 상태 색 겹침을 보지 않음)를 적었다 |

### Summary

새 8색 조합은 독립 재측정에서 조건 (a)~(e)를 라이트·다크 모두 지키고, 문서의 최솟값과도 소수 넷째 자리까지 같으며, 기존 도우미로 그대로 읽힌다. 남은 것은 문서 표현 네 가지다: BR262.1 첫 문단이 낡았고, (d)·(e)의 비교 대상이 모호하며, 라이트 대비 여유가 얇다. 다음 단계(NFR 설계·코드 계획)에서 시험을 쓰기 전에 한 줄씩 고치면 된다.
