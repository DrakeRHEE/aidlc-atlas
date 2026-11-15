# 논리 구성 요소 — U33 u33-briefing-thread

> 입력: `nfr-design/{performance,security,scalability,reliability,observability}-design.md`, `nfr-requirements/tech-stack-decisions.md`(NFR7.331, NFR9.331·9.332, NFR11.331, NFR5.331, NFR4.331, NFR3.331, NFR12.331), `functional-design/{functional-spec,entities,frontend-components}.md`, `inception/contract-design/contract-summary.md`(C50·C52·C54·C55·C56). 대조한 코드: `src/server/main.ts`(연결 순서, U31 읽기 캐시 시작 시점), `src/server/u11-briefing/index.ts`, `src/web/u11-briefing/boundary.tsx`, `vitest.config.ts`(PATH_TARGETS 62, perf 8파일), `eslint.config.js`(메시지 50), `playwright.config.ts`.

## 1. 구성 요소

| ID | 구성 요소 | 파일 | 책임 | 통제·요구 |
|---|---|---|---|---|
| LC1 | 계약 | `src/shared/contracts/briefings.ts`(새) + `index.ts` 다시 내보내기 | C50 `BriefingState`·`BriefingView`, C52 요청, C55 `FactPack`·`Fact`, C56 `BriefingOutput`, 상태·판정·실패 코드 enum | NFR5.331 |
| LC2 | 사실 묶음 | `src/server/u11-briefing/briefing/fact-pack.ts`(새, 순수) | `FactPackInput` 타입, 출처 표(BR331.2), 범위별 사실, 상한과 뺀 순서, 라벨 정리, 정렬·id, `packHashOf` | NFR1.334, NFR1.336, NFR2.332, SC-2 |
| LC3 | 숫자 뽑기 | `briefing/numbers.ts`(새, 순수) | 가리기 → 뽑기 → 후보 → 맞추기(functional-spec.md 4.6절 표) | BR333.2 |
| LC4 | 응답 검증 | `briefing/verify.ts`(새, 순수) | 모양 검사(모르는 필드 포함), 문장 검증, 버린 수·summary null·allDropped, `VerifiedBriefing` | NFR1.334, BR332~334 |
| LC5 | 키·캐시 형식 | `briefing/key.ts`, `briefing/cache-codec.ts`(새, 순수) | `keyIdOf`(JSON 배열 SHA-256 앞 32자), `scopeLangKeyOf`, 항목 인코딩·엄격 디코딩(판 번호 1) | SC-6 |
| LC6 | 지시문 | `briefing/prompt.ts`(새) | 고정 지시문(ko·en 출력 규칙 포함), `PROMPT_VERSION = 'u33-1'`, 출력 JSON 스키마 | SC-3, BR335.8 |
| LC7 | 포트·e2e 가짜 | `briefing/port.ts`, `briefing/fake-port.ts`(새) | C54 `BriefingModelPort` 타입(+ `signal`)·`BriefingModelConfig`·결과 코드, 묶음 앞쪽 사실을 그대로 인용하는 결정적 가짜(`usage`·`stopReason`을 채움, `describeRecipient`는 `{ crossRegion: false }`) | SC-3, SC-7 |
| LC8 | 재료 모으기 | `briefing/materials.ts`(새) | 문 모양(구조 타입: U3·U4·U5·U6·U9·U10·U11), asOfHour 다시 계산, 필드 단위 복사 | performance-design.md 3절 |
| LC9 | 서비스 | `briefing/service.ts`(새) | GET 상태·POST 검사 순서, 켜짐 정책, 모델 설정으로 호출 전 keyId, 작업 색인·등록 직전 다시 찾기·합류·감시 시간·`finish`, 실패 기록, 메모리 색인 두 칸(실제·샘플), 디스크 저장 줄, `startLoading`(기다림 2초 상한)·`close` , 로그 | NFR1.331~1.333·1.339, NFR6.331~6.336, SC-3·SC-4·SC-7 |
| LC10 | 경로 | `briefing/routes.ts`(새), `u11-briefing/index.ts`(내보내기 더함) | `GET`·`POST /api/v1/briefings`, 닫힌 질의, 본문 1 KiB·415·스키마, no-store | SC-1 |
| LC11 | 특이점 서비스 바꿈 | `src/server/u11-briefing/anomalies/service.ts` | 선택 인자 `{ asOf }`, 목록 두 칸 | performance-design.md 2절, NFR5.331 |
| LC12 | 캐시 파일 | `src/server/app-settings/briefing-cache.ts`(새), `app-settings/index.ts` 내보내기 | 폴더 준비, 목록, lstat·읽기, 원자 쓰기, 지우기, 임시 파일 정리 | SC-5·SC-6, NFR6.335 |
| LC13 | 연결 | `src/server/main.ts` | 특이점 서비스 다음에 `BriefingService`를 만든다(store, 문 일곱, 캐시 저장소, 가짜 포트, 모델 설정, `enabledFor`, logger). 가짜 변수는 여기서 한 번 읽는다. `listen` 바로 다음 줄(다른 await보다 먼저)에서 `startLoading()`, 닫기 순서에서 `close()`. 경로를 더한다 | SC-7, reliability-design.md 2·5절 |
| LC14 | 화면 | `src/web/u11-briefing/briefing/{BriefingSlot,BriefingCard,BriefingSentence}.tsx`, `use-briefing.ts`, `briefing-messages.ts`(새), `boundary.tsx`(두 자리 불러오기 바꿈) | 청크 `briefing`의 내용. 문구는 지연 문구(ko·en, `u11.briefing.` 접두사) | NFR3.331, NFR4.331, NFR6.340, NFR12.331, SC-9 |
| LC15 | 빌드·시험 설정 | `vite.config.ts`(그룹 `briefing`, anomalies에서 그 폴더 뺌), `scripts/check-bundle.mjs`(`BRIEFING_CHUNK`, 진입 금지 글자 둘), `vitest.config.ts`(server·web include, perf include와 server exclude, PATH_TARGETS +5), `eslint.config.js`(순수 블록, `withBedrockBoundary`, 예외 블록), `playwright.config.ts`(두 번째 서버) | 측정과 경계 | NFR8.331~8.333, NFR9.331·9.332, NFR11.331 |
| LC16 | 시험 | `tests/u33-briefing-thread/{fixtures,server,web}/`, `fixtures/briefing-doors.ts`(U6·U10 가짜 문, 시험용 가짜 포트), `server/perf/briefing.perf.test.ts`, `tests/e2e/u33-briefing-thread.spec.ts` | 단위·통합·계약·경계·perf·e2e | 전부 |

```mermaid
flowchart LR
  DOORS["U3 · U4 · U5 · U6 · U9 · U10 doors (structural)"] --> MAT["materials.ts (LC8)"]
  ANO["AnomalyService asOf (LC11)"] --> MAT
  MAT --> FP["fact-pack.ts (LC2, pure)"]
  FP --> SVC["BriefingService (LC9)"]
  SVC --> PORT["BriefingModelPort (LC7) fake"]
  PORT --> VER["verify.ts + numbers.ts (LC3 LC4, pure)"]
  VER --> SVC
  SVC --> CODEC["key.ts + cache-codec.ts (LC5, pure)"]
  CODEC --> FILES["app-settings briefing-cache.ts (LC12)"]
  SVC --> RT["routes.ts (LC10) GET POST /api/v1/briefings"]
  RT -->|C50 C52| WEB["web u11-briefing/briefing (LC14)"]
  WEB -->|off state| ASLOT["AnomalySlot (anomalies chunk)"]
```

<!-- Text fallback: 재료 모으기(materials.ts)는 main.ts가 넘긴 U3·U4·U5·U6·U9·U10 문(구조 타입)과 기준 시각 인자를 받는 특이점 서비스에서 값을 모은다. 순수 fact-pack.ts가 묶음과 해시를 만들고, BriefingService가 가짜 포트를 부른 뒤 순수 verify.ts·numbers.ts로 검증한다. 결과는 key.ts·cache-codec.ts를 거쳐 app-settings의 briefing-cache.ts가 파일로 쓴다. routes.ts가 C50·C52로 답하고, 웹 u11-briefing/briefing이 카드를 그리며 꺼짐이면 anomalies 청크의 AnomalySlot을 그린다. -->

## 2. 의존 방향

- 서버 `u11-briefing/briefing/` → U3 `directory.ts`, U4·U5·U9 `index.ts`(타입과 `aggregateOf`), `src/shared/time-rules/index.ts`, `snapshot/index.ts`, `src/server/error-fields.ts`, `shared/contracts`, 같은 폴더의 `anomalies/service.ts`(타입). U6·U10·app-settings는 파일을 가져오지 않고 main.ts가 넘기는 객체로만 닿는다(security-design.md 2절 1).
- 순수 파일 다섯(LC2~LC5)은 `node:crypto`와 계약 타입 말고는 가져오지 않는다.
- 웹 `u11-briefing/briefing/` → `app-shell`, `visual`(VisualKit, U38 배지), `api/client.ts`, `shared/contracts`, 같은 폴더 위의 `AnomalySlot.tsx`.

## 3. 시험 배치와 커버리지 (NFR9.331, NFR9.332)

| 폴더 | 프로젝트 | 내용 |
|---|---|---|
| `tests/u33-briefing-thread/server/*.test.ts` | server | 묶음(두 범위, 출처 표, 상한·뺀 순서, 정시 셋, 결정적 해시, S3), 숫자 표(4.6절 모든 줄), 검증(모양 표본, 버린 수 3, summary null, allDropped), 키·형식(S7), 서비스(상태 다섯, 검사 순서 0~8, 합류 호출 1, 느린 재료 문 + 동시 POST 둘 → 호출 1, 감시 시간, 15분, 언어 둘, 작업 중 GET 문 호출 0·`packHash`는 작업의 해시, 쓰기 실패, 올리기 기다림 2초 상한, `close`), 캐시 파일(S6·S7, 시작 정리, 되돌리기), 경로(S1·S2), 로그(O1~O4), 경계(S9), 특이점 서비스 두 칸·asOf 정규화·옛 스냅샷 칸 |
| `tests/u33-briefing-thread/web/*.test.tsx` | web | 카드 상태 일곱, 근거 펼침(키보드·`aria-expanded`), 판정 배지와 allDropped에서 숨김, 마크업 글자(S10), 409 다시 읽기, ko·en 쌍 |
| `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts` | perf | performance-design.md 5절 |
| `tests/e2e/u33-briefing-thread.spec.ts` | e2e(Chromium channel, 4782 서버) | 만들기 → 카드, 화면을 열어 두기만 → 호출 0(서버 로그 아닌 GET 응답 상태로 확인), axe 라이트·다크(ready·generating·done), `watchProblems` |

- PATH_TARGETS에 다섯 줄을 더한다. `fact-pack.ts`, `numbers.ts`, `verify.ts`, `key.ts`, `cache-codec.ts`이고 소유는 `u33-briefing-thread`다. 62 → 67이다. 키·형식 두 파일은 자기 단위 시험(S7과 코덱 표본)만으로 전체를 덮을 수 있고, 믿지 않는 파일을 읽는 코덱이다. 직전 U31도 같은 종류의 `reread/cache-codec.ts`를 목표에 넣었다(검토 Minor). NFR9.331의 "62 → 65"를 이 값으로 바꾼다(4절).
- 이 단위가 고치는 공유 경로(`anomalies/service.ts`)는 U32 시험이 그대로 녹색이고, 소유 단위 실행에서 기존 목표를 지킨다.
- 기존 시험의 기대값이 바뀌는 곳은 코드 생성 첫머리에 확인한다. 두 자리가 `BriefingSlot`을 불러도 꺼짐이면 같은 특이점 목록이므로 U32 화면 시험은 기다리는 청크 이름만 바뀔 수 있다. 바뀌면 이유와 함께 기대값만 고치고 단언 수는 유지한다.
- CI 시간: 새 시험이 verify를 1분 넘게 늘리지 않는다. U31 푸시 기준 Vitest Duration·e2e 시간과 비교해 코드 요약에 적는다(NFR9.332). 지금 Node 24가 36분 28초라, 38분을 넘으면 e2e 나누기를 요청자와 정한다.

## 4. 기능 설계와 다른 점 (NFR Design에서 정함)

- U32 특이점 서비스가 목록을 두 칸 든다(performance-design.md 2절). 기능 설계는 "선택 인자 하나"만 적었다. 정시 기준과 지금 시각 기준을 번갈아 부를 때 cold가 되풀이되는 것을 막는다.
- 웹 브리핑 파일은 `src/web/u11-briefing/briefing/` 하위 폴더이고 새 청크 `briefing`에 든다(performance-design.md 6절). 기능 설계는 "지연 청크"까지만 적었다.
- 두 자리의 진입 문구는 새로 만들지 않고 `u11.anomalies.*` 셋을 그대로 쓴다.
- e2e는 브리핑 전용 두 번째 서버(4782)에서만 가짜를 켠다(reliability-design.md 7절). 기능 설계는 "playwright.config.ts의 webServer 환경"이었다. 한 서버에 켜면 기존 U32 e2e가 보는 특이점 목록이 카드로 바뀐다.
- U6·U10은 구조 타입 문으로만 받는다. ESLint 경계(`u6Whole`·`u10Whole`)를 넓히지 않는다.
- 진입 금지 글자는 패키지 이름 둘을 더하고, 실제 클라이언트 고유 글자는 U35가 더한다(security-design.md SC-8).
- 감시 시간의 시작값은 `BRIEFING_TIMEOUT_MS = 60_000` + 5초다. U35가 다시 정한다.
- 포트는 C54 모양 그대로이고 `signal` 하나를 더한다. 모델 설정(`BriefingModelConfig`)은 main.ts가 넘기고, keyId의 `modelId`는 호출 전에 그 설정에서 온다(security-design.md SC-3, 검토 Major 2). 계약 C54에 변경 메모를 남긴다.
- POST는 마지막 비교 뒤 등록 직전에 작업 색인을 다시 찾는다(검토 Major 1).
- PATH_TARGETS는 62 → 67이다(NFR9.331의 65를 고침, 3절).
- no-store는 경로 플러그인의 `onSend` 훅으로 단다(security-design.md SC-1).

> 이 판은 자문 검토(READY, Major 2·Minor 9) 뒤에 고친 판이다(Guard Policy off). 고친 곳은 다음과 같다. performance-design.md 1절(작업 중 `packHash`, 묶음을 만드는 GET, 등록 직전 다시 찾기, 호출 전 keyId, 어림 표시)·2절(asOf 정규화, 칸 규칙, 시험)·3절(첫 측정과 대안, 가짜 타임라인 모양)·5절(세계)·6절(`prefix` 인자, 꺼짐 상태 그림), security-design.md SC-1(`spaceKey`·`intentKey`, `onSend` no-store, `jsonOnly`)·SC-3(C54 그대로, 모델 설정, `usage`)·2절(바탕 블록, `'off'` 한 곳, 같은 함수, `.js`·`.mjs` 글자 검사, 무시 경로)·S2·S4·S9, reliability-design.md 2절(다시 찾기, `unref`, `close`)·5절(`startLoading` 자리, 2초 상한, 모드 변경), observability-design.md 1절(끝 줄 `key`), 이 문서 LC7·LC9·LC13·3절·4절, traceability.json(NFR3.331·4.331·7.331·12.331).
