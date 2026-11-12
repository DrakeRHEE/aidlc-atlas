## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-12T00:00:00Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Critical | construction/u37-style-foundation/functional-design/functional-spec.md > 1절 "이모지" 행, 5절 ⚠ 네 곳, rules.md > BR375.3 | 이모지 목록이 실제보다 적다. 명세는 ⚠ 넷과 ⚙ 하나만 센다. 그런데 BR375.3과 정적 시험(6절 4단계)은 `p{Extended_Pictographic}`을 쓰고, Node로 `src/web`과 `src/shared`를 훑으면 주석 밖에서 ▶(U+25B6)와 ⏸(U+23F8)도 걸린다. ▶는 `u7-demo/messages.ts` 8·11·67·69줄(`u7.top.start`, `u7.onboarding.start`의 ko·en 넷)에 있다. ⏸는 `colors.ts` 112·120줄(`trace.deferred`, `verdict.unverified` 글리프)에 있다. 명세는 "다른 상태의 기호(●◐○?ⓘ✓✕⬢⬡)는 그대로"라고만 하고 ▶·⏸를 말하지 않는다. 이대로 구현하면 정적 시험이 첫 실행에서 실패한다. ▶ 문구는 `tests/u7-demo`, `tests/u12-dashboard-hero`, `tests/u14-polish-fixes`, `tests/e2e/u7-demo`, `tests/e2e/u14-polish-fixes`의 약 10곳이 글자 그대로 단언한다(`'▶ 시연 시작'`, `'▶ Start walkthrough'`). 해결 방법은 둘이고 둘 다 결정이 필요하다. 하나는 ▶·⏸를 이모지 검사에서 빼는 것이다. 이는 허용 목록과 같은 효과라 요청자 승인이 필요하다(Q7 A). 다른 하나는 ▶·⏸를 Icon으로 바꾸는 것이다. 이는 버튼 문구가 바뀌는 동작 변경이고, 단언 수는 유지하되 기대값을 고쳐야 한다. | 이모지 전수 목록을 Node로 다시 뽑아 명세 1절·5절·BR375.3에 넣는다(▶ 네 곳, ⏸ 두 곳 포함). 그리고 ▶·⏸를 이모지로 보고 바꿀지(문구 변경, 시험 기대값 수정, 단언 수 유지), 기호로 보고 검사에서 뺄지(요청자 승인과 시험 머리 주석 기록) 정한다. 정하지 못하면 질문 파일에 Q5로 올려 요청자에게 묻는다. | New |
| R-02 | Major | functional-spec.md > 4절 색, 9절 진입 묶음; rules.md > BR374.1 | 새 색 변수를 전부 진입 CSS인 `semantic-colors.css`에 두기로 했는데 추정치가 없다. 변수는 대략 상단 표시줄 7, 툴팁 3×2, 그림 중립 5, 데이터 중립 2×2, 사람 레인 8×2(라이트·다크), 초점·강조 2~3이고, 여기에 `tokens.css`의 간격 7, 글자 8이 더해진다. CI 여유는 617B뿐이다(실행 43237732189). 줄어드는 것은 `@keyframes` 하나, 히어로 좁은 폭 규칙 하나, 한 모드 상단 표시줄 정의 정도다. 사람 레인·그림·데이터 중립·내보내기 색은 지연 청크(그래프, 보고, 비용)만 쓰는데도 진입으로 들어간다. 명세 9절은 "NFR이 실측으로 정한다"고만 한다. | 명세에 변수 개수와 대략의 gzip 증가량(Node 22 기준)을 적는다. 그림·데이터·내보내기 전용 변수는 지연 청크가 불러오는 CSS 쪽에 둘 수 있는지 FD에서 방향을 정한다. 단 `theme-values.ts`와 `semantic-colors.css`의 두 파일 규칙(BR374.1)과 부딪치지 않는 방법이어야 한다. 넘칠 때의 대응이 전달 계획 Q2 A(지연 분리)임을 명세에 다시 적는다. | New |
| R-03 | Minor | functional-spec.md > 6절 3단계; rules.md > BR376.1 | 정적 시험이 읽는 범위에 빈틈이 있다. 시험은 인라인 `style` 객체의 키만 읽는다. 그런데 `DecisionGraph.tsx` 504·522·528줄은 JSX 속성 `fontSize={10}`, `{12}`를 쓴다(점 안 글자 9·11·7은 U41 몫으로 명세가 밝혔다). 이 값들은 시험에 걸리지 않아 "10px을 small로 맞춘다"(3.3절)는 약속이 시험으로 강제되지 않는다. 또 3절의 값 옮기기 표는 인라인 `style`에 날 값이 있는 `TraceTree.tsx`(`margin: '8px 0 0'`, `padding: '2px 0'`), `TraceListPage.tsx`(`padding: '2px 4px'`), `ActivityHeatmap.tsx`(`fontSize: '12px'`)를 이름으로 올리지 않는다. 1절의 "인라인 style 10곳"과 실제 위치가 이어지지 않는다. 숫자 값 인라인(`gap: 8`)은 단위 없이 px로 읽히지만 시험이 어떻게 보는지 적혀 있지 않다. | 인라인 style 위치 전부를 파일·줄로 3절에 올린다. 시험이 JSX `fontSize` 속성과 숫자 값 인라인(`margin: 8`)을 보는지 명시한다. 보지 않는다면 그 경계(SVG 속성은 U41, 선택)를 6절에 한 줄로 쓴다. | New |
| R-04 | Minor | rules.md > BR372.1, BR376.2; functional-spec.md > 6절, 7절; tests/u28-visual-polish/server/meaning-colors.test.ts 130줄 | 세 가지가 불분명하다. (1) 배지·칩 "0 6px" 예외가 "visual-kit의 배지·칩 규칙에서만"인데 시험 흐름은 그 범위를 정하지 않았다. 값만 보면 어느 파일이든 통과하고(빈틈), 선택자로 묶으면 사실상 허용 목록 두 줄이다(`visual-kit.css` 9·57줄). (2) hex 검사의 자릿수가 적혀 있지 않다. 지금 U28 시험은 6자리만 본다(`hexesIn`). 새 시험은 3·4·6·8자리를 모두 봐야 하고, 문자열 안 `#`로 시작하는 일반 글자와 구분하는 규칙이 필요하다. (3) U28 시험의 `expect(ALLOWLIST).toHaveLength(2)`와 123~126줄 반복 단언은 목록을 지우면 의미가 바뀐다. 명세는 "다른 단언은 그대로"라고만 한다. | "0 6px" 예외를 파일과 선택자로 묶을지 값으로 풀지 정해 6절에 적는다. hex 자릿수와 문자열 경계 규칙을 적는다. U28 시험의 `toHaveLength(2)`는 `toHaveLength(0)`으로 바꾸고, 반복 단언은 빈 배열에서도 단언 수가 줄지 않게 대체 단언을 적는다. 이유는 코드 요약에 남긴다. | New |
| R-05 | Minor | construction/u37-style-foundation/functional-design/traceability.json > AC5.2.5, AC5.3.1; functional-spec.md > Assumptions & Open Questions 셋째 항목 | AC5.1.5는 Deferred로 올바르게 처리했다(캡처 표라서 Build and Test 몫이고 이 단위 몫은 BR373.3이다). 그런데 AC5.2.5와 AC5.3.1은 같은 캡처 표 기준인데 `OK`로 올렸고, 명세 Assumptions는 이 둘도 Build and Test가 확인한다고 적었다. 추적 표와 명세가 서로 다르다. | AC5.2.5·AC5.3.1을 AC5.1.5와 같은 Deferred(캡처 표, Build and Test)로 바꾸고 이 단위 몫 규칙(BR374.4, BR375.1)을 대상에 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `aidlc engine sensor-traceability --stage functional-design` | `{"pass":true,"gaps":[],"orphans":[],"missing_from_table":[],"missing_from_upstream_ids":[],"invalid_entries":[],"invalid_targets":[],"findings_count":0}` | 구조상 통과한다. 다만 R-05의 상태 불일치는 이 도구가 보지 않는다. |
| 색 값 위치 확인(`grep`) | 두 파일 밖 11개 파일: top-bar.css, visual-kit.css, u2.css, DecisionGraph.tsx, GraphParts.tsx, u4.css, u5 format.ts, u7 highlight.ts, u7.css, u8 render.ts, QualityTab.tsx | 명세의 "11개 파일, 60곳"과 파일 목록이 일치한다. 이름 있는 색(`white` 등)과 `rgb`는 이 파일들 밖에 없다. |
| 간격·글자 위치 확인(`grep`) | u4.css의 104px ×2, 56px, −5px, 1.25em과 font-size 11·13·0.6em·28·20·18px 위치가 일치한다 | 값 목록은 대체로 맞다. 인라인 style 위치는 R-03처럼 3절에 빠져 있다. |
| 이모지 훑기(`node`, `\p{Extended_Pictographic}`) | 주석 밖에서 ⚠ ×4, ⚙ ×1에 더해 ▶ ×4, ⏸ ×2 | R-01 근거. 명세의 이모지 수가 틀렸다. |
| 장식 움직임 확인(`grep`) | `visual-kit.css` animation·@keyframes·reduced-motion, `top-bar.css` transition, `u2.css` transition | 명세의 "깜빡임 하나, 전환 둘"과 일치한다. box-shadow·gradient는 없다. |

### Summary

색 값 11개 파일·60곳, 단계 밖 간격·글자 위치, 장식 움직임 셋은 실제 소스와 맞고, Q1~Q4 A와도 어긋나지 않는다. 글자 7단계를 변수 넷과 Cloudscape 머리 셋으로 읽는 것도 스타일 가이드 2.2 표에 그대로 나오므로 AC5.1.1에 맞다. 그러나 이모지 목록에서 ▶ 넷과 ⏸ 둘이 빠져 정적 시험이 처음부터 실패하고, 버튼 문구를 단언하는 시험 약 10곳과 얽혀 있으므로 구현 전에 요청자가 정해야 한다(R-01). 진입 묶음은 여유 617B에 비해 변수 증가 추정이 없어 R-02로 올렸다. 나머지는 시험 범위 명시와 추적 표 정리다.
