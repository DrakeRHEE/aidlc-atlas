# 논리 구성 요소 — U34 u34-briefing-privacy

> 입력: `construction/u34-briefing-privacy/nfr-requirements/*.md`(검토 반영판), `construction/u34-briefing-privacy/functional-design/{functional-spec,rules,entities}.md`, `inception/contract-design/contract-summary.md`(C50·C54·C55), `inception/domain-design/components.md`(FactPackBuilder, BriefingService, BriefingVerifier, BriefingScreens, server-entry), 지금 코드 `src/server/u11-briefing/briefing/`, `src/server/main.ts`, `vitest.config.ts`.

## 1. 구성 요소와 자리

| 논리 구성 요소 | 파일 | 소유 | 순수 | 하는 일 |
|---|---|---|---|---|
| LC1 PrivacyKit(새) | `src/server/u11-briefing/briefing/privacy.ts` | U34 | 예 | 이름 글 조각 정리(BR342), 이름 찾기 색인(BR346), 가명 번호·대응 다이제스트(BR345.1), 가명 넣기와 경계 자르기(BR342.1 6단계), 되돌리기(BR347.2), 검증 가림 글자 목록(BR348.1) |
| LC2 FactPackBuilder(변경) | `fact-pack.ts` | U33 | 예 | 사람 사실 층(BR344), 오래됨 필드(BR349.1), 해시의 `people` 칸, `schemaVersion` 2. 분기 계산은 LC1을 부른다. 이 파일에 더하는 줄은 부르는 줄과 짧은 반복뿐이다(NFR9.342 (a)) |
| LC3 Materials(변경) | `materials.ts` | U33 | 아니오(문을 부름) | 사람 결정 세기(BR344.1), 사람 문 읽기와 아는 사람 글자 모으기(BR346.1), 범위의 오래됨과 기준 시각(BR349), 스냅샷 대조에 사람 문 더하기 |
| LC4 PseudonymStore(새, 서비스 안) | `service.ts` | U33 파일, U34 부분 | 아니오 | 가명표 LRU 400(BR345.2), 바탕 이름 찾기 색인의 메모(열쇠는 사람 문 답의 `(snapshotId, mappingVersion)`, security-design.md 3절, 검토 R-01), 응답 직전 되돌리기와 `pseudonymsKept`(BR347) |
| LC5 Verifier(변경) | `verify.ts` | U33 | 예 | `labelsOf`에 가명 글자 목록을 더함(BR348.1) |
| LC6 Prompt(변경) | `prompt.ts` | U33 | 예 | 가명 줄, `PROMPT_VERSION` `u34-1` |
| LC7 Contracts(변경) | `src/shared/contracts/briefings.ts` | U33 | 예 | `FACT_SUBJECT_KINDS`에 `person`, C50 `pseudonymsKept?` |
| LC8 PeopleDoor(새) | `src/server/u11-briefing/briefing/people-door.ts`(`guardPeopleDoor`, `BriefingPeopleDoorError`, 구조 타입), 배선은 `src/server/main.ts` | U34 | 아니오 | U3 사람 캐시(`people()`)의 답을 구조 타입(`snapshotId`, `mappingVersion`, 사람, 클론 귀속)으로 받는다. 모든 오류는 이름 있는 고정 오류로 바꾼다(NFR2.347 (a), 검토 R-07). main.ts는 감싸 넘기기만 한다 |
| LC9 Card line(변경) | `src/web/u11-briefing/briefing/BriefingCard.tsx`, `briefing-messages.ts` | U33 | — | `pseudonymsKept`일 때 안내 한 줄(BR347.3), 문구 한 쌍 |

`privacy.ts`를 따로 두는 까닭은 경로별 95%의 소유 문제다(NFR9.342). `fact-pack.ts`는 U33 소유이고, U33 시험만으로 95%를 지켜야 한다. 분기가 많은 계산을 U34 소유의 새 파일로 떼면 두 파일 모두 소유 단위의 시험만으로 덮인다. 떼는 것은 이름 글 조각, 사람 사실 층 조립, 번호, `people` 칸이다. `Draft`는 라벨을 조각 목록으로 끝까지 들고 가다가 번호를 매긴 뒤 글로 닫는다. 이 변경은 모든 사실 경로를 지나므로 U33 시험이 덮는다. `FactPackInput`의 새 칸은 선택 칸이다(U33 시험 입력 그대로). 수치 기준은 "U33 단독 실행에서 덮이지 않는 새 줄 5개 이하"다(검토 R-10). 지금 U33 단독은 줄 100%다. 코드 생성 첫 점검에서 재고, 넘으면 그 줄을 `privacy.ts`로 옮긴다. PATH_TARGETS에는 `privacy.ts` 하나를 더한다(72 → 73, 소유 U34). `people-door.ts`는 문 감싸기라 순수가 아니고 경로 목표도 두지 않는다. 대신 단위 시험으로 덮는다.

## 2. 경계와 의존 방향

```mermaid
flowchart LR
  MAIN["main.ts (배선)"] --> DOOR["people-door.ts (LC8)"]
  MAIN --> SVC["service.ts (LC4)"]
  MAT --> DOOR
  SVC --> MAT["materials.ts (LC3)"]
  SVC --> FPB["fact-pack.ts (LC2)"]
  FPB --> PRV["privacy.ts (LC1, 순수)"]
  SVC --> PRV
  VER["verify.ts (LC5)"] --> PRV
  MAT -.구조 타입 문.-> U3["U3 사람 캐시"]
  MAT --> U4["U4 index.ts (isHumanDecision, aggregateOf)"]
  MAT --> SNAP["snapshot (freshness)"]
  CARD["BriefingCard (LC9)"] -.C50 pseudonymsKept.-> SVC
```

<!-- Text fallback: main.ts가 U3 사람 캐시를 people-door.ts의 guardPeopleDoor로 감싸 구조 타입 문으로 service.ts에 넘긴다. service.ts는 materials.ts로 재료를 모으고 fact-pack.ts로 묶음을 만든다. fact-pack.ts와 service.ts, verify.ts는 순수 파일 privacy.ts를 쓴다. materials.ts는 U3을 구조 타입 문으로만 읽고, U4 index.ts의 isHumanDecision·aggregateOf와 snapshot의 freshness를 쓴다. 화면 카드는 C50의 pseudonymsKept를 받는다. -->

- u11-briefing 서버 폴더는 U3 파일을 가져오지 않는다. 사람 문은 구조 타입이고 main.ts가 넘긴다(U33 문 방식, NFR11.341).
- U4 `index.ts`·snapshot 가져오기는 지금 있는 것이다. `staleAsOfBySource`는 `snapshot/freshness.ts`에서 이미 내보낸다(U32가 씀).
- `privacy.ts`는 ESLint의 briefing 순수 파일 목록(`eslint.config.js`의 `BRIEFING_PURE_FILES`, 지금 다섯)에 `'privacy'`를 더해 여섯으로 한다. 그래서 시계·파일·네트워크가 없다. u11-briefing 서버 전체에 걸린 런타임 정규식 금지(`runtimeRegExpSelectors`)도 그대로 받는다. 고정 정규식 리터럴만 쓴다.
- 경계 메시지 수는 그대로다. 목록에 이름 하나를 더할 뿐, 새 메시지가 없다.

## 3. 실패 영역

| 실패 | 영향 범위 | 막는 곳 |
|---|---|---|
| U3 사람 캐시가 던짐 | 그 브리핑 요청 하나(500, 로그 `BriefingPeopleDoorError`) | LC8이 이름 있는 고정 오류로 바꿈. LC3 재료 모음이 멈추고 포트를 부르지 않음 |
| 매핑을 고침(같은 스냅샷) | 바탕 색인 하나 | `mappingVersion`이 바뀌어 LC4가 바탕 색인을 다시 만듦. 새 이름이 색인에 들어감(검토 R-01) |
| 문들이 다른 스냅샷 | 그 요청 하나(재시도 뒤 409) | U33 `withStableSnapshot` |
| 가명표가 메모리에 없음 | 이전 브리핑 하나의 되돌리기 | LC4가 가명 그대로 + `pseudonymsKept` |
| 출처 하나 오래됨 | 그 프로젝트 범위의 묶음 | LC3이 `stale`·`staleAsOf`, 기준 시각을 `lastGoodAt`으로 |

다른 범위의 브리핑, 특이점 API, 다른 화면은 어느 경우에도 그대로다(NFR6).

## 4. 시험 배치

| 시험 | 자리 | 프로젝트 |
|---|---|---|
| privacy 순수 시험 | `tests/u34-briefing-privacy/server/privacy.test.ts` | server |
| 사실 묶음 시험(사람·오래됨·해시·훑기) | `tests/u34-briefing-privacy/server/fact-pack-privacy.test.ts` | server |
| 재료 시험(사람 세기, 사람 문, 오래됨, 스냅샷 대조) | `tests/u34-briefing-privacy/server/materials-privacy.test.ts` | server |
| 서비스 시험(되돌리기, LRU, 색인 메모와 매핑 판, 닫힌 실패, 다시 켬) | `tests/u34-briefing-privacy/server/service-privacy.test.ts` | server |
| 사람 문 감싸기 시험 | `tests/u34-briefing-privacy/server/people-door.test.ts` | server |
| 순수 파일 린트 시험(`privacy.ts`가 순수 규칙을 받는지) | `tests/u34-briefing-privacy/server/lint-privacy.test.ts` | server |
| 데모 세계 시험(원문·실명·사람 키 0건, 네 곳) | `tests/u34-briefing-privacy/server/demo-world.test.ts` | server |
| 검증 가림 시험 | `tests/u34-briefing-privacy/server/verify-pseudonyms.test.ts` | server |
| 지시문·계약 시험 | `tests/u34-briefing-privacy/server/prompt-contracts.test.ts` | server |
| perf(사람 2,000명) | `tests/u34-briefing-privacy/server/perf/privacy.perf.test.ts` | perf(server에서는 뺌) |
| 카드 안내 줄 화면·axe | `tests/u34-briefing-privacy/web/pseudonyms-kept.test.tsx` | web |
| 시험 틀 | `tests/u34-briefing-privacy/fixtures/{demo-world,people-world}.ts` | — |

U33 시험 가운데 판 값·해시·사실 수 기대값이 바뀌는 것은 기대값만 고치고 단언 수를 유지한다(NFR5.341). e2e는 새 명세를 두지 않는다. 안내 줄은 앱을 다시 켜야 나타나는 상태라, 서비스·화면 시험이 맞는 층이다. 기존 U33 e2e(브리핑 카드)는 그대로 녹색이어야 한다.
