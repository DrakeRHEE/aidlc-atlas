# 논리 구성 요소 — U4 의사결정과 시간

> 입력: `construction/u4-decisions-time/nfr-requirements/`(tech-stack-decisions.md 경계 규칙, 다른 요구 문서), `construction/u4-decisions-time/functional-design/functional-spec.md`(W17~W21), `inception/domain-design/components.md`(DecisionTimeline, WebUI), `inception/contract-design/contract-summary.md`(C5, C11, C12, C13, C14).
>
> U1~U3 구성 요소(HTTP 경계, 스냅샷, 다시 읽기, 앱 설정, 기록 읽기, 계층·사람, 숫자 자리, 앱 틀)는 그대로 쓰고 아래를 더한다.

| 논리 구성 요소 | 위치 | 도메인 구성 요소 | 하는 일 | 실패 영역 |
|---|---|---|---|---|
| 기록 읽기 넓히기 | `src/server/record-reader/{audit,state,intent-extras}.ts` (U2 파일 수정) | RecordReader | BR34.1 읽는 사건, BR34.2 Stage Progress → `stageChecklist`(mode·phase), BR34.3 source-manifest writes 수 → `codeChanges` | 출처 하나(U2 그대로) |
| 시간 규칙 | `src/shared/time-rules/{segments,totals,lanes,format}.ts` | TimeRules (C12) | `participationSegments(runs, events, now)`, `stageTotals`, `intentTotal`, `laneSummary`, 시간 글자 만들기. 순수 함수 | 없음(계산만) |
| 이벤트 만들기 | `src/server/u4-decisions-time/timeline/{events,runs,merge,options,dispositions}.ts` | DecisionTimeline | BR26(종류·합치기·단계·단위 다시 계산·QUESTION_ANSWERED·지적 처리), BR27(실행) — 동기 순수 함수 `buildTimeline(intent, resolve)` | 인텐트 하나(깨진 항목은 비워 두고 계속) |
| 이벤트 색인 | `src/server/u4-decisions-time/index.ts` | DecisionTimeline | 스냅샷 전체 이벤트·실행 색인 하나(열쇠 snapshotId + 매핑표 버전), 찾기 글자, 최신순 배열, 범위 합계 계산(C12 모듈) | 요청 하나 |
| U4 API | `src/server/u4-decisions-time/routes.ts` | WebUI(서버) | C5 경로 + outputs·content·totals, 스키마·400 모양, content 경로 확인·자르기·머리글 | 요청 하나 |
| 인텐트 상세 화면 | `src/web/u4-decisions-time/IntentDetailPage.tsx` (경로 `/intents/:intentKey`) | WebUI | U1 `IntentDetailHeader`를 그대로 재사용(복사하지 않음) + 요약 줄 + 자리. 그리는 순서: 머리 → 요약 줄(U4 경과·대기 + U5 비용 자리) → `intent.detail.version`(U6) → `intent.detail.timeline` → `intent.detail.graph` → `intent.detail.feed` → `intent.detail.outputs` → `intent.detail.documents`(U6). 주소: `?stage=`·`&unit=`(단계 고르기), `?event=`(이벤트 펼치기), `?output=`(산출물 패널) | 화면 하나 |
| 타임라인·그래프·피드·산출물 | `src/web/u4-decisions-time/{timeline,graph,feed,outputs}/` | WebUI | BR29~BR31. 그래프는 SVG, 배치는 순수 함수 `layoutGraph` | 화면 하나 |
| 마크다운 보기 | `src/web/u4-decisions-time/markdown/` (동적 import) | WebUI | react-markdown + remark-gfm, `urlTransform`·`components.a/img`, 256KB 단계 | 패널 하나 |
| 의사결정 찾기 | `src/web/u4-decisions-time/DecisionSearchPage.tsx` (`/decisions`) | WebUI | BR32 | 화면 하나 |
| 숫자 자리 | `src/web/u4-decisions-time/slots/` + `register.ts` | WebUI | C13 자리 11개 채우기(BR33.5) | 자리 하나(실패하면 그 자리만 '불러오지 못함') |

## 경계 규칙

- 시간 차이 계산은 `src/shared/time-rules/`에만. 서버 `u4-decisions-time/`와 화면 `u4-decisions-time/`(그리고 뒤의 U8)가 import한다. ESLint로 `time-rules` 내부 파일 직접 import를 막고 입구 `index.ts`만 허용한다.
- 기록 형식 해석은 `record-reader/` 안에만(U1 NFR11.1). U4 서버 코드는 스냅샷의 `auditEntries.fields`를 해석하되(C9 "해석 책임은 쓰는 단위") 파일을 읽지 않는다. 산출물 내용 읽기(`/outputs/content`)는 U4 `routes.ts`가 U2 `createSafeFs`로만 한다(record-reader의 safe-fs 입구를 씀).
- 계층·사람은 U3 C11(`u3-hierarchy-people/directory.ts`)로만.
- 마크다운 의존은 `src/web/u4-decisions-time/markdown/`에서만 import(ESLint), 그 폴더는 동적 `import()`로만 불린다.
- 인텐트 상세 경로 `/intents/:intentKey`는 U4가 등록한다(C13 화면 자리 `intent.detail.*`가 있는 화면). U1 탐색 화면은 지금처럼 `IntentDetailHeader`를 보이고 그 옆에 [인텐트 상세] 링크만 더한다(머리를 두 곳에서 따로 만들지 않음). U3 `hitHref`의 인텐트 결과는 이 경로로 바꾼다. 이 때문에 깨지는 U1 탐색·U3 검색 화면 시험은 기대 주소만 고친다(확인 수는 줄이지 않음, U3 NFR9.7과 같은 원칙).

## 공유 자원

| 자원 | 소유 | 쓰는 곳 | 접근 |
|---|---|---|---|
| 이벤트 색인 | U4 | U4 API, 뒤의 U8 | 얼린 객체, 스냅샷·매핑표 버전마다 하나 |
| 시간 규칙 모듈 | U4 | U4 서버·화면, U8 | import |
| 숫자 자리 | U3 (C13) | U4가 11개 채움 | 등록 파일 |
| 스냅샷 | U2 | U4 | 읽기만 |

## Assumptions & Open Questions

None.
