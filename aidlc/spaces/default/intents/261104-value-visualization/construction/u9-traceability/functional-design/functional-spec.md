# 기능 명세 — U9 요구사항 추적

> 입력: `inception/units-generation/{unit-of-work.md(U9), unit-of-work-story-map.md(US1.1~US1.5, US5.1 일부)}`, `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`(FR1), `inception/domain-design/{components.md, decisions.md}`, `inception/contract-design/contract-summary.md`(C15~C18, C25~C27), `inception/refined-mockups/`(mockups.md 2.5·3절, interaction-spec.md), 이 단계의 `functional-design-questions.md`(Q1 A, Q2 A), `entities.md`, `rules.md`(BR90.1~BR94.2).
>
> 이 단위가 구현하는 스토리: `inception/user-stories/stories.md`의 US1.1(검증 커버리지 게이지), US1.2(추적 트리 펼치기), US1.3(끊김·미룸·해당 없음 구분), US1.4(인텐트별 추적 목록), US1.5(샘플 추적 데이터), 그리고 US5.1의 추적 요약 줄(AC5.1.2 일부).

## 1. 흐름

### 1.1 추적 탭 열기

1. 인텐트 상세 `?tab=trace`(U11 탭 틀, C27). 탭은 `intent.detail.trace` 자리를 채우는 단위(U9)가 있을 때만 있다.
2. 자리 부품 TraceTab이 `GET /intents/:key/trace`(C15)를 부른다.
3. 서버: 지금 스냅샷 슬롯에서 그 인텐트 사슬을 찾고, 없으면 RecordReader.readIntentTrace로 읽어 사슬을 만든다(BR90~BR91, BR92.1).
4. 응답: 게이지 셋, 상태별 수, 읽기 문제(처음 200), roots(상위 줄 + 바로 아래 한 층).
5. 화면: hasTrace false면 "추적 정보 없음". 아니면 게이지 → 배지 줄 → (읽기 문제 상자) → 트리(모두 접힘).

### 1.2 트리 펼치기

1. 줄 펼치기(클릭·Enter·Space·→): C15에서 받은 children이 있으면 바로, 없으면 `GET /trace/nodes?path=…`(C16).
2. 자식이 200개를 넘으면 처음 100개 + [더 보기]. [더 보기]는 `offset=nextOffset`으로 100개씩.
3. 스냅샷이 바뀌면 C15를 다시 부르고 펼쳐 둔 nodePath를 다시 펼친다. 404 난 줄만 접는다.

### 1.3 메뉴 "추적"

1. `/trace` 라우트, 메뉴 "추적". `GET /trace/intents`(C17) 한 번.
2. 표 50줄씩 쪽 나누기(서버 순서: 끊김 많은 순, 이름순).
3. 줄을 누르면 `/intents/<key>?tab=trace`.

### 1.4 요약 탭 추적 요약

요약 탭의 `intent.detail.traceSummary` 자리가 C15를 부르고(같은 응답) 한 줄 글자 + [추적 탭에서 보기]. 없으면 "추적 정보 없음".

## 2. 상태 전이

### 2.1 인텐트 사슬 (서버 캐시)

| 상태 | 들어가는 때 | 다음 |
|---|---|---|
| 없음 | 슬롯이 새로 생김 | 읽는 중(첫 요청) |
| 읽는 중 | 첫 요청이 readIntentTrace를 부름 — 같은 인텐트의 다른 요청은 같은 약속을 기다림 | 만들어짐, 끊김(스냅샷 바뀜 → AbortError → 버림) |
| 만들어짐 | 사슬 완성 | 버림(스냅샷 바뀜) |

### 2.2 트리 줄 (화면)

접힘 → 불러오는 중(C16 요청) → 펼침 → 접힘. 불러오기 실패면 그 줄 아래 "불러오지 못함" + [다시 시도], 다른 줄은 그대로. [더 보기]는 펼침 상태 안에서 받은 수만 늘린다.

### 2.3 고리 상태

linked · partial · broken · deferred · not-applicable · cannot-judge · in-progress · unknown · unit-not-found(사슬), met · not-met · unverified · not-applicable · unknown(판정). 계산은 BR91.1~BR91.8.

## 3. 엔티티 관계

`entities.md`의 YAML이 원본이다. 아래는 읽기용으로 옮긴 그림이다.

```mermaid
erDiagram
  IntentTraceRecords ||--o{ TraceRecordFile : files
  IntentTraceRecords ||--o{ VerificationMatrixRow : "matrix rows"
  IntentTraceRecords ||--o{ ReadIssue : issues
  TraceChain ||--|{ TraceNode : roots
  TraceNode ||--o{ TraceNode : children
  TraceChain ||--|{ CoverageGauge : "3 gauges"
  TraceListRow }o--|| TraceChain : "summary of"
```

글로 보기: 읽기 결과(파일·판정 줄·읽기 문제)에서 인텐트 사슬 하나를 만들고, 사슬은 줄 나무와 게이지 셋을 갖는다. 목록 한 줄은 그 사슬의 요약이다.

## 4. 규칙 요약

`rules.md`의 YAML이 원본이다. BR90.1~90.4 읽기(경로·안전·해석), BR91.1~91.10 사슬(단계 상태, 고리 상태, 고리별 잇기, 합치기, 게이지, nodePath), BR92.1~92.3 서비스(캐시, 입력, 목록), BR93.1~93.4 화면(탭, 트리, 요약 줄, 목록), BR94.1~94.2 샘플 데이터·미룬 항목.

## 5. 다른 단위와 닿는 곳

| 어디 | 무엇 | 계약 |
|---|---|---|
| RecordReader `index.ts` | `readIntentTrace` + `IntentTraceRecords.unitFolders`(더하는 필드), ReadIssueReason에 too-large·invalid-json·matrix-row-shape·too-many-files(UNREADABLE_REASONS에 더함) | C18 |
| SnapshotStore | 인텐트 기록 위치(sourceId, workspaceRoot, intentDirRelative)와 stageChecklist 읽기만 | 지난 |
| DirectoryQuery(U3 directory.ts) | 조직·프로젝트·팀 이름(목록) | C11 |
| 새 서버 폴더 `src/server/u9-traceability/` | TraceIndex, 경로 셋 | C15~C17 |
| 숫자 자리(U3 slots.tsx) | `intent.detail.trace`·`intent.detail.traceSummary` 채움(SLOT_OWNERS는 이미 u9) | C26 |
| U11 탭 틀 | 추적 탭은 자리가 채워지면 생김(이미 구현) | C27 |
| VisualKit(U10) | TraceGauge, StatusBadge, 공통 색 trace.*·verdict.* | C25 |
| 샘플 데이터 | `demo/workspaces/` 세 인텐트의 trace 파일(감사 기록은 그대로) | — |

## 6. 인수 기준 대응

| AC | 규칙 |
|---|---|
| AC1.1.1 | BR91.8, BR93.1 |
| AC1.1.2 | BR91.7 |
| AC1.1.3 | BR91.7, BR93.1 |
| AC1.1.4 | BR91.7, BR91.6 |
| AC1.1.5 | BR91.7, BR91.1 |
| AC1.1.6 | BR90.4 |
| AC1.2.1 | BR93.2 |
| AC1.2.2 | BR91.3, BR91.4 |
| AC1.2.3 | BR91.10, BR93.2 |
| AC1.2.4 | BR93.2 |
| AC1.2.5 | BR91.10, BR93.2 |
| AC1.2.6 | BR91.3 |
| AC1.2.7 | BR91.4 |
| AC1.2.8 | BR91.4 |
| AC1.2.9 | BR91.5 |
| AC1.3.1 | BR91.1 |
| AC1.3.2 | BR91.1, BR91.7 |
| AC1.3.3 | BR91.1 |
| AC1.3.4 | BR91.9, BR93.1 |
| AC1.3.5 | BR91.2, BR91.5 |
| AC1.3.6 | BR91.2, BR91.5, BR93.1 |
| AC1.3.7 | BR91.1 |
| AC1.3.8 | BR90.3, BR90.2 |
| AC1.4.1 | BR92.3, BR93.4 |
| AC1.4.2 | BR93.4 |
| AC1.4.3 | BR92.1(값은 NFR 설계) |
| AC1.5.1 | BR94.1 |
| AC1.5.2 | BR94.1 |
| AC1.5.3 | BR94.2 |
| AC5.1.2(추적 요약 줄) | BR93.3 |

## Assumptions & Open Questions

- [assumption] Q1의 선택지는 대표 인텐트로 checkout-redesign을 적었지만, 그 인텐트는 샘플에서 아직 Inception(단위 나누기 전)이라 파일까지 이어진 사슬을 만들 수 없다. 그래서 "끝까지 이어진 + 끊긴 + 미룸·해당 없음" 인텐트는 끝난 인텐트 orders `260902-order-history-export`로 둔다(선택지 A의 "서로 다른 수준 셋"은 그대로). checkout-redesign은 시연 장면 3·4·6 그대로이고 추적 기록은 없다.
- [assumption] AC의 목록은 stories.md를 읽지 않고 단위별 functional-design·code-generation 기록에 나온 AC ID로 만든다(FR1.1이 읽는 파일 목록에 stories.md가 없음). 그래서 어느 단위 기록에도 나오지 않은 AC는 트리에 없고, 그 스토리의 단위 functional-design이 끝났으면 스토리 아래 "끊김" 한 줄로 드러난다(BR91.4).
- [assumption] 알려진 한계: 어떤 스토리의 AC가 단위 기록에 일부만 빠지면(하나라도 있으면) 빠진 AC는 기록만으로 알 수 없어 트리에 없고 게이지는 그만큼 높게 나온다. 지난 인텐트 `261029`에서는 stories.md의 AC 109개와 단위 기능 설계의 AC 합집합 109개가 같았다(리뷰 확인). 추적 탭의 도움말 문구(트리 머리 툴팁)에 "인수 기준은 단위 기록에 나온 것만 보입니다"를 적는다.
- [assumption] 시안 2.5.3의 "FRd ✕"는 게이지 판정(연결 안 됨 — 끊김)을 그린 것이고, 트리 줄은 이어진 하위가 하나 있어 "◐ 일부 1/2"로 보인다(BR91.7 — 시안 2.5.1의 FR3 "◐ 일부 1/3"과 같은 규칙).
- [assumption] 샘플 인텐트의 상태 파일에는 domain-design·units-generation 줄이 없다. 상태 파일을 바꾸면 다른 화면 숫자가 바뀌므로 바꾸지 않고, "진행 기록은 있는데 줄이 없으면 이 계획에 없는 단계"로 읽는다(BR91.1, BR94.1).
- [assumption] 단계 진행 기록은 단계 단위라, 단위별 단계(예: 한 단위의 code-generation)의 진행 여부는 "그 단위의 그 단계 파일이 있는가"로 먼저 보고, 없을 때만 체크리스트 줄을 본다(BR91.1).
- [assumption] 사슬 캐시에 둘 인텐트 수, 목록 첫 요청 2초를 지키는 방식(미리 만들기 대 첫 요청 때 만들기), 인텐트 하나의 총 읽기 바이트·시간 한도는 NFR 설계에서 측정과 함께 정한다(C15·C17·C18 열린 질문).
