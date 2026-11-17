## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-17
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/web/u11-briefing/briefing/BriefingSentence.tsx:60-65 (`e.termId as TermId`); src/shared/contracts/briefings.ts:96,147 (`termId?: string`) | 서버가 준 `termId`를 런타임 확인 없이 `TermId`로 단언한다. 용어집에 없는 id가 오면(옛 서버, 표 어긋남) 단추는 그려지지만 `glossaryLine`이 `''`를 돌려줘 빈 풀이 팝오버가 열린다. 서버는 `termOf`로 걸러 BR438.2를 지키지만, 웹 쪽 방어는 단언 한 줄뿐이다. | 계약의 `termId`를 `TermId`(타입 가져오기만, 린트가 허용)로 좁히거나, `GlossaryText`가 빈 줄일 때 단추 내용 대신 알려진 문구를 보이게 한다. 빈 풀이에 대한 웹 시험 하나를 더한다. | New |
| R-02 | Minor | eslint.config.js `glossaryWebStatic` (약 495-501행); scripts/check-bundle.mjs `ENTRY_FORBIDDEN_TEXTS` 새 항목 | SD-4가 말하는 "glossary-text.tsx를 정적으로 가져오는 곳이 없음"은 린트로 막히지 않는다. 린트는 `shared/glossary` 표 가져오기만 막는다. `visual/index.ts`에 재수출을 더하거나 `anomalies`/`briefing` 청크가 정적으로 가져오면, 진입에 닿을 때만 표지 검사가 잡고, 그 두 경로에 닿으면 16,384B 한도 안에서는 조용히 통과한다. 직접 확인한 것은 `glossary`가 아닌 웹 파일의 표 가져오기가 린트에서 실패하는 것까지다(`npx eslint --stdin`으로 u11 briefing·anomalies·settings, visual, u8, u10, u3 경로 확인, glossary-text.tsx만 통과). | `**/visual/glossary-text*` 정적 가져오기를 `GlossaryPopover.tsx` 밖에서 막는 패턴을 더하거나(동적 `import()`는 이 규칙이 보지 않으니 시험으로 확인), 검사하는 `check-bundle` 시험에 "anomalies·briefing 경로에 glossary 청크가 없음"을 더한다. 메시지 수 56 시험도 함께 맞춘다. | New |
| R-03 | Minor | src/web/u11-briefing/anomalies/TeamStatus.tsx:62-70 (`Card` 머리 링크, `{status.label}`); 코드 요약 2절 12번 | 카드 링크 글자가 스페이스 이름(`label`)뿐이라, 데모에서 `default`가 다섯 장이다(코드 요약 5절 표). 스크린 리더로 링크 목록을 보면 같은 이름의 링크 다섯 개가 구분되지 않는다. axe는 이를 잡지 않아 e2e가 통과한다. 설계(BR435.1)대로라 편차는 아니지만 AC10.1.2의 "그 스페이스로 간다"를 보조기기에서는 확인할 수 없다. | 링크에 `ariaLabel` 또는 `ariaDescribedby`로 `spaceKey`(프로젝트 경로 포함)를 더하거나, 카드에 눈에 보이는 작은 줄로 프로젝트를 보인다. 값은 React 글자로만 그린다. 요청자가 캡처 점검에서 정하는 것이어도, 접근 이름만이라도 먼저 구분한다. | New |
| R-04 | Minor | src/server/u11-briefing/anomalies/service.ts `spaceRefsOf` (약 639-651행) | `lookupKey(snapshot.index.spaceByKey, spaceKey) === undefined`이면 그 스페이스를 조용히 뺀다. BR434.1은 "모든 스페이스가 들어간다"이고, 이름 없이 빠지는 경우가 어떤 입력인지 설계·시험 어디에도 적혀 있지 않다(시험은 중복 프로젝트 쪽만 본다). | 이 가지가 언제 도는지 한 줄 주석으로 밝히고(색인에 없는 스페이스는 없어야 한다면 가지를 없앤다), 그 입력에 대한 서비스 시험 하나를 더한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/code-generation/code-summary.md 3절; scripts/check-bundle.mjs (`ENTRY_GZIP_LIMIT` 709,610B) | 진입 판정선 705,769B(요청자 A)는 도구가 판정하지 못하는 사람 대조 값이고, 측정 705,737B는 판정선보다 32B 아래다. CI 여유가 사실상 없어, 이 단위 뒤의 작은 변경이나 Node 차이로 CI 판정이 갈릴 수 있다(U28 뒤 선례 `92eb913`). | 다음 단위가 진입을 건드리기 전에 이 값을 기준으로 삼는다고 deferred-backlog나 U44 계획에 적고, 푸시 뒤 CI의 진입 숫자를 코드 요약이나 Build and Test에 한 줄 남긴다. 도구 한도를 바꾸지는 않는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx eslint --stdin` (읽기 전용 탐침, 새 파일 없음) | 웹 파일 7곳에서 `shared/glossary/glossary.ts` 가져오기가 BR436.3 메시지로 실패, `glossary-text.tsx`만 통과 | SD-4의 웹 표 가져오기 금지는 설명대로 막힌다. 정적 `glossary-text.tsx` 가져오기는 막히지 않는다(Minor 2). |
| 개발자 보고의 `npm run verify`(종료 코드 0, 3,379 단위·통합, 줄 97.28%, e2e 237) | 이번 검토에서 다시 돌리지 않았다(쓰기 금지 지시). 코드 요약 값을 그대로 인용한다. | 다시 돌리지 못한 것은 읽은 것의 판정에 영향이 없다. 새 시험 이름과 기존 시험 diff는 읽었다. |

**관점별 확인 요약**

1. BR431~BR439: `space-status.ts`의 막힘은 `decision-pending`·`stage-dwell`, `high`·`medium`, `inProgressKeys` 안의 인텐트만 한 번씩 센다(`human-wait`과 스페이스 대상 행은 `intentOf`가 null이라 제외). 수는 `listed` 전체(필터 전)에서 `spaceCountsOf`가 센다. 순서 넷은 BR434.1과 같고 첫 특이점은 버킷 `[0]`이다. 용어집 여섯 줄 ko·en은 BR436.1 표와 글자 그대로다. `TERM_OF_SOURCE`는 여섯 출처이고 `u4.aggregate.waitHours`는 빠졌다. `FACT_PACK_SCHEMA_VERSION` 3, `termId`는 `draft()`와 `evidenceView`에서만 붙고, U34 되돌리기 경로(`...e, label`)도 `termId`를 보존한다. 캐시 코덱 판 2는 diff에 없다.
2. PD-1: `shared()`는 `pending`에 `start()` 결과를 동기로 올리고 `finally`에서 같은 약속일 때만 지운다. 기다린 요청도 `held()`에서 `memo.snapshotId`와 현재 스냅샷·`view` 판을 다시 본다. 빌드 수 증가·`anomalies-computed` 로그는 `compute` 안에만 있다. 이중 계산이나 오래된 메모가 남는 경로는 찾지 못했다. 실패한 문 뒤 `pending`이 비는 시험도 있다.
3. 보안: 새 라우트는 쿼리 키가 하나라도 있으면 400 `query`, `{ data, meta }`, `no-store`를 쓴다. 서버 로그에 기록 원문은 새로 없다. 화면은 모두 React 글자 자식이고 `dangerouslySetInnerHTML`·마크다운 렌더는 없다. 경계 메시지는 56개이고 시험도 맞게 바뀌었다.
4. 묶음: `glossary` 청크는 `vite.config.ts` 그룹, `GLOSSARY_*` 상수, `CHART_CHUNKS`로 들어갔고 `visual/index.ts`는 `GlossaryPopover`만 내보낸다. `atlas-glossary-v1`은 표 객체 안의 값이고 `ENTRY_FORBIDDEN_TEXTS`에 들어갔다. 개발자 측정은 `glossary` 991B(한도 4,096B), 진입 705,737B(판정선 705,769B)다. 변경 내용은 도구 한도와 상수와 맞는다.
5. 접근성: 단추 접근 이름이 `{name} 풀이`, `labelAddon`은 `labelId` 스팬 밖, 열림·닫힘·포커스 복귀는 Cloudscape Popover가 맡고 e2e가 Enter/Space·Esc·재열기·axe(라이트·다크)를 본다. 모듈 수준 `loading` 약속은 실패에서 `null`로 지워져 [다시 시도]가 다시 불러온다.
6. 시험: 옮긴 기대값은 개수 항목(메시지 54→56, PATH_TARGETS 81→84, 금지 문자열 4→5, 판 2→3, 가져오기 목록, 고정 빌드의 청크 하나)뿐이고 단언이 줄거나 약해진 곳은 diff에서 찾지 못했다. perf는 `anomalyWorld`·`medianOf`(예열)·CI 배수(`FACTOR`)를 쓰고 새 시험에 네트워크·Bedrock 호출은 없다.
7. 편차: BR438.1 출처 여섯(BR 표와 일치, 계획 숫자만 틀림), 최악 묶음 시험을 U43 파일에 둔 것, 팝오버 앞 공백 없음(U40 KPI 라벨 `textContent` 때문)은 모두 타당하다.

### Summary

Major와 Critical은 없다. 막힘·수·순서·용어 대응·판 3·공유 계산·보안 헤더·청크 분리가 설계와 일치하고, 지적은 모두 Minor다. 웹의 `termId` 단언, 정적 `glossary-text.tsx` 가져오기를 막는 린트, 동명 스페이스 카드 링크 이름이 눈에 띄는 것이고, 진입 여유 32B는 다음 단위 전에 기억해 둘 값이다.
