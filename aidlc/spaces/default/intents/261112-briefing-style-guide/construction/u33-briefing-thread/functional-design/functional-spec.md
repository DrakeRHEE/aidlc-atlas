# 기능 명세 — U33 u33-briefing-thread

> 입력:
> - `inception/units-generation/unit-of-work.md`(U33), `unit-of-work-story-map.md`
> - `inception/user-stories/stories.md` — 이 단위가 구현하는 스토리는 **US2.1·US3.1·US3.2·US3.3·US3.4·US4.6**(AC2.1.1~AC4.6.4)이다
> - `inception/requirements-analysis/requirements.md`(FR2.1·FR2.5, FR3.1~FR3.5·FR3.7, FR4.8), `inception/domain-design/{components,decisions}.md`(ADR-004~006), `inception/contract-design/contract-summary.md`(C50·C52·C54·C55·C56)
> - `functional-design-questions.md`(Q1~Q4 모두 A), `entities.md`, `rules.md`(BR331~BR339), `frontend-components.md`
> - 지금 코드 조사(3절)

## 1. 범위

- 특이점 위에서 브리핑 흐름을 가짜 클라이언트로 처음부터 끝까지 잇는다. 흐름은 사실 묶음 → 생성 요청(POST) → 응답 검증 → 캐시 → 브리핑 카드다.
- 이 단위가 만드는 것:
  - 순수 사실 묶음(FactPackBuilder)
  - 순수 응답 검증(BriefingVerifier, 숫자 뽑기 포함)
  - 모델 포트와 가짜 구현(BedrockGateway의 포트 부분)
  - BriefingService(조회·생성·합치기·캐시)
  - 경로 둘(GET·POST /api/v1/briefings)
  - 브리핑 카드(BriefingScreens 기본)
  - 앱 데이터 폴더의 `briefings/` 캐시(app-settings)
- 이 단위가 만들지 않는 것:
  - 허용 목록·정리·가명·오래됨(U34)
  - 실제 Bedrock 클라이언트·추정 비용·로그(U35)
  - 켜짐·동의·미리보기·횟수·토큰 상한·샘플 고정 브리핑·카드 세부 규격(U36)
  - 조직 범위(U44)
- 실행 중인 앱에서는 U33 동안 브리핑이 꺼져 있다(Q3 A). e2e만 시험 전용 환경 변수로 가짜를 켠다(BR337.2).

## 2. 요청서와 다른 점

- 캐시 키에 snapshotId를 넣지 않는다(ADR-005, BR336.1). 요청서는 "snapshotId + 사실 묶음 해시"였다. 5분 자동 다시 읽기는 내용이 같아도 snapshotId를 새로 만들어 통과 조건(AC3.4.2)을 깨므로 뺐다. 내용은 사실 묶음 해시가 덮는다.
- 그 통과 조건을 지키려고 시간에 따라 자라는 값을 정시로 내린 기준 시각(asOfHour)에서 다시 계산한다(BR331.4, Q5 A). 특이점 판정도 그 시각으로 한다. 그래서 같은 정시 안의 다시 읽기에서는 묶음이 같고, 정시를 넘으면 경과가 1시간 늘어 묶음이 바뀐다. AC3.4.2의 "내용은 같고"는 "같은 정시 안"으로 읽는다(스토리에 변경 메모).
- 계약 C50은 off를 실제 모드에만 두었지만, U36이 샘플 고정 브리핑을 더하기 전까지는 샘플 모드도 off다(BR335.2, Q3 A, C50 변경 메모).
- 계약 C56이 FD에 맡긴 값을 정했다. 판정 넷(Q1 A), 문장 1~200자, 근거 1~6개, 특이점 설명 0~5, 다음 결정 0~3이다. 안건은 C56·AC3.1.1 그대로 3~5다(C56 변경 메모).
- AC3.2.2가 FD에 맡긴 숫자 추출 규칙을 정했다(BR333.2, 4.6절 표). 스토리에 그 표를 가리키는 변경 메모를 남겼다.
- U32 `AnomalyService`에 기준 시각을 넘기는 선택 인자 하나를 더한다(BR331.4). 지금 부르는 곳의 동작은 그대로다.

## 3. 지금 코드 (조사 결과)

| 재료 | 지금 값과 위치 | 범위 | 스냅샷 헬퍼 |
|---|---|---|---|
| 인텐트 상태·지금 단계 | U3 `DirectoryQuery.listIntents` → `IntentSummary.status`·`currentStage`, `toStatusGroup` | 인텐트 | U3 캐시가 씀 |
| 단계 진행 | U3 `intentProgressRows(snapshot, keys)` → `doneStages`·`totalStages` | 인텐트 | (순수) |
| 경과·대기·결정 | U4 `DecisionIndex.view()` → `aggregate(intentKey)`(`elapsedHours`·`waitHours`·`humanDecisions`·`aiReviews`), `timeline(intentKey).runs`, `scopeEvents(keys)`, 순수 `sumAggregates` | 인텐트, 합 | `view()`가 씀(소진 시 Error) |
| 비용 | U5 `CostLedger.intentCosts(keys)`(정수 센트·`noInfoReason`·`hasUnpriced`), `costSummary({level:'space'})`(`totalCents`) | 인텐트, 스페이스 | `view()` 409 |
| 거버넌스 | U6 `Governance.intentVersion`, 프로젝트 `HarnessVersion.isOlder`, `documents({spaceKey|intentKey})`의 `unresolvedLinks` | 인텐트·프로젝트·스페이스 | `view()` 409 |
| 추적 | U9 `TraceIndex.list()` → `TraceListRow`(`traceState`·`topFr`·`brokenCount`) | 인텐트(스페이스는 U3 키로 거름) | 409 |
| 가치 지표 | U10 `ValueInsights.insights(intentKey|null)` → leverage·scale·assurance | 조직·인텐트(스페이스 없음) | 씀 |
| 특이점 | U11 `AnomalyService.anomalies(scope)` | 조직·스페이스·인텐트 | 씀(409) |
| 사람 값 | `DecisionEvent.displayName`·`personId`(git 이메일)·`personKey`·`reviewer`, 자유 글 `questionText`·`answerText`·`feedback`·`note` | — | 입력 타입에서 받지 않음 |
| 원자 쓰기 | `sections.ts` `writeNow`, `read-cache.ts`(같은 순서를 각자 가짐), `FILE_MODE`, `WriteOps` | — | — |
| 웹 자리 | `src/web/u11-briefing/register.ts`·`boundary.tsx`(`SpaceBriefingPlace`·`IntentBriefingPlace`가 `AnomalySlot`을 지연 로드), 청크 `anomalies` | — | — |
| 경계 | `http/app.ts` `registerGuards`(Host·POST Origin), `HttpError` | — | — |

## 4. 흐름

### 4.1 상태 조회 (GET)

1. 입력을 검사한다(BR338.2, 400). 범위 키(spaceKey 또는 intentKey)와 lang을 읽는다. 모르는 키는 404.
2. 꺼짐이면 `{ state: off, packHash: '', sample }`를 돌려준다(묶음을 만들지 않음).
3. `withStableSnapshot` 안에서 재료를 모은다(3절의 서비스). 기준 시각 asOfHour로 시간 값과 특이점을 계산한다(BR331.4). 마지막 비교 뒤 await 없이 `buildFactPack(inputs)` → 묶음·해시.
4. 상태를 정한다. 같은 (범위, 언어)의 도는 작업이 있으면 키가 달라도 generating(BR335.4), 지금 키의 메모리 실패면 failed, 지금 키의 캐시가 있으면 done(dataChanged false), 같은 범위·언어의 지난 항목이 있으면 done(dataChanged true), 아니면 ready. regenerateAllowed를 채운다(BR335.5).
5. done이면 VerifiedBriefing을 C50 BriefingView로 바꿔 싣는다(가명 되돌리기 자리 — U34).

POST 검사 순서표(BR335.3):

| 순서 | 조건 | 응답 |
|---|---|---|
| 0 | 다른 Origin·Host(앱 훅) | 403 |
| 1 | 본문 검사 실패 | 400 |
| 2 | 모르는 범위 키 | 404 |
| 3 | 꺼짐 | 200 + off |
| 4 | 같은 (범위, 언어)의 도는 작업 있음 | 202 + generating(합류, regenerate여도) |
| 5 | packHash ≠ 지금 해시 | 409 pack-changed |
| 6 | regenerate이고 지금 키의 브리핑이 쓸 수 있음(allDropped 아님) | 409 regenerate-not-needed |
| 7 | regenerate가 아니고 지금 키의 캐시 있음 | 200 + done |
| 8 | 그 밖(새로, 실패 뒤 다시, 모두 버려진 뒤 다시 만들기) | 작업 시작, 202 + generating |

### 4.2 생성 요청 (POST)

```mermaid
sequenceDiagram
  participant W as 화면
  participant R as POST /briefings
  participant S as BriefingService
  participant P as FactPackBuilder
  participant G as 모델 포트(가짜)
  participant V as BriefingVerifier
  participant C as briefings/ 캐시
  W->>R: { scope, lang, packHash }
  R->>S: generate
  S->>P: 재료 → 묶음·해시
  alt 꺼짐
    S-->>W: 200 state off
  else 해시 다름
    S-->>W: 409 pack-changed
  else 캐시 적중
    S-->>W: 200 state done
  else 보냄
    S->>S: 같은 키 작업 있으면 합류, 없으면 시작
    S-->>W: 202 state generating
    S->>G: 고정 지시문 + 묶음 JSON + 출력 스키마 + lang
    G-->>S: 출력 또는 실패 코드
    S->>V: 모양 검사 + 문장 검증
    V-->>S: VerifiedBriefing 또는 invalid-output
    S->>C: 성공이면 저장(실제 모드만 디스크)
  end
  W->>R: GET 1초마다 (generating 동안)
```

<!-- Text fallback: 화면이 범위·언어·묶음 해시로 POST한다. 서비스가 재료로 묶음과 해시를 만든다. 꺼짐이면 200 off, 해시가 다르면 409 pack-changed, 캐시가 있으면 200 done이다. 아니면 같은 키 작업에 합류하거나 새로 시작하고 202 generating을 돌려준다. 작업은 모델 포트(가짜)에 고정 지시문, 묶음 JSON, 출력 스키마, 언어를 넘기고, 출력이나 실패 코드를 받는다. 검증기가 모양과 문장을 검사해 남은 브리핑이나 invalid-output을 돌려주고, 성공이면 캐시에 저장한다(실제 모드만 디스크). 화면은 generating 동안 1초마다 GET으로 다시 조회한다. -->

### 4.3 작업 상태 기계

```mermaid
stateDiagram-v2
  [*] --> ready: 키의 캐시 없음
  ready --> generating: POST
  generating --> done: 출력 검증 통과(문장 일부 또는 모두 버려져도)
  generating --> failed: refusal·timeout·credentials·invalid-output·service-error
  generating --> failed: 감시 시간(timeoutMs + 5초) 지남 → timeout
  generating --> generating: 작업 중 데이터가 바뀜(같은 범위·언어 요청은 합류)
  failed --> generating: 같은 키 POST(다시 시도)
  failed --> ready: 15분 지남(조회 때 정리)
  done --> generating: regenerate(allDropped일 때만)
  done --> done: 사실 하나 바뀜 또는 정시 넘음 → 새 키(지난 항목은 dataChanged로 보임)
```

<!-- Text fallback: 키의 캐시가 없으면 ready다. POST로 generating이 되고, 출력 검증을 통과하면 done(일부나 모두 버려져도), 실패 코드나 감시 시간 초과면 failed다. 작업 중에 데이터가 바뀌어도 같은 범위·언어의 요청은 그 작업에 합류한다. failed는 같은 키 POST로 다시 generating이 되고, 15분이 지나면 조회 때 정리되어 ready가 된다. done에서 regenerate는 모두 버려졌을 때만 generating이 된다. 사실이 바뀌거나 정시를 넘으면 새 키가 되고, 지난 항목은 dataChanged로 보인다. -->

### 4.4 사실 묶음 만들기 (BR331)

1. 입력(재료 서비스의 값)만 받는다. 시계·파일·네트워크를 부르지 않는다. 기준 시각 asOfHour는 입력이다.
2. 범위별 사실을 만든다(BR331.3). 시간 값은 서비스가 asOfHour로 다시 계산해 넘긴 값을 시 단위 정수로 내린다(BR331.4). 특이점은 종류·심각도와 시간이 아닌 증거 값만 싣는다. 라벨은 제어 문자를 빼고 120자로 자른다(BR331.6).
3. 상한을 넘으면 우선순위가 낮은 것부터 뺀다.
4. 정렬하고 f-1부터 id를 붙인다. 키 정렬 JSON의 SHA-256이 해시다(asOf 제외, BR331.5).

### 4.5 응답 검증 (BR332~BR334)

1. 모양 검사: 다섯 필드, 판정 넷, 배열 개수, 문장 길이, 근거 개수·모양. 하나라도 어긋나면 invalid-output(전체).
2. 문장마다: 근거 id가 있고 모두 묶음에 있는지 → 문장 속 숫자를 뽑아 근거 값과 반올림해 맞추기(BR333.2).
3. 남은 문장으로 VerifiedBriefing을 만든다. 문장마다 근거 사실의 { factId, label(사실 이름 글자), value, unit, source }를 함께 담는다. 버린 수, summary null, allDropped를 정한다.

### 4.6 숫자 뽑기 규칙과 표본 (BR333.2 — 이 표가 원본)

순서: 가리기 → 뽑기 → 후보 → 맞추기.

| 단계 | 규칙 |
|---|---|
| 가리기(숫자로 보지 않음) | 묶음의 scope.label·subject.label과 같은 글자 부분(예: 인텐트 라벨 `261112-briefing-style-guide`), 사실 id(f-12), 라틴 글자나 "글자-" 바로 뒤의 숫자(U33, v2, x-3), 날짜(2026-11-15, 11월 15일, 2026년, 11/15), 시각(14:30), 점이 둘 이상인 버전(1.2.3) |
| 뽑기 | 아라비아 숫자(부호·쉼표·소수), 뒤의 % · %p, 단위 글자(시간·h·hours, 일·d·days, 개·건·명·번·곳·단계·회, 배·x, 달러·$), 아라비아 + 만·천(1.2만, "1만 2천"), k(1.2k). 작은 한글 수사는 세는 말 앞에서만, 영어 one~ten은 낱말일 때만. 한자어 수사·범위의 끝은 뽑힌다(지시문이 쓰지 말라고 하고, 쓰면 대개 버려짐). "15일"은 앞에 "N월"이 없으면 기간 |
| 후보 | 근거 값 v마다 v. cents → v/100(달러). ratio → v×100(%). hours → v/24(일). days → v×24(시간) |
| 맞추기 | 절댓값끼리, 문장 숫자의 소수 자릿수로 반올림(0.5는 0에서 먼 쪽). %는 pct와 ratio×100만, %p는 pp만 |

| 근거 값 | 문장 | 결과 |
|---|---|---|
| 12.34 hours | "12.3시간", "12시간" | 남음 |
| 12.34 hours | "13시간" | 버림 |
| 72 hours | "3일", "72시간" | 남음(hours → days) |
| 36 hours | "1.5일" | 남음 |
| 0.4 ratio | "40%" | 남음 |
| 40 pct | "40%", "40" | 남음 |
| 5.2 pp | "5.2%p" | 남음 |
| 5.2 pct | "5.2%p" | 버림(%p는 pp만) |
| −12.5 pct | "12.5% 줄었다", "−12.5%" | 남음(절댓값) |
| 476 cents | "$4.76", "4.76달러", "476" | 남음 |
| 1234 count | "1,234건" | 남음 |
| 12000 count | "1.2만 건", "1만 2천 건", "12k" | 남음 |
| 2 count | "두 번", "two" | 남음 |
| 3 count | "3~5건" | 버림(5가 맞지 않음) |
| 3 count | "세 건" | 남음 |
| (인텐트 라벨 `261112-briefing-style-guide`) | "261112-briefing-style-guide는 …" | 라벨 부분은 숫자 없음 |
| (아무 값) | "U33 단위", "f-12", "v0.4" | 숫자 없음(이름) |
| (아무 값) | "2026-11-15 기준", "11월 15일", "14:30에" | 숫자 없음(날짜·시각) |
| 15 days | "15일째" | 남음(기간) |
| (아무 값) | "1.2.3 판" | 숫자 없음(버전) |

**변경(2026-11-15, U33 코드 검토 Major 2건)**: 위 표에서 고치고 더한 것이다. 원칙은 같다. 문장의 숫자는 근거와 맞아야 하고, 읽을 수 없는 숫자 꼴이 나오면 문장을 버린다(버리는 쪽이 안전하다).

- 가리기에서 `11/15` 꼴(빗금 날짜)을 뺀다. `N/M`은 두 숫자로 뽑아 각각 맞춘다. 지시문에 "날짜는 2026-11-15나 11월 15일 꼴로 쓰고 11/15 꼴은 쓰지 않는다"를 더한다.
- 뽑기 전에 문장을 NFKC로 정규화한다(전각 숫자 → 아라비아 숫자). 그래도 아스키가 아닌 십진 숫자(`\p{Nd}`, 예: ٩)가 남으면 그 문장을 버린다.
- 고유어 수사는 열하나~아흔아홉(열한·열두·스물·스무·서른·마흔·쉰·예순·일흔·여든·아흔 + 하나~아홉)까지 세는 말 앞에서 뽑는다. 한자어 수사는 백·천을 넣어(삼백, 이천오백) 세는 말 앞에서 뽑는다. 세는 말에 `배`를 더한다.
- 영어는 eleven~twenty, thirty~ninety, hundred, dozen(= 12)을 낱말일 때 뽑는다. `one`은 앞에 no·any·some·every·each가 있거나 뒤에 of·another가 오면 숫자로 보지 않는다.
- 아라비아 숫자 뒤 `만`·`천`은 그 뒤에 `큼`(만큼)이나 `천`·`히`(천천히)가 오면 단위로 보지 않는다.

| 근거 값 | 문장 | 결과 |
|---|---|---|
| 3 count, 10 count | "3/10 단계" | 남음 |
| 3 count, 10 count | "7/10 완료" | 버림(7이 맞지 않음) |
| 3 count | "11/15에" | 버림(빗금 날짜는 가리지 않음) |
| 12 count | "열두 개", "a dozen", "twelve" | 남음 |
| 3 count | "스무 개", "삼백 건", "두 배", "eleven items" | 버림 |
| 99 count | "９９ 건" | 남음(NFKC) |
| (아무 값) | "٩٩ 건" | 버림(아스키가 아닌 숫자) |
| 10 count | "10만큼 늘었다" | 남음(만큼은 단위 아님) |
| (아무 값) | "no one is waiting" | 숫자 없음 |

### 4.7 캐시 (BR336)

- 키는 범위 + 언어 + 묶음 해시 + 모델 + 지시문 판. keyId는 여섯 값을 JSON 배열로 직렬화한 글자의 SHA-256 앞 32자다(구분자 충돌 없음).
- 메모리 색인: keyId → 항목, (범위, 언어) → 가장 최근 keyId, (범위, 언어) → 도는 작업.
- 실제 모드: 성공하면 `briefings/<keyId>.json`(0600)에 원자 쓰기(임시 `*.json.tmp-*`). 앱을 켜면 남은 임시 파일을 지우고, 항목 파일을 하나씩 읽어 버전·모양을 검사한 뒤 색인에 올린다(항목은 수 KB라 통째로 읽음). 깨졌거나 버전이 다른 파일은 지우고 로그에 이유 이름만 남긴다. 보관 기간·크기 상한은 NFR Design.
- 샘플 모드(시험 전용 설정): 메모리에만.

## 5. 엔티티 관계 (entities.md에서 끌어냄)

```mermaid
erDiagram
  FactPack ||--|{ Fact : "담음"
  BriefingKey ||--|| FactPack : "packHash"
  BriefingKey ||--o| BriefingCacheEntry : "keyId"
  BriefingKey ||--o| BriefingJob : "keyId"
  BriefingCacheEntry ||--|| VerifiedBriefing : "담음"
  VerifiedBriefing }o--|{ Fact : "근거(factId)"
```

<!-- Text fallback: 사실 묶음은 사실 여러 개를 담는다. 브리핑 키는 묶음 해시 하나를 가리키고, 키마다 캐시 항목과 작업이 0개 또는 1개다. 캐시 항목은 검증된 브리핑 하나를 담고, 검증된 브리핑의 문장은 factId로 사실을 근거로 가리킨다. -->

## 6. 규칙 요약 (rules.md에서 끌어냄)

| 묶음 | 규칙 | 스토리 |
|---|---|---|
| 사실 묶음 | BR331.1~331.7 | US2.1 |
| 출력 모양 | BR332.1·332.2 | US3.1 |
| 문장 검증 | BR333.1~333.4 | US3.2 |
| 결과 | BR334.1~334.3 | US3.3 |
| 생성 흐름 | BR335.1~335.8 | US3.1·US3.4 |
| 캐시 | BR336.1~336.5 | US3.4 |
| 포트 | BR337.1~337.3 | US4.6 |
| 경로 | BR338.1~338.3 | US4.6 |
| 카드 | BR339.1~339.3 | US3.1·US3.3 |

## 7. 화면 상태

| 상태 | 자리에 보이는 것 |
|---|---|
| off | 지금의 특이점 목록(U32) |
| ready | 카드 머리 + [만들기] + "AI 생성" 설명 |
| generating | 진행 표시(그 자리만), 1초마다 다시 조회 |
| done | 판정 배지, 요약(없으면 빈 자리 문구), 안건, 특이점 설명, 다음 결정, 문장마다 [근거], 버린 수, 생성 시각·모델 |
| done + dataChanged | 위 + "데이터가 바뀌었습니다" 줄과 [만들기] |
| done + allDropped | "만들지 못함 — 버린 문장 N개" + 특이점 목록 + [다시 만들기] |
| failed | 코드별 한 줄 + [다시 시도] |

## 8. 시험 범위 (뒤 단계로 넘김)

| 대상 | 시험 | 스토리 |
|---|---|---|
| 사실 묶음: 두 범위, 출처 표, 상한·뺀 순서, 시 단위, 결정적 id·해시, 원문·사람 필드 없음, 라벨 정리 | 단위(순수, 경로 95%) | AC2.1.1~2.1.4 |
| 출력 모양·검증: 모양 오류, 근거 없음·없는 id·숫자 다름 → 버린 수 3, 숫자 표본(4.6절), 요약 null, 모두 버림 | 단위(순수, 경로 95%) | AC3.2.1~3.2.4, AC3.3.1~3.3.3 |
| 서비스: 상태 다섯, 검사 순서, 합치기(호출 1), 다시 만들기, 실패 메모리·다시 시도, 언어 둘, 자동 생성 없음, 고정 지시문 | 서버(가짜 포트) | AC3.1.1~3.1.3, AC3.4.1·3.4.3·3.4.4·3.4.6 |
| 캐시: snapshotId만 바뀐 다시 읽기 → 호출 0, 파일 위치·권한, 샘플 모드 폴더 없음, 되돌리기 | 서버(임시 앱 데이터 폴더) | AC3.4.2·3.4.5 |
| 경로: 다른 Origin 403, 400 셋, 404, 409 pack-changed·regenerate-not-needed, no-store | 서버 | AC4.6.1·4.6.2 |
| 경계: Bedrock 패키지 가져오기 경계, checkEntryTexts | ESLint·check-bundle 시험 | AC4.6.3·4.6.4 |
| 카드: 상태 일곱, 근거 펼침, 판정 배지, 진행 중 나머지 화면 그대로 | 화면 | AC3.1.1·3.1.4, AC3.3.1~3.3.3 |
| 끝-끝: 시험 전용 설정으로 만들기 → 카드, 화면을 열어 두기만 → 호출 0, axe 0건(라이트·다크) | e2e | AC3.1.1·3.1.2·3.1.4 |

## Assumptions & Open Questions

- [assumption] 사실 이름 글자(evidence.label)는 kind와 source로 화면 문구에서 만든다(예: "대기 시간"). 계약 C55에 이름 필드가 없어 source로 사실을 구별한다.
- [assumption] 스페이스 범위에는 가치 지표가 없다. U10이 조직·인텐트 범위만 계산하기 때문이다. 스페이스 가치 지표가 필요하면 U10을 넓히는 일이라 이 단위 밖이다.
- [assumption] 추적의 스페이스 범위는 U3의 스페이스 인텐트 키로 U9 목록을 걸러 센다(U9 행에 spaceKey가 없음).
- [assumption] 거버넌스의 "판정"은 지금 코드에 통과·실패 같은 하나의 값이 없다. 그래서 버전 낡음(프로젝트)과 문서 끊긴 링크 수만 싣는다.
- [assumption] 결정 셋(사람 결정, AI 리뷰, 변경 요청)에서 변경 요청 수는 지금 코드에 세는 함수가 없어 이벤트를 세어 만든다(글자 R).
- [assumption] 시간 값을 정시 기준으로 다시 계산하므로(Q5 A) 정시를 넘으면 경과가 1시간 늘어 묶음이 바뀐다. 그때 자동으로 다시 부르지 않고, 화면은 지난 브리핑과 "데이터가 바뀌었습니다"를 보인다. 같은 정시 안의 다시 요청은 캐시 적중이다.
- [assumption] 특이점 판정을 asOfHour로 하므로 특이점 목록 화면(지금 시각 기준)과 브리핑의 특이점이 최대 1시간 차이로 다를 수 있다(문턱을 정시 사이에 넘은 경우). 브리핑 카드는 생성 시각과 기준 시각을 함께 보인다.
- [assumption] U10의 시간 기반 가치 값(지렛대·사람 시간·전체 시간)은 서비스가 자기 시계로 계산해 정시로 다시 계산할 수 없다. 그래서 완료된 인텐트일 때만 싣는다. 진행 중 인텐트의 가치 지표는 확인 비율만 싣는다.
- [assumption] 작업의 시간 제한(timeoutMs)과 모델 id·지시문 판의 실제 값은 U35·NFR Design이 정한다. U33의 가짜는 시험이 정한 지연을 쓰고, 서비스의 감시 시간은 timeoutMs + 5초다.

> 이 판은 자문 검토(NOT-READY, Major 3·Minor 7) 뒤에 고친 판이다(Guard Policy off). 고친 곳은 다음과 같다. 정시 기준 다시 계산과 특이점 판정 시각(요청자 Q5 A), (범위, 언어)마다 작업 하나, 숫자 규칙 표(가리기·환산·꼴), 계약·스토리 변경 메모, 디스크 색인·깨진 파일·임시 파일, 검사 순서표와 regenerateAllowed, 감시 시간과 정리, 판정 배지 한계와 모두 버림에서 숨김, 가짜 두 방식과 fake 표기, Bedrock 허용 파일 확정, GET·POST 검사표.
