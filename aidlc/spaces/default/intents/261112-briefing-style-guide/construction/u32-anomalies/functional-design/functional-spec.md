# 기능 명세 — U32 u32-anomalies

> 입력:
> - `inception/units-generation/unit-of-work.md`(U32), `unit-of-work-story-map.md`
> - `inception/user-stories/stories.md` — 이 단위가 구현하는 스토리는 **US1.1~US1.5**(AC1.1.1~AC1.5.3)다
> - `inception/requirements-analysis/requirements.md`(FR1.1~FR1.6, FR7.4)
> - `inception/domain-design/components.md`(AnomalyDetector, AnomalyApiReader, BriefingScreens)
> - `inception/contract-design/contract-summary.md`(C48, C59, C60, C63)
> - `inception/refined-mockups/interaction-spec.md`(AnomalyList)
> - `functional-design-questions.md`(Q1~Q4 모두 A), `entities.md`, `rules.md`(BR321~BR327)
> - U30 공용 헬퍼(`withStableSnapshot`, `useResource`, `LazyPlace`)

## 1. 흐름 — 특이점 조회 한 번

1. 웹이 `GET /api/v1/anomalies?spaceKey=…`(또는 intentKey, 또는 둘 다 없음)를 부른다.
2. 서버는 범위 매개변수를 검사한다. 둘 다 있으면 400이고, 모르는 키면 404다.
3. 서버는 `withStableSnapshot(attempt, { exhausted: () => new HttpError(409, 'READ_IN_PROGRESS') })` 안에서 한 시도를 한다.
   1. 스냅샷 id를 읽는다.
   2. 문에서 재료를 모은다(아래 표).
   3. 모든 재료의 스냅샷 id가 같은지 비교하고, 다르면 RETRY다.
   4. 같으면 await 없이 `AnomalyInput`을 만들고 순수 판정 `detectAnomalies(input)`을 부른다. 조직 전체 목록이 나온다.
4. 범위로 거르고(BR322.2), readState를 정하고(BR322.3), C48 모양으로 답한다.
5. 같은 스냅샷 id와 기준 시각에 대한 조직 목록은 메모리에 하나만 둔다. 새 스냅샷이 오면 지운다. 기존 분석 경로와 같은 방식이고, 크기와 측정은 NFR 단계가 정한다.

| 재료 | 문 (C63) | 쓰는 값 |
|---|---|---|
| 인텐트·스페이스 목록, status, 라벨 | U3 `DirectoryQuery.listIntents()`·계층 | 진행 중 인텐트(BR322.1 — 상태 묶음 in-flight·other), spaceKey |
| 실행·대기·승인 대기 | U4 `DecisionIndex.view()`의 `scopeRuns()`·`timeline(key).checklist` | `StageRun.startedAt/completedAt/outcome/waitIntervals/awaitingApprovalAt`. 승인 대기는 체크리스트 `?` 또는 run outcome `awaiting-approval` |
| R·승인·지적 | U4 `scopeEvents()` | letter R의 단계별 수, 사람 A의 `personBasis`(`unresolved` = 실명 없음), 승인 이벤트의 `findingDispositions`·`dispositionsRaw`(시각·eventId 순) |
| 비용 | U5 `CostLedger.intentCosts(keys)` | `cents`(null = 비용 정보 없음), `hasUnpriced`(true면 판정 제외 — BR321.4) |
| 추적 | U9 `TraceIndex.list()` | `traceState`(none·not-yet이면 "추적 없음" — `brokenCount` 0을 쓰지 않음), `brokenCount` |
| 결정 필요 행 | 스냅샷 `SpaceRecord.decisionRows`(C60, 이 단위가 record-reader에 더함) | DecisionRow(행 키는 제목 기반 — BR329.1) |
| 읽기 상태 | 스냅샷 출처 요약(`sources[].status`)·읽기 문제(`issues`) | 범위별 결정표(BR322.3) |
| 기준 시각 | 스냅샷 `readAt`(실제), `demo/demo-guide.json` `anomalyAsOf`(샘플, 이 단위가 더함 — BR328.1) | asOf(BR323.1, 시간 종류만 고정) |

필요한 값은 모두 이미 문에 있다(실측 확인). 문 쪽에 더할 함수는 없다. 다만 record-reader에 결정 필요 행 읽기를 더한다(C60). U6 거버넌스는 쓰지 않는다.

## 2. 판정 함수 (순수)

```
// illustrative (interface level)
detectAnomalies(input: AnomalyInput): Anomaly[]        // sorted (BR323.3)
filterScope(all: Anomaly[], scope: ScopeRef, index: ScopeIndex): Anomaly[]
```

- 파일은 `src/server/u11-briefing/anomalies/detect.ts`다. 시계·파일·네트워크 가져오기가 없다. PATH_TARGETS 95%, 소유 u32-anomalies(AC1.5.2·AC1.5.3).
- 종류마다 작은 함수 하나가 있다(BR321.1~321.9). 임계값과 심각도 경계는 한 상수 표 `ANOMALY_RULES`에 둔다(Q2 A).
- 겹침은 BR324.1이 한 곳에서 막는다.
  - 열린 실행은 승인 대기면 결정 대기, 아니면 오래 머묾이다.
  - 끝난 실행만 긴 사람 대기가 된다.
  - 겹침 시험 사례는 (a)(b)(c) 셋이다.
- 판정 결과에 같은 id가 둘이면 함수가 오류를 던진다. 이것은 유일성 불변식이다(BR323.2). 대상 키와 행 키 모양은 BR329.1에 있다.

## 3. 상태 — 결정 필요 행 읽기 (record-reader)

| 지금 | 사건 | 다음 | 동작 |
|---|---|---|---|
| — | 파일 없음 | 빈 목록 | 문제 아님 |
| — | stat > 64 KiB | 빈 목록 + 읽기 문제 too-large | 그 파일만 건너뜀(AC1.4.4) |
| — | 읽음 | 행 목록 | 표 줄만, 첫 칸만, "결정 필요" 행만(BR325.2) |
| — | 읽기 오류(권한 등) | 빈 목록 + 읽기 문제 | 다른 기록은 그대로 |

## 4. 화면 흐름

1. 자리 셋(C59)은 web-u3·u4가 자리 id로 등록만 받는다. 자리 주인은 `u11-briefing`을 가져오지 않는다(ADR-007, ESLint 경계).
2. `u11-briefing`의 등록 파일이 자리 셋에 `LazyPlace`로 감싼 부품을 건다. 청크 이름은 `anomalies`다.
3. 부품은 `useResource('anomalies:' + scope 키, load)`로 C48을 부른다(U30). 실패하면 자리 안에 문구와 [다시 시도]가 보이고, 셸 알림으로 가지 않는다.
4. 팀 상세와 요약 탭은 `AnomalyList`(5줄 + 모두 보기)와 켜는 방법 링크를 보인다(BR326.1·326.2). 대시보드는 `AnomalyCount`다.

| 상태 | 팀 상세·요약 탭 | 대시보드 |
|---|---|---|
| 불러오는 중 | 정지한 회색 줄 3개(U37 — 움직임 없음) | "특이점 …" |
| 1건 이상 | 줄 5개 + "모두 보기(n)" + 켜는 링크 | "특이점 n건 · 높음 k" |
| 0건 | 빈 상태 부품의 긍정 톤 "특이점 없음"(기호는 부품의 aria-hidden 장식) + 켜는 링크 | "특이점 0건" |
| 일부 읽지 못함 | 맨 위 "일부 출처를 읽지 못함 — 읽기 문제 보기 >" + 목록 | "특이점 n건 · 일부 읽지 못함" |
| 읽지 못함 | "특이점을 읽지 못함" + [다시 시도] | "특이점 — 읽지 못함" |
| 요청 실패 | 문구 + [다시 시도] | 문구 + [다시 시도] |

## 5. 엔티티 관계 (entities.md에서 끌어낸 그림)

```mermaid
erDiagram
  AnomalyInput ||--o{ IntentFacts : owns
  AnomalyInput ||--o{ SpaceFacts : owns
  SpaceFacts ||--o{ IntentFacts : contains
  IntentFacts ||--o{ RunFacts : owns
  SpaceFacts ||--o{ DecisionRow : owns
  AnomalyList ||--o{ Anomaly : owns
```

<!-- Text fallback: AnomalyInput은 IntentFacts와 SpaceFacts를 가진다. 스페이스 하나에 인텐트 여럿이 있다. 인텐트는 실행(RunFacts)을, 스페이스는 결정 필요 행(DecisionRow)을 가진다. AnomalyList는 Anomaly 여럿을 담는다. -->

## 6. 규칙 요약 (rules.md에서 끌어냄)

- 판정: BR321.1(체류 3일/7일), BR321.2(닫힌 대기 24시간/72시간), BR321.3(R 2/3), BR321.4(비용 2배/4배, 비용 있는 인텐트 3개 이상), BR321.5(추적 1/10), BR321.6(실명 없는 승인), BR321.7(처리 안 된 지적), BR321.8(승인 대기 24시간/72시간), BR321.9(결정 필요 행).
- 범위: BR322.1(진행 중만), BR322.2(조직 = 스페이스 합), BR322.3(0건 ≠ 읽지 못함).
- 결정성: BR323.1(기준 시각 입력), BR323.2(id), BR323.3(정렬).
- 겹침: BR324.1.
- 읽기: BR325.1(64 KiB), BR325.2(행 제목·위치만).
- 화면: BR326.1~326.3. API: BR327.1~327.2.
- 데모: BR328.1(고정 시각, 데모 deferred-backlog). 키: BR329.1.

> 이 판은 자문 검토(NOT-READY) 뒤에 고친 판이다(Guard Policy off). 고친 내용은 rules.md 머리말에 적었다.

## 7. 오류와 경계 조건

- **임계값 바로 아래.** 다음은 나오지 않는다(AC1.1.2): 열린 실행 체류 2.99일, 끝난 실행의 닫힌 대기 23.99시간, R 1번, 비용 1.99배(정수 비교 `costCents < 2 × median`), 끊김 0. 경계 값(3.00일 등)은 포함한다(≥). 비교는 원값으로 하고 반올림은 출력에서만 한다(BR323.3). **열린 승인 대기는 시간과 상관없이 늘 나온다**(low부터, BR321.8). 그래서 결정 대기에는 "바로 아래" 사례가 없다. 대신 "승인 대기가 아닌 열린 실행은 결정 대기가 아니다"를 시험한다.
- **비용 정보 없음.** 다른 하니스이거나 비용 기록이 없는 인텐트는 중앙값 계산과 판정에서 뺀다. 0으로 보지 않는다.
- **스페이스에 비용 있는 인텐트가 3개 미만**이면 비용 판정을 하지 않는다. 지금 샘플에서는 이 저장소 스페이스만 해당한다.
- **기준 시각보다 뒤의 기록.** 이 저장소 자신의 진행 중 기록이 여기에 든다. 체류·대기는 0으로 자른다.
- **샘플 모드의 고정 시각이 잘못됨**(없음·날짜 아님)이면 스냅샷 readAt을 쓰고 서버 로그에 이름만 남긴다.
- **완료 인텐트에 남은 열린 실행**(직전 인텐트 U29 등)은 BR322.1로 빠진다.
- **같은 단계에 R과 체류가 함께 있으면** 두 줄이다. 서로 다른 사실이기 때문이다. 같은 열린 시간만 한 번 센다.
- **사람 이름**은 응답에 없다. 승인·지적 특이점은 인텐트 대상이고, 근거는 수만 있다.
  - 다만 결정 대기(미룬 항목)의 라벨은 deferred-backlog 행 제목, 곧 기록 원문이다. 이 API는 로컬 화면에만 가므로 보여도 된다.
  - 바깥으로 나가는 사실 묶음(U33)은 이 라벨을 싣지 않고 종류와 개수만 싣는다(rules.md "뒤 단위에 넘기는 제한").
- **기준 시각 고정의 범위.** 고정되는 것은 시간 종류(체류·대기·결정 대기의 시간)뿐이다. R·승인·지적·비용·추적은 asOf 뒤의 기록도 센다.
  - 그래서 늘어나는 기록(이 저장소 자신, demo:self)의 수는 시간이 가며 바뀔 수 있다.
  - e2e는 데모 워크스페이스(고정 기록)에 대해서만 수를 단언한다(BR323.1).
- **샘플 모드에서 실제로 보이는 종류.** 고정 시각과 진행 중 인텐트만 계산한다는 규칙(Q3 A)에서, 데모에는 결정 대기(승인 게이트 1, 미룬 항목 — 데모 파일과 demo:self 2), 오래 머문 단계, 추적 끊김, 실명 없는 승인이 보인다.
  - 긴 사람 대기, 반복 R, 비용, 처리 안 된 지적은 데모에서 0건이다. 이 저장소의 해당 사례가 모두 완료 인텐트에 있기 때문이다. 질문 파일의 "종류마다 한두 건"은 이 점에서 고친다.
  - 여덟 종류 모두는 단위 시험의 고정 입력으로 확인한다(AC1.1.1).
- **데모 파일이 다른 화면에 주는 영향.** 데모 deferred-backlog 파일(BR328.1)을 다른 읽기(예: U6 스페이스 문서 목록)가 문서로 셀 수 있다. 그 경우 기존 데모 수치의 기대값을 이유와 함께 고친다. 코드 생성 첫머리에 확인한다.
- **projectKey에 절대 경로가 든 샌드박스 키**도 id·링크에서 그대로 쓴다. 링크는 encodeURIComponent로 만든다. 이 API는 로컬 화면에만 가고 바깥으로 나가지 않는다.

## Assumptions & Open Questions

- [assumption] `stale`은 이번에 늘 `false`다. U31(C57)이 출처 오래됨을 더할 때 채운다.
- [assumption] 메모리의 조직 목록 하나는 스냅샷 id와 기준 시각으로 키를 둔다. 크기 상한과 cold/warm 측정(NFR1: 2,000 인텐트 cold 1,000ms·warm 300ms)은 NFR 단계가 정한다.
- [assumption] 켜는 방법 링크의 대상 `/settings#briefing`은 U35가 만든다. 그 전에는 설정 화면 맨 위로 간다.
- [assumption] AC1.3.2(꺼짐일 때 가짜 클라이언트 호출 0)는 U33이 확인한다(단위 검토 R-02). 이 단위에는 클라이언트가 아직 없다.
