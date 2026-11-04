# 기능 명세 — U4 의사결정과 시간

> 입력: `entities.md`(엔터티 기준), `rules.md`(BR26~BR35 기준), `inception/units-generation/unit-of-work.md`(U4 정의, R-01·R-06), `inception/user-stories/stories.md`(이 단위가 구현하는 스토리: US2.10~US2.13, US3.1, US3.2, 그리고 US2.1·US2.4·US2.5·US2.7의 숫자·연결), `inception/requirements-analysis/requirements.md`(FR5~FR7), `inception/contract-design/contract-summary.md`(C5, C9, C11, C12, C13, C14), U2·U3 기능 설계와 코드 요약, 이 단계의 `functional-design-questions.md`(Q1~Q4).
>
> 이 문서가 흐름과 상태 전이의 기준이다. 엔터티 그림과 규칙 요약은 `entities.md`·`rules.md`에서 옮긴 보기다.

## 1. 이 단위가 하는 일

| 스토리 | U4가 하는 일 | 넘기는 일 |
|---|---|---|
| US2.10 이벤트 펼쳐 보기 | 피드, 펼치면 질문·선택지·답 원문, 지적 처리, 관련 산출물, 사람 거르기, 글자로만 (AC2.10.1~AC2.10.4) | — |
| US2.11 의사결정 찾기 | 일곱 조건 + 단어, 최신순 1초, 결과 → 이벤트 펼쳐 열기 (AC2.11.1~AC2.11.3) | — |
| US2.12 참여자별 그래프 | 레인·실선·점선·라벨, 점 글자, 연결선, AI 회색 레인 (AC2.12.1~AC2.12.4) | — |
| US2.13 그래프 상호작용·표 | 점 상세(키보드), 8명 + 기타, 미확인 레인 → 매핑표, 표로 보기, 빈 그래프 (AC2.13.1~AC2.13.5) | 매핑표 화면은 U3 |
| US3.1 단계 타임라인 | 경과·대기 요약, 진행 중 글자·아이콘, 단계 고르기 거르기 (AC3.1.1~AC3.1.3) | 요약 줄의 비용은 U5 |
| US3.2 산출물 | 단계별 문서·[열기](꾸민 마크다운), 유닛·코드 변경·문서 수, 승인 대기, 빈 단계 (AC3.2.1~AC3.2.3) | — |
| US2.1 대시보드 | 경과 시간 합계, 의사결정 수(사람·AI 따로), 최근 의사결정 5건 (AC2.1.1의 U4 몫) | 비용 → U5 |
| US2.4·US2.5 | 프로젝트 경과 시간, 팀 인텐트 목록의 경과·참여자 수 | 비용 → U5, 플러그인 → U6 |
| US2.7 | 검색 결과 아래 "의사결정에서 찾기" (AC2.7.2) | — |

U4는 단계 실행과 의사결정 이벤트(C5)를 만들고, 시간 규칙(C12)을 공유 순수 함수 모듈로 가진다. 기록 해석은 U2 record-reader가 하고 U4는 스냅샷의 `auditEntries`·`stageOutputs`만 쓴다(BR34만 record-reader를 넓힘).

## 2. 흐름

### W17 인텐트의 단계 실행과 이벤트 만들기 (요청 때, 캐시)

```text
timeline(intentKey):
  intent  = snapshot intent record             # C9
  entries = intent.auditEntries (all clones)     # 시각순 (BR26.7)
  runs    = buildRuns(state.stageChecklist, entries)      # BR27.1~BR27.3
  events  = toEvents(entries) |> mergeGateReplies         # BR26.1, BR26.2
            |> assignStageUnit |> attachRun                # BR26.3
            |> resolvePeople(C11)                          # BR26.6
  outputs = attach(intent.stageOutputs, runs)              # BR31.1
  return { runs, events, outputs }
```

결과는 (snapshotId, 매핑표 버전, intentKey)로 캐시한다. 매핑표가 바뀌면 사람 연결만 바뀌므로 그 캐시도 버린다.

### W18 인텐트 상세 그리기 (화면)

1. `GET /api/v1/intents/{key}/stages`, `/events`, `/outputs`를 받는다(C5).
2. 화면이 C12 모듈로 `stageTotals`·`intentTotal`·`participationSegments`를 계산한다(now = 이 컴퓨터 시각).
3. 요약 줄(경과·대기 + U5 비용 자리), 타임라인(BR30.1), 그래프(BR29), 피드(BR30.2), 산출물(BR31)을 그린다.
4. 단계 줄을 고르면 셋을 그 단계(단위)로 거른다. 주소에 `?stage=`(·`&unit=`)를 남긴다.
5. 주소에 `?event=`가 있으면 그 이벤트를 펼친 피드로 간다(BR30.3).

### W19 의사결정 찾기

1. 화면 `/decisions`의 거르기(단어, 사람, 조직, 프로젝트, 팀, 단계, 종류, 기간) → 주소 query.
2. `GET /api/v1/decisions/search?...` → 최신순 20개씩(BR32.1).
3. 결과를 누르면 인텐트 상세로 이벤트를 펼쳐 연다(BR32.2).

### W20 숫자 자리 채우기

1. U4 등록 파일이 C13 자리에 구성 요소를 넣는다(BR33.5).
2. 자리 구성 요소가 `GET /api/v1/decisions/totals?…` 또는 `/decisions/recent`를 묻는다. 서버는 C12 모듈로 계산한다(BR33.1).

### W21 산출물 열기

1. [열기] → `GET /api/v1/intents/{key}/outputs/content?path=…`(stageOutputs 안의 경로만, 1MB).
2. 오른쪽 패널에 꾸민 마크다운(BR31.2), 경로·복사 버튼.

## 3. 상태 전이

### 단계 실행 (StageRun.outcome)

```mermaid
stateDiagram-v2
  [*] --> in_progress: STAGE_STARTED / UNIT_STARTED
  in_progress --> awaiting_approval: STAGE_AWAITING_APPROVAL
  awaiting_approval --> revising: GATE_REJECTED
  revising --> awaiting_approval: STAGE_AWAITING_APPROVAL
  awaiting_approval --> approved: GATE_APPROVED
  in_progress --> approved: STAGE_COMPLETED(게이트 없음) / UNIT_COMPLETED
  [*] --> skipped: 상태 파일 SKIP
```

<!-- Text fallback: 단계 시작이나 단위 시작이면 진행 중이 된다. 승인 대기가 시작되면 승인 대기가 된다. 승인 대기에서 변경 요청을 받으면 수정 중이 되고, 다시 승인 대기로 간다. 승인되면 완료다. 게이트가 없는 단계 완료나 단위 완료도 완료가 된다. 상태 파일에 SKIP으로 적힌 단계는 건너뜀이다. -->

### 이벤트 종류와 그래프 점

| 감사 기록 사건 | kind | 점 | 수(사람/AI) |
|---|---|---|---|
| QUESTION_REPLIED (승인에 안 합쳐짐) | answer | a | 사람 1 |
| QUESTION_ANSWERED, 질문 창에 QUESTION_REPLIED 없음(글로 직접 쓴 답) | answer | a | 사람 1 |
| GATE_APPROVED / PLAN_APPROVAL_RECORDED | approved | A | 사람 1 |
| GATE_APPROVED, Autonomous: true(단위 끝 자동 승인) | approved(autonomous) | A(회색 테두리) | 세지 않음 |
| GATE_REJECTED | changes-requested | R | 사람 1 |
| SUMMARY_CONFIRMATION_RECORDED | answer | a | 사람 1 |
| 승인의 Review Finding Dispositions(항목 n개) | finding-disposition | 승인마다 D 하나 + 'D n' | 세지 않음(승인에 딸림) |
| REVIEW_COMPLETED | review | RV | AI 1 |
| QUESTION_ANSWERED, 질문 창에 QUESTION_REPLIED 있음(요약) | answer-record | 없음(피드 줄) | 세지 않음 |
| DECISION_RECORDED / STAGE_AWAITING_APPROVAL | question / awaiting-approval | 없음(시간 경계) | 세지 않음 |

## 4. API (C5에 더함)

| 경로 | U4가 하는 일 |
|---|---|
| `GET /api/v1/intents/{intentKey}/stages` | StageRun[] (시각순, Construction은 단위 실행 포함) |
| `GET /api/v1/intents/{intentKey}/events` | DecisionEvent[] (stage·unit·personId 거르기) |
| `GET /api/v1/intents/{intentKey}/outputs` | 단계·단위별 산출물 + 세 숫자 (이 단계에서 더하는 경로) |
| `GET /api/v1/intents/{intentKey}/outputs/content?path=` | OutputContent (이 단계에서 더하는 경로) |
| `GET /api/v1/decisions/search` | C5 그대로 + `meta.page` |
| `GET /api/v1/decisions/recent` | C5 그대로(사람의 결정만) |
| `GET /api/v1/decisions/totals` | Totals, `perIntent=true`면 `{ intentKey, …Totals }[]` (이 단계에서 더하는 경로) |

모두 GET이다. **계약에 바꾸거나 더하는 것** (이 단계 뒤 contract-summary.md에 반영):

| 계약 | 변경 |
|---|---|
| C5 | `StageRun.unit`·`phase`·`waitIntervals`·`codeChanges`. `DecisionEvent.unit`·`stageRunId`·`subkind`(question-answered, autonomous 포함)·`letter`·`personKey`·`displayName`·`feedback`·`iteration`·`mergedReplyIds`, kind `answer-record`. `findingDispositions`를 `{ findingId, status(원문), severity, artifact, note }`로 바꿈(enum·reason → 기록 원문, BR26.9). 경로 셋(outputs, outputs/content, totals). `/decisions/search`의 `from`·`to`는 date-time이 아니라 날짜(이 컴퓨터 시간대, BR32.1), `kind`는 이벤트 종류가 아니라 점 글자(A·R·a·D·RV). "경과·대기는 이 API가 계산하지 않는다"에 예외 하나: `/decisions/totals`는 서버가 C12 모듈로 계산(같은 모듈이라 화면과 어긋나지 않음, BR33.1) |
| C11 | `resolveClone`의 `isBot`은 레인을 나누지 않고 미확인 레인 근거 글자('봇 계정')에만 쓴다 |
| C12 | 세 함수에 `now` 인자, `laneSummary` 추가, Segment `unit`, 미확인 personKey는 'unresolved:' + cloneId(클론별) |
| C14 | 읽는 사건에 UNIT_STARTED·UNIT_COMPLETED·PLAN_APPROVAL_RECORDED와 필드 Unit·Plan Target·Stages·Gate Scope·Autonomous(BR34.1). 상태 파일 Stage Progress의 표식·EXECUTE/SKIP·단계 묶음(BR34.2). `construction/<단위>/code-generation/source-manifest.json`의 writes 수(BR34.3). Options 분해 규칙(BR26.4) |
| C9 | `state.stageChecklist`에 mode·phase, `IntentRecord.codeChanges` |

## 5. 화면

| 화면 | 경로 | 내용 | 규칙 |
|---|---|---|---|
| 인텐트 상세 (S5) | `/intents/:intentKey` (U1 머리 + U3 경로) | 요약 줄, 타임라인, 그래프(S5-a), 피드, 산출물. C13 자리 `intent.detail.*` | BR29~BR31 |
| 산출물 패널 | 인텐트 상세 오른쪽 | 꾸민 마크다운, 경로 복사 | BR31.2 |
| 의사결정 찾기 (S6) | `/decisions` | 거르기 여덟, 결과 표, 쪽 나눔 | BR32 |
| 숫자 자리 | 대시보드·프로젝트·팀 | 경과, 의사결정(사람·AI), 최근 5건, 참여자 | BR33 |
| 검색 아래 | 상단 검색 | "의사결정에서 찾기" | BR33.5 |

메뉴에 "의사결정 찾기"를 더한다(대시보드에서 한 번, BR23.2 세 번 안).

## 6. 데모 데이터로 확인하는 기준

| 확인 | 데모 | 기대 |
|---|---|---|
| AC2.12.1 실선 1.2h + 점선 0.9h | 시험 안에서 만든 작은 기록(07:40 질문 → 08:50 답 → 08:50 대기 → 09:45 승인) | "경과 2.1h (대기 0.9h)" |
| AC3.1.1 4.1h (대기 1.6h) | 시험 기록(2.2h, 1.1h, 0.8h, 대기 합 1.6h) | 요약 "경과 4.1h (대기 1.6h)" |
| AC2.12.3 변경 요청 → AI 재검토 연결선 | orders/default order-history-export(변경 요청 1회 후 재리뷰) | R 점에서 AI 레인으로 선 |
| 여러 참여자·미확인 | orders/payments refund-automation(클론 둘, 하나 미확인) | 사람 레인 + 미확인 레인 |
| AC2.11.3 1분 안 찾기 | 데모 전체 | 사람·단계로 찾아 결과 → 이벤트 원문 |
| Construction 단위 실행 | 실제 기록 형식을 줄인 고정 시험 입력(UNIT_STARTED·UNIT_COMPLETED, 작업 뒤에 찍힌 코드 생성 단위 사건, UNIT_STARTED보다 먼저 기록된 PLAN_APPROVAL_RECORDED, Autonomous 단위 끝 승인) | 코드 생성 경과 = 앞 단계 끝 → UNIT_COMPLETED, 자동 승인은 세지 않음, 이중 집계 없음 |
| 글로 직접 쓴 답 | 고정 시험 입력(DECISION_RECORDED Q1 → QUESTION_ANSWERED만) | a 점 하나, questionText = Q1 |
| 질문별 답 + 요약 | 고정 시험 입력(DECISION_RECORDED → QUESTION_REPLIED 3개 → QUESTION_ANSWERED) | a 점 셋 + 답변 기록 한 줄 |
| 실제 지적 처리 형식 | 고정 시험 입력(status 원문 넷) + 데모 형식(disposition·note) | D 점 하나 'D n', 상태 글자 |
| 같은 초 여러 사건 | 고정 시험 입력(같은 초 QUESTION_REPLIED 4개, 순번 #9·#10) | 기록 순서대로 |

고정 시험 입력은 이 저장소의 실제 감사 기록 형식을 줄여 지어낸 값으로 만든다(실제 내용은 옮기지 않음, project.md 금지 규칙). AC2.12.1 입력 순서: DECISION_RECORDED 07:40 → QUESTION_REPLIED 08:50 → STAGE_AWAITING_APPROVAL 08:50 → GATE_APPROVED 09:45(07:40→08:50 = 1.17h, 08:50→09:45 = 0.92h, 라벨 '경과 2.1h (대기 0.9h)'). 데모 워크스페이스에는 Construction 기록이 없으므로 유닛 수·코드 변경 수는 '정보 없음'으로 보인다(U7 시연 데이터에서 다시 본다).

## 7. 엔터티 관계 (entities.md에서 옮긴 보기)

```mermaid
erDiagram
  StageRun ||--o{ DecisionEvent : "이벤트"
  StageRun ||--o{ Segment : "구간"
  DecisionEvent }o--o| CloneAttribution : "결정자"
```

<!-- Text fallback: 단계 실행은 의사결정 이벤트와 구간을 갖고, 이벤트의 결정자는 U3 클론 연결 결과다. -->

## 8. 규칙 요약 (rules.md에서 옮긴 보기)

- **이벤트(BR26)**: 질문별 답(QUESTION_REPLIED)을 답변으로, 승인 화면 답은 승인에 합쳐 한 번만, QUESTION_ANSWERED는 같은 질문의 QUESTION_REPLIED가 없으면 답, 있으면 답변 기록 한 줄. 자동 승인은 세지 않음. 단계·단위는 U4가 다시 계산. 지적 처리는 기록 원문 상태로 승인마다 하나. 선택지는 JSON 먼저 쉼표 다음. 원문 그대로. 결정자는 U3.
- **단계 실행(BR27)**: 일반 단계는 시작마다 실행, Construction은 단계 × 단위(늦게 찍힌 단위 사건 보정, 겹쳐 세지 않음). 상태 파일 순서와 표식.
- **시간(BR28)**: 실선 = 질문 받음(또는 시작) → 답, 점선 = 대기 → 결정. 인텐트 합은 완료 실행만. UTC, 소수 첫째.
- **그래프(BR29)**: 사람·미확인·AI 레인, 8명 + 기타, 점 모양·글자, 변경 요청 연결선, 키보드, 표.
- **화면(BR30~BR33)**: 타임라인·단계 거르기, 피드 펼치기, 꾸민 마크다운 산출물, 찾기, 사람·AI 따로 센 숫자.
- **기록 읽기(BR34)**: UNIT_*·PLAN_APPROVAL_RECORDED.

## 9. 오류와 가장자리 경우

| 경우 | 동작 | 규칙 |
|---|---|---|
| 감사 기록이 없는 인텐트 | 타임라인은 상태 파일로, 시간 '시간 정보 없음', 그래프 '아직 기록된 의사결정이 없습니다' | BR27.3, BR29.1 |
| 같은 단계를 다시 시작(되돌아옴) | 실행 둘, 둘 다 타임라인 줄 안에 | BR27.1 |
| 대기 중 변경 요청 후 다시 대기 → 승인 | 대기 구간 둘, 둘 다 점선 | BR27.1, BR28.2 |
| 승인 화면 답과 승인이 둘 다 기록됨 | 승인 하나로, 질문 원문은 승인 펼치기에 | BR26.2 |
| Options가 쉼표 문자열이고 선택지에 쉼표가 있음 | 빈 항목이 생기면 한 덩어리 | BR26.4 |
| 지적 처리 JSON이 깨짐 | D 점 없음, 승인 펼치기에 원문 | BR26.1 |
| 결정자 미확인 | '미확인' 레인, 누르면 매핑표 | BR29.1 |
| 참여자 10명 | 8명 + '기타 2명', 누르면 10개 | BR29.1 |
| 답 원문에 `<script>` | 글자 그대로 | BR26.5, BR30.2 |
| 마크다운에 HTML·javascript: 링크·이미지 | HTML은 글자, 링크는 http(s)만, 이미지는 대체 글자 | BR31.2 |
| 목록에 없는 경로로 열기 | 404 | BR31.2 |
| 단위 사건이 없는 옛 기록 | Construction 단계는 단계 전체 실행 하나 | BR27.2, BR34.1 |
| 진행 중인 단계 | 경과는 now까지, 인텐트 합에는 넣지 않음, '진행 중' 글자·아이콘 | BR28.3, BR28.4, AC3.1.2 |
| 단위 사건이 작업 뒤에 찍힘 | 시작을 같은 단위의 앞 실행 끝으로 | BR27.2 |
| 자동 진행의 단위 끝 승인 | 회색 테두리 A, 세지 않음, 대기 없음 | BR26.1, BR27.2 |
| 글로 쓴 답(QUESTION_REPLIED 없음) | QUESTION_ANSWERED가 답 a | BR26.8 |
| 한 승인에 지적 처리 수십 건 | D 점 하나 'D n', 펼치면 목록 | BR26.9 |
| 클론 시계가 어긋나 끝이 시작보다 이름 | 그 구간 0 | BR28.5 |
| source-manifest.json이 없음 | 코드 변경 수 '정보 없음' | BR31.1 |

## 10. 다른 단위와의 연결

- **U2**: 스냅샷(`auditEntries`, `stageOutputs`, `state`)을 읽는다. record-reader를 BR34.1~BR34.3으로 넓힌다(읽는 사건, 상태 파일 Stage Progress, source-manifest writes 수). U2 코드를 이 단위가 고친다.
- **U3**: C11(`resolveClone`, `listIntents`, `intentContext`)로 결정자·범위를 묻는다. C13 숫자 자리를 채운다. 미확인 레인은 U3 사람 화면으로 간다.
- **U5**: 인텐트 상세 요약 줄의 비용 자리, 타임라인 단계 줄의 비용 칸(있으면).
- **U8**: `src/shared/time-rules/`를 가져다 기간 요약을 계산한다(의존 방향 U8 → U4).
- **U7**: 시연 이야기가 이 단위의 그래프·찾기를 쓴다.

## Assumptions & Open Questions

None.
