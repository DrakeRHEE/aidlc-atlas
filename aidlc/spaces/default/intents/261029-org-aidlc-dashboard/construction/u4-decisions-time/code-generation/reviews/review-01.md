## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### 직접 실행한 검증

- `npx tsc --noEmit -p tsconfig.server.json`, `-p tsconfig.web.json`: 오류 없음.
- `npx eslint src tests scripts`: 출력 없음(통과).
- `npx vitest run tests/u4-decisions-time`: 22개 파일 107개 시험 통과.
- `npx vitest run --coverage`(전체): 74개 파일 438개 시험 통과. 전체 줄 94.94%(기준 80), `shared/time-rules` 줄 99.29%(기준 95). `vitest.config.ts`의 `thresholds`는 `lines: 80`과 `'src/shared/time-rules/**': { lines: 95 }` 그대로여서 낮춘 흔적이 없다. 시험 파일에 `.skip`, `.only`, `expect(true)`는 없다. git 이력이 없어 U1~U3 시험 개수를 이전과 직접 비교하지는 못했다. code-summary의 438개와 이번 실행 결과는 일치한다.
- `traceability.json`: 124개 ID 전부 `OK`이고 target 파일이 모두 실제로 있다.

### 점검 결과 요약

1. 시간 규칙과 실행 재구성
   - 참여 구간(`segments.ts`)은 BR28.1을 따른다. 가장 가까운 질문 시각, 같은 사람의 앞 이벤트, 실행 시작 순으로 시작을 정하고, 대기 구간을 빼서 work를 자르며, 같은 사람·같은 실행의 겹침은 합친다.
   - `intentTotal`은 `outcome === 'approved'`인 실행만 더한다(BR28.4). 열린 실행은 `now`까지 계산하되 합에는 넣지 않는다.
   - 시간 글자(`0h`, `0.1h 미만`)는 BR28.5와 맞다. 합은 반올림 전 값으로 더한다.
   - 자동 진행의 `GATE_APPROVED`는 `agent` 이벤트(`subkind: 'autonomous'`)이고 `isHumanDecision`에서 빠진다. 대기도 만들지 않는다.
   - 승인 화면 답 합치기(`merge.ts`)는 앞뒤 10분 창을 쓰고, 한 답은 가장 가까운 한 승인에만 붙는다. 지적 처리 두 형식은 `dispositions.ts`가 처리하고, 읽지 못하는 경우 `dispositionsRaw`를 남기며 D 점을 만들지 않는다.
   - 늦게 찍힌 단위 사건 보정(`runs.ts` `unitOccurrenceRuns`)은 BR27.2 설명과 같은 논리다.
2. 보안
   - 산출물 열기는 정확한 경로 목록(`timeline.openable`)에 없으면 404를 돌려준다. 목록에 있어도 `openInside`를 통과해야 하고, 바깥으로 나가는 링크는 `EOUTSIDEROOT`를 404로 바꾼다.
   - 시험(`content.test.ts`)이 `..`, 절대 경로, 목록 밖 경로, 바깥을 가리키는 심볼릭 링크를 확인한다. 404 본문에 경로가 없음도 확인한다.
   - UTF-8 경계 자르기(`utf8Cut`)는 한 글자를 가르지 않는다.
   - 마크다운은 `rehype-raw`를 쓰지 않고, 모든 링크가 `makeSafeUrl`을 거친다. `javascript:`, `data:`, `//host`, 엔티티·퍼센트 인코딩으로 숨긴 `..`는 모두 빈 문자열이 된다. 이미지는 대체 글자로만 나온다. `dangerouslySetInnerHTML`은 없다.
   - 요청 로그에는 건수와 시간만 남는다. 비밀 값처럼 보이는 하드코딩은 없다. `127.0.0.1` 바인딩(`main.ts` `BIND_HOST`)도 그대로다.
3. 색인과 `peopleView` 일관성
   - `DecisionIndex.view()`는 `await peopleView()` 뒤 `store.get()`, 열쇠 비교, 슬롯 생성까지 await 없이 이어진다(NFR6.35). 슬롯은 자기 열쇠의 `resolve`로만 만든다.
   - 메모리 시험은 gc 후 최소값을 재고, `> 1MB` 하한이 있어 자명하게 통과하지 않는다. 성능 시험은 실제 시계로 새 `snapshotId`마다 처음 요청과 되풀이 요청을 따로 잰다.
4. 계약 일치
   - `DECISIONS_REQUIRED_FIELDS`는 `satisfies`로 타입 키를 강제한다. 다만 아래 Minor 1처럼 contract-summary 문장과 코드가 어긋난 곳이 있다.
5. 계획과 다른 점
   - code-summary의 1~7번은 모두 받아들일 수 있다. 7번(`sed -i`)은 작업 규칙 위반으로 이미 기록됐고 결과물에는 영향이 없다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/contract-design/contract-summary.md:511; src/shared/contracts/decisions.ts:38 (StageRun) | 계약 요약은 코드 생성에서 `StageRun.closedBy`를 더했고 `/events` meta에 `checklist`·`hasAudit`·`unresolvedParticipants`를 실었다고 적는다. 실제 코드의 `StageRun`에는 `closedBy`가 없다(`closedBy`는 `WaitInterval`에만 있다). `checklist`·`hasAudit`는 `/stages` meta(`routes.ts` 약 150행)에 실리고 `/events` meta에는 `unplacedEvents`·`brokenDispositions`만 실린다. `unresolvedParticipants`는 `Totals`에 있다. code-summary 4번도 "`closedBy`"로 BR27.1 종료를 설명하지만 코드에는 그 필드가 없다. U8 같은 소비자가 문서만 믿으면 존재하지 않는 필드를 읽게 된다. | contract-summary C5의 해당 줄을 실제 형태에 맞게 고친다(`/stages` meta에 `checklist`·`hasAudit`, `/events` meta에 `unplacedEvents`·`brokenDispositions`, `Totals.unresolvedParticipants`). `StageRun.closedBy`는 실제로 필요하면 구현하고, 아니면 문서에서 뺀다. code-summary 4번의 `closedBy` 표현도 맞춘다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/code-generation/traceability.json (BR26.7, BR26.9, BR27.2, BR28.1, BR28.2, BR28.4) | 일부 ID의 target이 구현이 아닌 곳을 가리킨다. BR26.9(지적 처리)는 `timeline/types.ts`인데 구현은 `dispositions.ts`다. BR26.7은 `types.ts`, BR27.2는 `web/.../timeline/rows.ts`(구현은 `runs.ts`), BR28.1·BR28.2는 `web/.../graph/point-times.ts`(구현은 `shared/time-rules/segments.ts`), BR28.4는 `IntentDetailPage.tsx`(구현은 `totals.ts` `intentTotal`)다. target 파일은 모두 존재하지만, 검증하는 쪽은 규칙의 구현과 시험을 엉뚱한 파일에서 찾게 된다. | 위 ID의 target을 실제 구현 파일로 바꾼다(`dispositions.ts`, `runs.ts`, `segments.ts`, `totals.ts`). 가능하면 검증 시험 파일도 함께 적는다. | New |
| R-03 | Minor | src/server/u4-decisions-time/timeline/events.ts:406 | 이벤트 하나를 만들다 예외가 나면 `catch {}`가 `unplacedEvents`에 더하고 넘어간다. 단계를 못 찾은 이벤트와 처리 중 터진 이벤트가 같은 숫자로 합쳐지고, 이유는 로그에도 남지 않는다. 사용자에게는 "단계 없는 이벤트"로만 보이고 개발자는 파서 오류를 알아채기 어렵다. | 예외 건수를 따로 세어 meta(`failedEvents` 같은 필드)나 개인정보 없는 로그 한 줄(건수와 이벤트 종류만)로 드러낸다. 값 자체는 남기지 않는다(NFR2.27). | New |
| R-04 | Minor | tests/u4-decisions-time/server/memory/timeline.memory.test.ts:49 | 시험 이름은 "상세와 찾기가 이벤트 객체 하나를 공유하고 기록 글자는 스냅샷 문자열 그대로"라고 하지만, 두 번째 항목은 `entry`가 `toBeDefined()`인지만 본다. 글자 공유는 실제로 검증하지 않아서 이름보다 약하다(객체 공유 `includes(hit)` 확인은 유효하다). | 글자 공유 부분은 시험 이름에서 빼거나, 힙 증가량으로 간접 검증하는 단언으로 바꾼다. | New |
| R-05 | Minor | src/server/u4-decisions-time/routes.ts:283, 302 | `/decisions/search`와 `/decisions/recent`가 `directory.listIntents()`로 `contexts`를 만든 뒤 `index.view()`를 부른다. 두 await 사이에 스냅샷이 바뀌면 이벤트 목록(슬롯)과 `context`(이름·경로)가 서로 다른 스냅샷에서 나올 수 있다. 숫자 오류는 아니고, 사라진 인텐트는 `intentKey`로 대체되어 해롭지 않다. | 지금은 허용 가능하다. 일관성을 더 높이려면 슬롯의 `snapshotId`와 `contexts`를 만든 스냅샷이 다르면 한 번 다시 시도하도록 한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| tsc (server, web) | PASS | 타입 오류 없음. |
| eslint | PASS | 경계 규칙(time-rules 입구, 마크다운 패키지 위치, 시계·RegExp 금지) 위반 없음. |
| vitest (U4 / 전체 + coverage) | PASS, 107 / 438개. 줄 94.94%, time-rules 99.29% | 기준(80 / 95) 충족. 임계값은 낮춰지지 않았다. |
| traceability target 존재 확인 | PASS | 124개 ID 모두 존재하는 파일을 가리킨다. 일부 target의 타당성은 Minor 2 참고. |

### Summary

시간 규칙, 실행·이벤트 재구성, 산출물 경로 제한, 마크다운 안전, 색인과 `peopleView` 일관성은 설계와 시험이 서로 맞는다. Critical과 Major는 없다. 계약 문서와 코드의 필드 불일치, 부정확한 추적 target, 예외 계수 혼합은 모두 Minor라서 차단하지 않는다.

READY

### Assumptions & Open Questions

None.
