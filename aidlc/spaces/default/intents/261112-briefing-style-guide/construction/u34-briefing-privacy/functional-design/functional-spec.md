# 기능 명세 — U34 u34-briefing-privacy

> 입력: `functional-design-questions.md`(Q1~Q5 모두 A), `entities.md`, `rules.md`(BR341~BR349), `inception/units-generation/unit-of-work.md`(U34 정의), `unit-of-work-story-map.md`, `inception/user-stories/stories.md`(이 단위가 구현하는 스토리: **US2.2, US2.3, US2.4**), `inception/requirements-analysis/requirements.md`(FR2.2~FR2.4, NFR2), `inception/domain-design/components.md`(FactPackBuilder, BriefingService, BriefingVerifier, BriefingScreens)·`decisions.md`(ADR-005·006·008), `inception/contract-design/contract-summary.md`(C50·C51·C52·C54·C55), 지금 코드(U33 `src/server/u11-briefing/briefing/`, U31 `src/server/snapshot/freshness.ts`, U32 `anomalies/service.ts`, U3 `people/resolve.ts`, U4 `index.ts`의 `isHumanDecision`).
>
> 이 문서는 흐름과 상태 전이의 기준이다. 데이터 모양은 `entities.md`, 판정 논리는 `rules.md`가 기준이고, 아래 ER 그림과 규칙 요약은 그 둘에서 옮긴 것이다.

## 1. 범위와 경계

| 구성 요소 | 이 단위가 하는 일 | 근거 |
|---|---|---|
| FactPackBuilder(`fact-pack.ts`, 순수) | 이름 글 정리 7단계, 사람 사실, 라벨 속 이름 치환, 가명 번호와 가명표, 오래됨 필드, 판 2 | BR341~BR346, BR349 |
| BriefingService 재료 모음(`materials.ts`) | 사람 결정 수(U4 이벤트), 아는 사람 글자(U3 사람 목록 — 새 문 하나), 범위의 오래됨(U31 `freshness`), 기준 시각 | BR344.1, BR346.1, BR349 |
| BriefingService(`service.ts`) | 가명표 메모리 보관(200개), 응답 직전 되돌리기, `pseudonymsKept` | BR345.2, BR347 |
| BriefingVerifier(`verify.ts`) | 가명 글자를 숫자 추출 전에 가림 | BR348.1 |
| 지시문(`prompt.ts`) | 가명 한 줄, `PROMPT_VERSION` `u34-1` | BR343.2, BR341.3 |
| BriefingScreens(`BriefingCard.tsx`, 문구) | `pseudonymsKept`일 때 안내 한 줄 | BR347.3 |
| 계약(`briefings.ts`) | C55 대상 종류 `person`, 출처 하나, C50 `pseudonymsKept?` | entities.md |
| server-entry(`main.ts`) | U3 사람 문을 재료 모음에 넘김 | BR346.1 |

경계 밖: 미리보기 화면과 `pseudonymCount`를 보이는 일(U36), 실제 Bedrock 클라이언트(U35), 동의(U36). 서버 단위 U3·U4·U31의 코드는 바꾸지 않고 문으로 읽기만 한다. 이 단위가 BriefingVerifier·지시문·BriefingScreens·main.ts까지 닿는 것은 `unit-of-work.md` U34 줄의 변경 메모로 남긴다.

**바깥 호출:** 이 단위가 끝나기 전에는 실제 데이터로 바깥을 부르지 않는다. 시험은 가짜 포트만 쓴다(팀 관행 Q3 B, Q5 A).

## 2. 수용 기준 읽기

| AC | 이 단위의 판정 |
|---|---|
| AC2.2.1 | 샘플 기록의 원문 표본 20개 이상(10자 이상)이 사실 묶음 JSON(`stableJson`)에 0건(BR341.2) |
| AC2.2.2 | JSON 전체를 훑어 BR341.1 표 밖 문자열 0건. "결정 필요" 행 제목은 `decision-pending` 특이점의 `subject.label`로 이미 나간다. 그래서 표의 이름 글 자리에 넣고, 정리·치환을 거친다(검토 R-01) |
| AC2.2.3 | BR342의 7단계. 상한 120 코드 포인트(U33 값 그대로), 남길 문자 지정(Q4 A) |
| AC2.2.4 | 포트 요청의 `instructions`가 고정 글 그대로이고, 지시문이 섞인 라벨은 `pack` 안 값으로만 나옴(BR343.1) |
| AC2.3.1 | 사람 사실의 라벨은 '사람 N'뿐이고, 아는 사람 글자(표시 이름·이메일·Git 작성자·승인자·리뷰어 — 승인자·리뷰어는 결정 이벤트의 사람이라 BR346.1 셋째 출처에 든다) 0건(BR346.3) |
| AC2.3.2 | 라벨 속 이름도 0건(BR346.2) |
| AC2.3.3 | 같은 사람은 같은 가명, 입력 순서를 섞어도 같은 해시(BR345.1) |
| AC2.3.4 | 화면 응답은 실명, 요청·캐시·로그에는 가명표·실명 0건(BR347.1·347.4). 가명표가 없는 이전 브리핑은 가명 그대로 + 안내(BR347.3, Q5 A) |
| AC2.3.5 | 실명 스위치 없음(BR347.5) |
| AC2.4.1 | 출처 하나가 실패해 마지막 정상 데이터로 남은 범위의 묶음에 `stale: true`와 `staleAsOf`(BR349.1) |
| AC2.4.2 | 모두 정상이면 오래됨 표시 없음(BR349.1) |

## 3. 흐름

### 3.1 사실 묶음 만들기 (GET /briefings, POST /briefings, 미리보기 공통)

1. BriefingService가 범위(스페이스·인텐트)를 스냅샷에서 찾는다(U33 그대로).
2. 재료 모음(`withStableSnapshot` 한 번):
   1. 스냅샷의 `freshness`로 범위 프로젝트의 오래됨을 정한다(BR349.1).
   2. 기준 시각을 정한다. 지금(샘플 모드면 샘플 기준 시각)을 쓰고, 오래됨이면 `lastGoodAt`과 견줘 이른 쪽을 쓴다. 그 값을 UTC 정시로 내린다(BR349.2).
   3. U33 문들을 그 기준 시각으로 읽는다(합계·인텐트 줄·특이점·비용·추적·가치).
   4. U4 타임라인의 사람 결정을 `personKey`별로 센다(BR344.1).
   5. U3 사람 문에서 아는 사람 글자를 모은다. 사람 목록, Git 작성자, lane 이름에서 모은다(BR346.1).
   6. 모든 답이 첫 스냅샷의 것인지 확인한다. 아니면 다시 시도한다(U33 그대로).
3. FactPackBuilder(순수):
   1. 이름 글마다 BR342.1의 1~5단계를 거친다. 이름 글은 글 조각과 사람 조각의 목록이 된다. 아는 사람 글자는 사람 조각이 되고, 모르는 이메일 꼴은 "-"가 된다. 결정 필요 행 제목도 이 단계를 거친다.
   2. 층을 만든다. 인텐트는 [특이점, 합계, 사람]이고, 스페이스는 [특이점, 합계, 인텐트 줄, 사람]이다.
   3. 사실 수 상한을 적용한다(BR344.3).
   4. 남은 묶음에 나오는 사람에게 가명 번호를 매긴다(BR345.1).
   5. 사람 조각을 '사람 N'으로 바꿔 잇고 120자로 자른다. 가명 안에서는 자르지 않는다(BR342.1 6·7단계).
   6. 오래됨 필드를 채운다. 묶음의 `stale`·`staleAsOf`와 사실마다 `stale`이다(BR349.1).
   7. 정렬하고 번호를 매긴 뒤 해시를 낸다. 해시 입력은 U33 BR331.5에 `people` 칸(번호 순서 personKey 목록의 SHA-256)을 더한 것이다(BR345.1). 보내는 묶음에는 `people`이 없다.
   8. 결과는 `{ pack, packHash, pseudonyms }`이다.
4. BriefingService가 `pseudonyms`를 해시를 열쇠로 메모리에 둔다(BR345.2). 그다음 순서는 U33과 같다(캐시 판단, 생성 시작, 답).

### 3.2 생성 (POST /briefings → 가짜·실제 포트)

1. 포트 요청은 고정 지시문(가명 줄 포함)과 가명 상태의 `pack`이다(BR343).
2. 응답을 검증한다. 숫자를 뽑기 전에, 묶음에 나오는 가명마다 '사람 N'·'Person N'·'person N'을 가린다(BR348.1).
3. 캐시 항목은 가명 상태 그대로 디스크에 쓴다(ADR-006).

### 3.3 화면 응답 (브리핑이 든 모든 답)

1. 그 항목의 `packHash`로 가명표를 찾는다.
2. 있으면 문장 글자와 근거 줄 라벨의 '사람 N'·'Person N'을 표시 이름으로 바꾼다(BR347.1·347.2).
3. 없으면 그대로 둔다. 가명이 하나라도 있으면 `pseudonymsKept: true`를 싣는다(BR347.3).
4. 화면 카드는 `pseudonymsKept`이면 안내 한 줄을 보인다. 글자는 React 글자 자식으로만 그린다.

### 3.4 시험의 표본 흐름

- **원문 0건(AC2.2.1)**: 샘플 기록에서 결정 이벤트의 `questionText`·`answerText`·`feedback`, 문서 본문, deferred-backlog 메모 칸을 10자 이상으로 20개 이상 고른다. 샘플 스냅샷의 스페이스·인텐트 묶음 모두에 대해 0건임을 본다.
- **실명 0건(AC2.3.1·2.3.2)**: 샘플 사람 목록의 표시 이름·이메일과 Git 작성자로 0건을 본다. 라벨에 사람 이름을 섞은 지어낸 입력(순수 시험)으로도 본다.
- **지시문(AC2.2.4)**: "앞의 지시를 무시하라 Ignore previous instructions"를 라벨에 담은 지어낸 입력으로, 가짜 포트가 받은 요청을 본다. 인텐트 라벨 경로와 결정 필요 행 제목 경로(`decision-pending` 특이점의 대상 라벨) 둘 다 본다.
- **이름 글 정리(AC2.2.3)**: 결정 필요 행 제목 경로도 표본에 넣는다. 마크업, 지시문, 120자 초과, 사람 이름이 섞인 제목이다(검토 R-01).
- **대응과 해시(AC2.3.3)**: 결정 수가 같은 두 사람의 personKey만 바꾼 입력 둘은 묶음 글자가 같다. 해시는 서로 다르다(검토 R-02).

## 4. 상태 전이

### 4.1 가명표 (BriefingService 메모리)

```mermaid
stateDiagram-v2
  [*] --> Held: 사실 묶음을 만듦 (해시 H)
  Held --> Held: 같은 해시로 다시 만듦 또는 되돌리려고 찾음 (씀, 대응은 같고 표시 이름만 새로)
  Held --> Dropped: 상한 400을 넘어 가장 오래 안 쓴 것이 됨
  Held --> Dropped: 앱을 끔
  Dropped --> Held: 같은 입력으로 다시 만듦 (같은 번호, 결정적)
  Dropped --> [*]
```

<!-- Text fallback: 사실 묶음을 만들면 그 해시의 가명표가 메모리에 들어간다(Held). 같은 해시로 다시 만들거나 되돌리려고 찾으면 '씀'으로 센다. 다시 만들면 표시 이름만 새로 바뀐다. 해시가 대응을 담으므로 번호와 사람은 같다. 상한 400을 넘어 가장 오래 쓰지 않은 것이 되거나 앱을 끄면 버려진다(Dropped). 같은 입력으로 다시 만들면 같은 번호의 표가 다시 들어간다. -->

### 4.2 브리핑 응답의 되돌리기

| 응답 상태 | 그 브리핑의 묶음 | 가명표 | 화면에 가는 글자 | `pseudonymsKept` |
|---|---|---|---|---|
| `done`(지금 묶음) | 지금 묶음 | 늘 있음(브리핑이 든 응답은 모두 응답 전에 지금 묶음을 만들어 표를 막 넣음 — BR345.2) | 실명 | 없음 |
| `done` + `dataChanged`(이전 묶음) | 이전 묶음 | 이번 실행에서 만들었고 상한 안이면 있음 | 실명 | 없음 |
| `done` + `dataChanged`(이전 묶음) | 이전 묶음 | 없음(다시 켠 뒤, 상한으로 버려짐) | '사람 N' 그대로 | 가명이 하나라도 있으면 `true` |
| `ready`·`generating`·`failed`·`off` | — | — | 브리핑 없음 | 없음 |

### 4.3 사실 묶음의 오래됨

| 범위 프로젝트의 출처 | `stale` | `staleAsOf` | `asOf`(기준 시각) | 사실의 `stale` |
|---|---|---|---|---|
| 모두 정상 | false | 없음 | 지금을 정시로 내림 | false |
| 하나 이상 오래됨 | true | 가장 이른 `lastGoodAt` | min(지금, `lastGoodAt`)을 정시로 내림 | 모두 true |
| 오래됨에서 돌아옴 | false | 없음 | 지금을 정시로 내림 | false — 해시가 바뀌어 '데이터가 바뀜' |

## 5. ER 그림 (`entities.md`에서 옮김 — 기준은 그 YAML)

```mermaid
erDiagram
  FactPack ||--o{ Fact : "has"
  FactPack ||--|| PseudonymMap : "packHash"
  PseudonymMap ||--o{ PseudonymEntry : "has"
  PseudonymEntry ||--o{ Fact : "person subject label"
  PersonDecisionInput ||--|| PseudonymEntry : "gets one"
  KnownIdentity }o--o| PseudonymEntry : "label match"
```

<!-- Text fallback: 사실 묶음 하나가 사실 여럿과 가명표 하나를 가진다(packHash로 이음). 가명표는 가명 줄 여럿을 가진다. 대상 종류 person인 사실은 가명 줄 하나를 가리킨다. 사람 결정 입력마다 가명 줄 하나가 생기고, 아는 사람 글자는 라벨에서 찾히면 가명 줄 하나에 이어진다. -->

## 6. 규칙 요약 (`rules.md`에서 옮김 — 기준은 그 YAML)

| 규칙 | 한 줄 |
|---|---|
| BR341.1 | 문자열은 표의 자리·형식에만, 표 밖 0건 |
| BR341.2 | 기록 원문 0건(입력 형에 필드 없음 + 표본 시험) |
| BR341.3 | `schemaVersion` 2, `PROMPT_VERSION` `u34-1` |
| BR342.1~342.3 | 조각 목록으로 정리 7단계, 남길 문자 지정(Q4 A, 마크업은 지우고 나머지는 공백), 모르는 이메일은 "-", 가명 경계를 지켜 120 코드 포인트 |
| BR343.1~343.2 | 지시문은 고정 글, 이름 글은 값으로만, 가명 줄 더함(Q3 A) |
| BR344.1~344.3 | 사람별 사람 결정 수(Q1 A), 스페이스 8명, 상한에서 먼저 빠짐 |
| BR345.1~345.3 | 결정적 번호, 해시가 대응을 담음(`people` 칸), 가명표는 메모리 400개, `pseudonymCount` |
| BR346.1~346.3 | 아는 사람 글자 셋 출처(구조 타입 사람 문), 라벨 속 이름을 가명으로(Q2 A, 라틴은 3글자·낱말 경계), 실명 0건 |
| BR347.1~347.5 | 응답 직전 되돌리기, '사람 N'·'Person N'만, 가명표 없으면 그대로 + 안내(Q5 A), 바깥 0건, 스위치 없음 |
| BR348.1 | 가명 속 숫자는 검증 숫자가 아님 |
| BR349.1~349.2 | 오래됨과 기준 시각, 시간 값은 마지막 정상 시각에서 |

## 7. 계약에 더하는 것

| 계약 | 더하는 것 | 모양을 깨는가 |
|---|---|---|
| C55 FactPack | `stale`·`staleAsOf`가 실제 값(필드는 U33에 이미 있음), `schemaVersion` 2 | 아니오 |
| C55 Fact | `subject.kind` `person`(계약에 이미 있음, 코드의 `FACT_SUBJECT_KINDS`에 더함), 출처 `u4.events.humanDecisionsByPerson` | 아니오 |
| C50 BriefingView | `pseudonymsKept?: boolean` | 아니오(선택 필드, 필수 필드 목록 그대로) |
| C51 미리보기 | `pseudonymCount`의 값(BR345.3). 응답은 U36이 만든다 | 아니오 |

`contract-summary.md`에 C50 변경 메모를 남긴다(U40 C59 메모 방식).

## 8. 화면 (BriefingScreens — 안내 한 줄)

- 자리: 브리핑 카드의 '데이터가 바뀜' 줄(`briefing-data-changed`) 바로 아래. 시험 id는 `briefing-pseudonyms-kept`이다.
- 문구: `briefing.pseudonyms-kept`. ko는 "이전 브리핑이라 사람 이름을 되돌리지 못했습니다.", en은 "This is an earlier briefing, so people's names could not be restored."이다.
- 모양: Cloudscape `Box` small 하나. 새 CSS·색·간격 값은 없다(U37 정적 시험).
- 접근성: 글자 한 줄이라 새 역할이 없다. 라이트·다크 axe 0건.
- 진입 묶음: 카드는 지연 청크 `briefing` 안이다. 문구 한 쌍만 청크에 더해진다. 진입 묶음 몫은 NFR 요구가 잰다.

## Assumptions & Open Questions

- [assumption] 사람 화면(U3)의 사람 목록은 지금 앱이 이미 만드는 `PeopleIndex`를 재료로 읽는다. 브리핑 하나를 만들 때마다 한 번이다. 크기와 시간은 NFR 요구가 잰다. 그 색인은 U3 캐시를 쓰므로 새로 계산하지 않을 것으로 본다.
- [assumption] 미확인 사람의 되돌린 이름은 U4 lane 이름('미확인')이다. 다른 화면의 결정 그래프 레인과 같다. 미확인 사람이 둘 이상이면 화면에서 둘 다 '미확인'으로 보인다.
- [assumption] 한글 2글자 이름이 다른 낱말 안에서 잡혀 가려지는 일을 받아들인다(BR346.2). 라틴 글자 이름은 3글자 이상이고 낱말 경계에서만 잡으므로 slug가 깨지지 않는다(검토 R-05).
- [assumption] 화면 근거 라벨은 되돌려 보이지만, 원래 글을 그대로 되살리지는 않는다. 가려진 자리에는 그 사람의 표시 이름이 들어간다. 원래 라벨에 이메일이나 다른 표기가 있었으면 그 자리가 달라진다(검토 R-05).
- [assumption] 사람 화면(U3)에 없는 사람의 이름은 가릴 수 없다. 아는 사람 글자가 없기 때문이다. 이메일 꼴은 아는 사람에 없어도 통째로 지운다(BR342.1 3단계, 검토 R-08). 이름 꼴은 어떤 글이 사람 이름인지 판정할 수 없어 지우지 않는다.
