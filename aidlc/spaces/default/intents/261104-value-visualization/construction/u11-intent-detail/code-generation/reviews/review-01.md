## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-06
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/code-generation/code-summary.md > 진입 묶음 | U11 몫 안내값 8KB에 11,761B(약 11.5KB)가 나왔고 원인("Cloudscape Tabs 등")은 측정하지 않은 짐작이다. 한도 709,610 안이고 남은 여유 17,294B가 U12(6KB)·U9(8KB) 합 14KB를 겨우 덮는다. 여유가 3KB 남짓이라 다음 단위가 몫을 넘기면 한도에 걸린다. | 증가 원인을 한 번 측정해(번들 분석) 기록하거나, 후속 단위 계획에 남은 여유 17,294B를 명시한다. | New |
| R-02 | Minor | src/web/app-shell/router.ts > navigate | `navigate`가 이제 앱 경로가 아닌 값을 조용히 무시한다. 모든 기존 호출부의 동작이 바뀌는 변경인데 code-summary의 변경 목록에는 `replaceLocation` 추가만 눈에 띄게 적혀 있다. 시험(router-guard.test.tsx)은 이를 확인한다. | code-summary에 "navigate도 같은 출처 앱 경로만 받음" 한 줄을 더한다. | New |
| R-03 | Minor | tests/u11-intent-detail/server/graph-perf.test.ts, tests/e2e/u11-intent-detail/graph-zoom.spec.ts > LIMIT_MS | CI 판별이 서로 다르다(vitest는 `process.env.CI` 참/거짓, 끝-끝은 `=== 'true'`). 값이 `'false'`면 vitest 쪽만 CI 한도(60ms)를 쓴다. | 두 곳의 CI 판별 식을 하나로 맞춘다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/code-generation/code-summary.md > 작업 중 규칙 어긋남 | 개발 담당이 `sed -i`와 프로젝트 안 `verify.log`를 썼다고 스스로 적었다. 남은 파일은 없다(작업 트리에서 확인). | 조치 불필요. 기록으로만 남긴다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run tests/u11-intent-detail` | PASS: 17 파일, 99개 | 작업자 보고와 일치 |
| `npm test`(전체, 커버리지) | PASS: 줄 95.96%, 경로 기준 위반 없음 | 전체 80%와 경로 기준(95% 다섯 곳 + U11 세 곳) 통과 |
| `npm run lint` | PASS(eslint + prettier) | `src/web/u4-decisions-time/**` 블록이 웹 규칙을 모두 반복하고 U5·U6·U9 화면 import를 막는다. 마크다운 블록이 뒤에서 덮어쓰는 것은 의도대로 |
| `npm run typecheck` | PASS | |
| 보안 점검(grep) | `innerHTML`·`dangerouslySetInnerHTML`·`eval`·인라인 `style=`·`window.open`·`location.href` 없음 | CSP 영향 없음, 서버 API·바인딩 무변경 |

확인한 설계 일치 항목:
- 같은 출처 이동: `isAppPath`가 `/` 시작, 둘째 글자 `/`·`\` 거부, `new URL` 출처 비교를 한다. `navigate`와 `replaceLocation` 모두 적용하고 던지지 않는다(시험 있음).
- 주소 허용 목록: `parseDetailQuery`는 탭 다섯 값과 `focus=first-A`만 받고 나머지는 요약 탭으로 돌린다. `trace`는 슬롯이 있을 때만 허용한다. 값은 상태로만 쓴다.
- BR86.1 0단계(짝 D 떼기): rules.md와 `cluster.ts` 머리 설명·상수가 일치하고, 이웃 표시 간격 계산에서 붙은 D를 뺀다. 한 레인 표시 수 상한 32는 유지된다.
- 기존 시험 기대값 변경: layout(3→3), graph(AC2.12.2 3, AC2.13.4·13.5 2), outputs, detail, e2e를 diff로 확인했다. 값·주소·선택자만 바뀌었고 단언을 지우거나 약한 것으로 바꾼 곳은 없다. 오히려 decisions.spec은 9→12, vitest-config 시험은 11→16으로 늘었다. 각 변경 이유가 code-summary에 적혀 있다.
- 성능 시험: 2,000점·8레인·15단계 고정 시드 입력, 준비는 시간 재기에서 제외, 워밍업 뒤 중앙값, 결과 크기(표시 수 ≤ 레인당 상한, 점 수)도 단언해 의미 있다. 끝-끝은 페이지 안에서 클릭부터 범위 글자 변경까지를 잰다. 실측(8.4ms·0.39ms·1.72ms)은 한도에 여유가 크다.
- 끝-끝 정리: `graph-zoom.spec.ts` afterAll이 try/finally로 사람 매핑 복원, 데모 모드 복귀, 소스 삭제, 임시 폴더 삭제를 한다. 앱 데이터 폴더는 playwright가 쓰는 임시 `E2E_DATA_DIR`이고, 소스 전체 삭제는 기존 U2·U4 spec의 정리 방식과 같다. `detail-tabs.spec.ts`도 같은 방식이다.
- 경로 기준·커버리지 설정: `vitest.config.ts`가 cluster.ts·viewport.ts·gantt-rows.ts를 소유자 `[u11-intent-detail]`로 등록하고 u11 include를 server·web 프로젝트에 더했다. 소유자가 NFR9.11 문장의 [u4, u11]과 다른 점은 code-summary에 이유와 함께 기록되어 있어 수용 가능하다.

### Summary

설계(BR84~BR87, C26·C27)와 코드가 일치하고, 보안(같은 출처 이동, 주소 허용 목록, innerHTML 없음, CSP 무영향)과 시험 기대값 변경(단언 유지·증가), 성능 시험, 끝-끝 정리, 경로 기준이 모두 확인되어 Critical·Major 지적이 없다. 진입 묶음 11.5KB가 안내값 8KB를 넘은 것은 한도 안이며 Minor로 기록한다.
