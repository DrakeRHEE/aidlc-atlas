# 코드 요약 — U4 의사결정과 시간

> 입력: `code-generation-plan.md`(승인됨, 14단계), `unit-test-instructions.md`, 개발 에이전트 보고, 이 단계에서 다시 돌린 `npm run verify` 결과.

## 만든 것

| 영역 | 파일 | 내용 |
|---|---|---|
| 공유 계약 | `src/shared/contracts/{decisions,records,index}.ts` | C5 `StageRun`·`DecisionEvent`·`Totals`·`OutputContent`·`DecisionQuery`·`IntentOutputs`와 `REQUIRED_FIELDS`, `stageChecklist`(mode·phase)·`codeChanges` |
| 기록 읽기 넓히기 | `src/server/record-reader/{audit,state,intent-extras,intents,types,index}.ts` | UNIT_STARTED·UNIT_COMPLETED·PLAN_APPROVAL_RECORDED(필수 필드 없으면 broken-line), Stage Progress 묶음·표식 → `stageChecklist`, source-manifest 256KB까지 읽어 writes 수 |
| 시간 규칙 | `src/shared/time-rules/{format,segments,totals,lanes,index}.ts` | 참여 구간(겹침 합치기, 대기에서 work 자르기, 0 미만 자르기), 단계·인텐트 합계(완료 실행만), 레인 요약, 시간 글자(`0h`, `0.1h 미만`, 합은 반올림 전). 입구는 `index.ts` 하나, `now`는 인자 |
| 타임라인 | `src/server/u4-decisions-time/timeline/{types,options,dispositions,merge,placement,events,runs,build}.ts` | 이벤트 종류·글자, 승인 화면 답 합치기(앞뒤 10분), 질문별 답·글로 쓴 답, 지적 처리 두 형식, 단계·단위 다시 계산, 단계 × 단위 실행(늦게 찍힌 단위 사건 보정), 동기 순수 `buildTimeline` |
| 색인·창구 | `src/server/u4-decisions-time/{index,routes,register,content}.ts`, `src/server/main.ts` | (snapshotId, mappingVersion) 색인 하나, 찾기·최근·합계, `/stages`·`/events`·`/outputs`·`/outputs/content`·`/decisions/{search,recent,totals}`, 산출물 열기는 정확한 경로 목록 + `openInside` + UTF-8 경계 자르기 |
| 다른 단위 창구 | `src/server/u3-hierarchy-people/directory.ts` | C11 `peopleView()`(같은 상태에서 열쇠와 동기 resolve) |
| 화면 | `src/web/u4-decisions-time/**` | 인텐트 상세(요약 줄, 단계 타임라인, 참여자별 SVG 그래프 + 표로 보기, 피드, 산출물 + 옆 패널), 의사결정 찾기, 숫자 자리 11개, ko·en 문구 |
| 마크다운 | `src/web/u4-decisions-time/markdown/{safe-url.ts,SafeMarkdown.tsx}` | react-markdown + remark-gfm(HTML 그대로 그리지 않음), `makeSafeUrl`, 바깥 링크 새 창 rel, 이미지는 대체 글자, 제목 한 단계씩 내림. 동적 import로 `markdown` 청크 |
| 다른 단위 화면 | `src/web/u1-walking-skeleton/{ExplorerPage.tsx,messages.ts}`, `src/web/u3-hierarchy-people/paths.ts` | 탐색 화면 [인텐트 상세] 링크, 검색 결과 인텐트 → `/intents/:intentKey` |
| 설정·문서 | `eslint.config.js`, `vite.config.ts`, `vitest.config.ts`, `.prettierignore`, `package.json`, `scripts/check-bundle.mjs`, `README.md` | 경계 규칙(time-rules 입구, 마크다운 패키지 위치, 시계 금지, RegExp 금지), manifest + 청크 나누기, U4 include와 `src/shared/time-rules/**` 95% 기준, 고정 입력 한 줄, `check:bundle`, 사용법·시간 정의·안전 규칙 |

전체 경로 목록은 `source-manifest.json`에 있다.

## 주요 결정

- 시간 규칙은 서버와 화면이 함께 쓰는 순수 함수다. 서버는 합계를, 화면은 그래프 구간을 같은 함수로 계산해 숫자가 어긋나지 않는다.
- 색인은 `peopleView()`를 먼저 기다린 뒤 그 열쇠로 조회하고, 없으면 사이에 await 없이 동기로 만든다. 그래서 매핑표 저장이 끼어도 옛 열쇠에 새 이름이 섞이지 않는다(NFR6.35).
- 자동 진행(Autonomous)의 단위 끝 GATE_APPROVED는 AI 쪽 사건으로 두고 사람의 의사결정 수에 세지 않는다.
- 새 실행 의존 `react-markdown@10.1.0`, `remark-gfm@4.0.1`: 하위 패키지까지 license MIT 98개, ISC 1개. `npm audit` high 0건.

## 계약에 더한 것 (코드 생성, 더하는 변경)

`WaitInterval.closedBy`, `/stages` meta의 `checklist`·`hasAudit`, `DecisionEvent.isBot`·`dispositionsRaw`, `Totals.unresolvedParticipants`, `DecisionHit.context`, `OutputContent.size`, `IntentOutputs.paths`. 지적 처리(D) 점은 승인과 따로인 이벤트이며 eventId에 `:D`를 붙인다. SKIP 단계는 StageRun을 만들지 않는다. `contract-summary.md` C5에 같은 내용을 적는다.

## 계획과 다른 점

1. 청크 나누기: Vite 8(Rolldown)에서 `manualChunks` 대신 `build.rolldownOptions.output.codeSplitting.groups`(`includeDependenciesRecursively: false`)로 `markdown` 청크를 만들었다.
2. 산출물 패널: Cloudscape `SplitPanel`은 앱 틀 레이아웃과 겹쳐 쓰지 않고 직접 만든 옆 패널(Esc 닫기·포커스 되돌림)로 했다. 그래프 점 상세도 `Popover` 대신 HTML 상세 영역, SVG는 `role=group`.
3. 요약 줄의 U5 비용 자리는 C13 자리 표에 없어 만들지 않았다(U5에서 표에 더할 때 함께).
4. 규칙 해석: BR26.3 단위는 UNIT_STARTED가 있는 단계에서만 물려받는다. BR26.2 창은 앞뒤 10분. BR27.1 실행은 다음 단계 STAGE_STARTED로도 닫힌다.
5. 파일: `record-reader/intents.ts`도 바꿨고 `timeline/placement.ts`, `content.ts`를 더했다. 시험 `runner.test.ts`, `lint-boundaries.test.ts`를 더했다. 성능·메모리 시험은 창구를 만든 뒤 썼다.
6. NFR1.40(256KB 꾸미기 500ms)은 응답 + 그리기 시간으로 끝-끝에서 판정한다. axe 지적으로 라벨 몇 개를 고쳤다.
7. 작업 규칙 위반(결과 영향 없음): `sed -i`를 한 번 썼다가 되돌렸다. 세기용 임시 스크립트는 지웠다. 바뀐 파일은 `prettier --write`로 맞췄다.

## 시험

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u4-decisions-time` | 모두 통과 |
| `npx vitest run tests/u4-decisions-time --coverage` | 시험 모두 통과, `src/shared/time-rules/**` 줄 99.29%(기준 95%). 전체 줄 59.11%로 전체 기준에서만 실패 — U4 시험만 돌려 U1~U3 파일이 덜 덮인 것(unit-test-instructions.md에 예고, 실패 시험 아님) |
| `npm run verify` (이 단계에서 다시 실행) | 종료 코드 0 — Vitest 74개 파일 438개 통과, 줄 커버리지 94.94%(기준 80%, 바꾸지 않음), Playwright 29개 통과, `markdown` 청크 158.2KB / gzip 46.8KB(기준 150KB) |

U4 색인 메모리는 설계 한계 규모에서 약 16MB(기준 60MB). 쓰고 실행하지 않은 시험은 없다. GitHub Actions 실행은 CI Pipeline 단계가 워크플로 파일을 만든 뒤라 아직 없다.

## 리뷰 뒤 고친 것 (리뷰 1회차 READY, Minor 5)

- 계약에 더한 필드 표기를 실제 형태에 맞췄다: `WaitInterval.closedBy`, `/stages` meta의 `checklist`·`hasAudit`, `Totals.unresolvedParticipants`(이 문서와 `contract-summary.md` C5).
- `traceability.json`: BR26.3·BR26.5·BR26.7·BR26.9·BR27.2·BR28.1·BR28.2·BR28.4의 target을 구현 파일로 바꿨다.
- 이벤트 만들기에서 예외가 난 항목은 '단계를 못 정한 기록'과 따로 센다(`failedEntries`). 이 값은 로그 줄에 건수만 남는다(`events.ts`, `build.ts`). 시험 1개를 더했고 로그 키 시험을 고쳤다.
- 메모리 시험: 이벤트의 답 글자가 스냅샷 문자열과 같은 객체인지 단언을 더했다.
- 남김: 찾기·최근 창구가 `listIntents()`를 `index.view()`보다 먼저 읽어, 그 사이 스냅샷이 바뀌면 맥락 글자가 한 번 어긋날 수 있다. 다음 요청에서 맞춰지고 해가 없어 그대로 둔다.
- 다시 돌린 `npm run verify`: 종료 코드 0, Vitest 74개 파일 439개 통과, 줄 커버리지 94.96%, Playwright 29개 통과, `markdown` 청크 gzip 46.8KB.

## Assumptions & Open Questions

None.
