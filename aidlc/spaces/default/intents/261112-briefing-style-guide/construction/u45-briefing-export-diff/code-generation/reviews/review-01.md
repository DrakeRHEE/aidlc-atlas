## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-20
**Iteration:** 1

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | `src/web/u11-briefing/report/ReportBriefingSection.tsx` 폴링 effect (`apiGet(...).then(set, () => undefined)`) | 폴링 한 번이 실패하면 아무 상태도 바뀌지 않아 effect 의존(`generating, answer, path, base`)이 그대로이고 새 타이머가 걸리지 않는다. performance-design.md PD-2 "실패한 폴링 답은 버린다(…다음 1초에 다시)"와 reliability-design.md 폴링 실패 행("직전 값 그대로(generating 줄)")과 다르게, 실패 뒤에는 폴링이 멈추고 5분 다시 읽기(`dataVersion` 변화)까지 'generating' 줄이 남는다. 그 사이에 PDF·PNG·Markdown을 내보내면 '만드는 중' 줄이 찍힌다. 이 실패 경로를 확인하는 시험도 없다(`report-place.test.tsx`의 실패 시험은 첫 조회 실패 두 곳뿐). | 실패 때 다음 1초 재시도가 걸리도록 한다(예: 실패 횟수나 시도 번호를 state로 두고 effect 의존에 넣는다). 폴링 한 번 실패 → 다음 1초 재조회 → 성공 시 shown으로 가는 시험을 더한다. | New |
| R-02 | Minor | `aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u45-briefing-export-diff/code-generation/code-summary.md` 3절·10절 | 진입 여유가 판정선 대비 89B뿐이라 다음 단위가 한 줄만 더해도 넘친다. 또 `npm run verify`가 한 번의 실행에서 끝까지 녹색이었던 적이 없다(U42 settings 너비 2개 흔들림, U41 `report-numbers.test.tsx`는 지연 청크가 하나 늘어서 생긴 새 경합일 수 있음). U41 시험이 'delta-chip 청크가 이미 왔다'를 가정한다는 설명은 설득력이 있다. | U41 `report-numbers.test.tsx`는 단언 수를 그대로 두고 칩이 뜰 때까지 기다리게 고치는 일을 deferred-backlog에 올린다(요약의 제안대로). U42 너비 흔들림도 같은 표에 올린다. 진입 여유 89B는 다음 단위 NFR의 출발 숫자로 적는다. | New |
| R-03 | Minor | `src/web/u11-briefing/report/report-section.ts` `sectionOf`와 편차 1 | 구조가 없을 때 Markdown은 `## 조직 브리핑을 불러오지 못했습니다` 제목 한 줄이다. functional-spec 4.3과 BR452.1이 '구조 없음 → web-u8 문구 한 쌍'이라고 한 것과 뜻은 맞고(진입 문구 한 쌍 제약도 지킴), 다만 이유 줄이 '## 조직 브리핑' 아래 본문이 아니라 제목 자리에 오고 같은 상태의 화면은 LazyPlace의 줄이라 화면과 Markdown의 글자는 일치하지 않는다. 이는 설계가 이미 허용한 불일치다. | 조치 없음. 설계 문서 4.3절 표에 '제목 한 줄'이라고 한 줄 고쳐 적는 정도면 된다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 빌드·전체 시험·e2e | 실행하지 않음(요청에 따라) | 코드 요약의 숫자(3,692개 통과, 줄 97.41%, e2e 264개, 진입 705,384B)는 검토자가 다시 재지 못했다. 코드 요약 10절이 verify가 한 번에 녹색이었던 적이 없다고 스스로 적었다(R-02). |
| 소스 읽기(`diff.ts`, `service.ts` diff, `report-section.ts`, `ReportBriefingSection.tsx`, `markdown.ts`, `SummaryTab.tsx`, `slots.tsx`, `boundary.tsx`, `check-bundle.mjs`, `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`) | 설계와 대조해 이상 3건(모두 Minor) | R-01은 설계 PD-2와 어긋난 구현, R-02·R-03은 기록·후속 사항 |

### Summary

Major 0, Minor 3. 차이 계산, 보고 절 수명, Markdown 이스케이프와 번들 설정은 설계와 맞고 시험도 단언이 줄지 않았다. 가장 눈에 띄는 것은 폴링 한 번이 실패하면 폴링이 멈추는 점(R-01)이고, 흔들리는 시험과 89B 진입 여유(R-02)는 후속 목록에 남기면 된다.
