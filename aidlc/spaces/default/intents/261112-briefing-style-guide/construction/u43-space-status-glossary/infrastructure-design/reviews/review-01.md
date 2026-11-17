## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-17
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/infrastructure-design/cicd-pipeline.md > 1절 3단계 "커밋 전 CI 확인" | 이 단계에는 판정 기준이 없다. (1) "시작하지 못함"을 가리는 기준이 없다. `gh run list`의 어떤 상태(`startup_failure`, 큐에 N분 넘게 머묾 등)를 시작 못 한 것으로 보는지 적혀 있지 않다. (2) `gh run watch`에 기다리는 한도가 없다. (3) 보는 대상이 "최신 `main`의 실행"뿐이다. U34·U35는 CI가 한 번도 돌지 않았고 U35는 CI 없이 푸시했다. 그래서 U43 푸시가 Node 22·24 CI에서 처음 도는 실행이 되고, 세 단위 분량의 실패가 한꺼번에 나올 수 있다. 이 위험이 적혀 있지 않다. (4) 푸시(4단계) 뒤에 U43 커밋의 CI 결과를 확인하는 단계가 없다. 팀 관행(푸시 뒤 CI → 실패하면 `CI fixes:` 수정 → 통과한 커밋에만 태그)이 이 문서에서는 비어 있다. 요청자에게 다시 묻는 길(커밋·푸시 / 커밋만 / 기다림)도 어떤 결과를 기록하는지 정해져 있지 않다. | 3단계에 판정을 적는다. 시작 못 함의 기준은 실행 상태 값과 대기 시간으로 정한다. `gh run watch`에는 한도를 둔다(CI 시간 어림에서 나온 값). 이전 두 단위가 CI 없이 나갔다는 점과, 첫 실행이 녹색이 아닐 수 있다는 점을 쓴다. 4단계 뒤에 "푸시한 커밋의 CI 결과 확인, 실패하면 `CI fixes:`, 통과 전에는 태그를 붙이지 않음"을 더한다. 요청자의 선택은 코드 요약에 남기게 한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/infrastructure-design/cicd-pipeline.md > 2절 "린트" 행과 "시험+커버리지" 행 | 린트 단계의 기준은 "메시지 수(54 → 56 어림, 바뀌면 이유)"다. 통과 조건이 아니라 어림이다. 그런데 `tests/u32-anomalies/server/lint-boundaries.test.ts:126`이 `config.match(/message:/g)`가 정확히 54개인지 단언한다. 경계 블록을 둘 더하면 이 시험이 실패한다. 시험 단계에는 "U32·U33·U34 시험 녹색(판 3 기대값만 이동)"이라고만 있어서, 이 시험이 기대값 이동 대상인 것이 보이지 않는다. 현재 `eslint.config.js`의 `message:` 수는 54로 맞다. 단계를 그대로 따르면 첫 `npm test`에서 원인을 모르는 실패가 난다. | 린트 단계를 "메시지 정확히 56, U32 `lint-boundaries.test.ts`의 54를 56으로 옮기고 코드 요약에 이유를 적는다"로 바꾼다. 같은 식으로 개수를 박아 둔 시험(U33·U34·U35 쪽)이 더 있는지 코드 생성 첫 단계에서 찾게 한다. 단언 수는 줄이지 않는다는 문장도 함께 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/infrastructure-design/cicd-pipeline.md > 2절 "기준선"·"묶음" 행 | 판정선 705,419B(= 705,019 + 400)의 숫자가 표에 없고 "기준 + 400B"로만 적혀 있다. `scripts/check-bundle.mjs`의 `ENTRY_GZIP_LIMIT`은 709,610B(`678_890 + 30_720`)라서, `check:bundle`이 통과해도 +400B 판정선은 확인되지 않는다. 사람이 출력의 어느 줄을 읽어 비교하는지 정해져 있지 않다. 또 기준선 행은 시험 수·커버리지 기준값(U35: 3,313개, 97.27%, e2e 232개)을 적지 않는다. 같은 행에 "녹색이 아니면 손대지 않는다"가 있어 비교할 값이 있어야 한다. 묶음 행은 실패 시 대응이 하나("몫을 넘으면 먼저 묻는다")인데, `briefing` 경로 여유 부족은 `team-status` 청크로 떼는 일이라 대응이 다르다. | 판정선 705,419B와 비교할 줄(`entry load ... bytes gzip`)을 적고, 기준선 행에 시험 수·커버리지 기준값을 쓴다. 묶음 행의 실패 대응을 "진입 초과는 요청자에게 묻기, 경로 여유 부족은 `team-status` 분리"로 나눈다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/infrastructure-design/cicd-pipeline.md > 2절 "perf" 행 | perf 단계에 한도 숫자가 없다. NFR1.431의 cold 1,000ms·warm 300ms(CI ×2)와 응답 200KB를 이 행에서는 알 수 없고, perf 프로젝트만 돌리는 명령도 없다. | NFR1.431 한도(cold 1,000ms, warm 300ms, 200KB)를 행에 옮기고, perf 프로젝트를 실행하는 명령 또는 `npm test` 안에서 도는 시험 이름을 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/infrastructure-design/traceability.json > upstream_ids | 이 단위 NFR 요구에는 NFR7.431(새 의존 없음)과 NFR9.431(새 순수 파일 셋, PATH_TARGETS 84, perf 10파일)이 있는데 목록에 없다(NFR 설계의 추적 파일에도 없다). NFR9.431의 내용은 파이프라인에 실제로 들어 있고, NFR7.431은 확인하는 단계가 없다. NFR1.321·1.323은 N/A 참조라 빠져도 된다. NFR1.435(카드 200장 그리기)도 명세에 서술만 있고 확인 단계가 없다. | NFR7.431·NFR9.431을 추적 목록에 더한다. 파이프라인에 "`package.json`과 `package-lock.json`이 바뀌지 않음, `npm audit` high 0건" 확인을 한 줄 더한다. NFR1.435는 200장 그리기 화면 시험을 어디에 두는지 적거나 확인 방법이 없음을 기록한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/infrastructure-design/infrastructure-specification.md > 2절 비용·3절 되돌리기 | 비용 절은 판 3으로 브리핑을 다시 만들 때 비용만 말한다. PD-5가 `termId`로 입력 토큰이 최악 약 +1,100 늘고, 40,000 상한 시험이 있다고 한 것은 빠졌다. 되돌리기는 "직전 태그나 직전 `main`"이라고만 하는데, 직전 태그 `v0.4.0`은 여러 단위 앞이다. 되돌리기 뒤 옛 앱이 새 앱의 판 3 캐시 항목을 지우지 않고 그대로 두는지도 적혀 있지 않다. 코덱 판 2 유지와 판 3 열쇠 변경은 RD-4와 맞는다. | 비용 절에 토큰 증가분과 U35 단가 기준의 영향을 한 줄 더한다. 되돌리기는 "직전 U43 이전 `main` 커밋"을 기본으로 쓰고, 판 3 항목이 남아도 읽는 데 문제가 없다는 점을 적는다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/infrastructure-design/monitoring-design.md > 표 "캡처 점검" | OD-1·PD-1이 요구하는 "계산 한 번, 새 로그 줄 없음"과는 맞는다. 다만 캡처를 어디에 두는지(git이 무시하는 폴더, 샘플 모드만)와, 두 경로 동시 호출 시험이 `builds` 1회와 로그 줄 1줄을 모두 단언하는지가 적혀 있지 않다. 팀 관행(캡처는 샘플 모드·무시 폴더·표만 기록)과 PD-1의 `builds` 규칙에 기대는 서술이다. | 캡처 위치를 한 줄로 적고, 판정 시험에 `builds` 1회와 로그 줄 1줄 단언이 둘 다 있다고 쓴다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `eslint.config.js`의 `message:` 수 | 54 | 설계의 출발값과 맞다. 다만 `tests/u32-anomalies/server/lint-boundaries.test.ts:126`이 54를 박아 두었다. Major 2 참조 |
| `tests/u10-visual-kit/server/vitest-config.test.ts` 개수 시험 | `toHaveLength(81)` | 설계의 81 → 84와 맞고, 이동할 시험으로 이미 적혀 있다 |
| `scripts/check-bundle.mjs` `ENTRY_GZIP_LIMIT` | 709,610B | 판정선 705,419B와 따로다. 도구가 +400B를 판정하지 않는다. Minor 1 참조 |
| `.github/workflows/ci.yml` | 설정 변경 없음, 작업 셋(verify·e2e·dependencies), AWS 자격 증명 없음 | 파이프라인 모양 서술과 맞다. 바깥 호출·비밀·계정 번호가 새는 곳은 찾지 못했다 |
| 시험 실행 | 실행하지 않음. 설계 단계 문서 검토이고 요청도 바깥 호출 없이 읽기만이었다 | 수치는 설정 파일과 문서 대조로만 확인했다 |

### Summary

NFR 설계(PD-1~PD-6, RD-4, OD-1)와의 어긋남은 크지 않고, 바깥 호출·비밀·계정 번호가 새는 곳도 없다. 판정 기준이 빈 곳이 둘이다. 3단계의 CI 확인에는 시작 못 함의 기준과 푸시 뒤 확인이 없고, 린트 단계의 메시지 수에는 U32 시험이 박아 둔 54가 반영돼 있지 않다. 이 둘을 고치면 개발자가 질문 없이 실행할 수 있다. Major 2건, Minor 5건으로 READY이며, 이 검토는 자문이라 결과는 요청자가 승인 게이트에서 판단한다.
