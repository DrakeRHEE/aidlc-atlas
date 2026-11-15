# 성능 설계 — U33 u33-briefing-thread

> 입력: `nfr-requirements/performance-requirements.md`(NFR1.331~1.335·1.339, NFR8.331~8.333), `scalability-requirements.md`(NFR1.336~1.338), `functional-design/{functional-spec,rules,frontend-components}.md`(4.1~4.7절, BR331.4, BR335.3~335.6, BR336), `inception/contract-design/contract-summary.md`(C50·C52). 대조한 코드: `src/server/u11-briefing/anomalies/service.ts`(`memoKeyOf`, 목록 하나, `attempt`), `src/server/u4-decisions-time/index.ts`(`aggregateOf(timeline, now)`), `src/server/main.ts`(연결 순서), `src/web/u11-briefing/boundary.tsx`·`messages.ts`, `vite.config.ts`(`isAnomaliesModule`), `scripts/check-bundle.mjs`(`CHART_CHUNKS`, `lazyPathGzipBytes`), `tests/u32-anomalies/fixtures/{anomaly-world,anomaly-doors}.ts`, `tests/u32-anomalies/server/perf/anomalies.perf.test.ts`.

## 1. 요청 한 번의 경로 (NFR1.331~1.333, NFR1.339)

GET과 POST는 앞부분이 같다. 묶음을 만드는 비싼 일은 맨 뒤에 둔다.

1. 입력 검사(400). 닫힌 질의·본문이다(security-design.md SC-1).
2. 범위 키를 지금 스냅샷 색인에서 찾는다(404). U32 `placeOf`와 같은 `lookupKey` 조회이고 문은 읽지 않는다.
3. 켜짐 판단. 꺼짐이면 바로 `off`다. 묶음을 만들지 않는다.
4. 같은 (범위, 언어)의 도는 작업을 찾는다. 있으면 GET은 `generating`, POST는 합류해 202 `generating`이다. 이때 응답의 `packHash`(C50 필수)는 그 작업이 시작할 때 쓴 해시다. **여기서는 묶음을 만들지 않는다(NFR1.339).** 화면이 1초마다 부르는 조회는 모두 이 줄에서 끝난다.
5. `withStableSnapshot`(5회) 안에서 재료를 모은다(3절). 마지막 비교 뒤에는 await 없이 `buildFactPack(input)` → 정렬 JSON → SHA-256으로 끝낸다. **작업이 없을 때의 GET은 모두 여기까지 온다.** ready·done·failed를 가르려면 지금 키가 필요하기 때문이다(실패 기록도 keyId로 비교한다, BR335.2).
6. 상태를 정한다(BR335.2·335.3 표). keyId는 묶음 해시와 서비스가 시작 때 받은 모델 설정의 `modelId`, `PROMPT_VERSION`으로 호출 전에 낸다(security-design.md SC-3). 캐시 적중은 메모리 색인 조회 하나다(reliability-design.md 4절).
7. POST 8번 갈래만 작업을 만든다. **5단계의 await 뒤라서 작업 색인을 한 번 더 찾는다(검토 Major 1).** 마지막 비교부터 등록까지 await 없이 "찾기 → 있으면 합류해 202, 없으면 등록"이다. 그래서 같은 (범위, 언어)의 POST 둘이 함께 5단계에 있어도 작업은 하나다(BR335.4, NFR6.333). 202를 먼저 돌려주고, 포트 호출은 응답 뒤 `setImmediate`로 시작한다. 그래서 202 시간에는 포트 시간이 들지 않는다(NFR1.333).

| 구간 | 예산(2,000 인텐트, 로컬) | 근거 |
|---|---|---|
| 1~4 (검사, 색인 조회, 작업 색인) | 5ms 이하 | 맵 조회뿐이다 |
| 5 재료 모으기 — 특이점(U32 서비스) | cold 100ms, warm 1ms | U32 실측은 cold 28~30ms·warm 0.2ms다(U32 `code-summary.md`). 2절의 두 칸 목록 덕분에 warm이 유지된다 |
| 5 재료 모으기 — 나머지 문과 시간 다시 계산 | cold 600ms, warm 250ms(**어림, 미측정**) | U3·U4·U5·U6·U9·U10 문(슬롯이 찬 상태)과 범위 인텐트의 `aggregateOf(timeline, asOfHour)`. 스페이스 하나에 인텐트가 몰리면 인텐트 수만큼 돈다. 3절 끝의 첫 측정으로 확인한다 |
| 5 묶음·해시 | 20ms 이하(NFR1.334) | 4절 실측 0.43ms |
| 6~7 상태·직렬화 | 10ms 이하 | 브리핑 하나는 최대 약 47KB다(4절) |

warm은 "같은 스냅샷에서 다시 부르는 것"이고, 재료 서비스들의 자기 캐시가 찬 상태다. warm 예산 300ms 안에 재료 모으기와 묶음 만들기가 모두 든다. 묶음 자체는 캐시하지 않는다. 묶음을 만들지 않으면 해시를 알 수 없기 때문이다(ADR-005, BR336.3).

## 2. 기준 시각과 특이점 목록 (BR331.4 — U32 서비스 바꿈)

브리핑은 특이점을 정시 기준 시각(asOfHour)으로 판정해 받는다. 그런데 U32 `AnomalyService`는 목록을 **하나만** 들고, 키에 asOf가 들어 있다(`memoKeyOf(snapshotId, mappingVersion, dataMode, asOf)`). 실제 모드에서는 특이점 화면의 asOf(`readAt`)와 브리핑의 asOfHour가 대개 다르다. 그래서 한 화면에서 대시보드 개수(지금 시각)와 브리핑 자리(정시)를 번갈아 부르면 목록을 매번 새로 만든다(cold가 되풀이됨).

그래서 U32 서비스를 이렇게 바꾼다. 지금 부르는 곳의 동작은 그대로다(NFR5.331).

- `anomalies(scope, options?)`에 선택 인자 `{ asOf?: string }`을 더한다. 없으면 지금과 같다(샘플 고정 시각 또는 `readAt`).
- **asOf를 키에 넣기 전에 한 가지 꼴로 바꾼다.** `Date.parse(asOf)`의 밀리초 수다. 샘플 고정 시각 `2026-11-04T00:00:00Z`와 브리핑이 `toISOString()`으로 만든 `2026-11-04T00:00:00.000Z`는 글자가 다르지만 같은 키가 된다(검토 Minor). 값을 읽지 못하면 지금처럼 글자를 그대로 쓴다.
- 목록을 **두 칸**까지 든다. 지금 키 하나짜리 `memo`를 키 → 목록 `Map`(크기 2)으로 바꾼다. 넣거나 적중할 때마다 그 칸을 "가장 최근"으로 옮기고, 셋째 키가 오면 가장 오래 안 쓴 칸을 버린다.
- **스냅샷 id가 다른 칸은 남기지 않는다.** 새 목록을 넣기 전에 그 스냅샷 id와 다른 칸을 모두 지운다. 그래서 두 칸은 늘 같은 스냅샷의 서로 다른 asOf다.
- `memoSnapshotId`·`memoList`는 가장 최근 칸을 가리키고, `clearMemo`는 두 칸을 모두 비운다. `builds`는 지금 뜻 그대로다. 시험이 이 이름들을 쓰므로 뜻을 유지한다.
- "지금 스냅샷일 때만 넣는다"(NFR1.327)는 칸마다 그대로다.
- 샘플 모드는 고정 시각이 이미 정시라 두 키가 같다. 칸 하나만 쓴다.
- U33 시험: 지금 시각과 정시를 번갈아 부름 → `builds` 2(두 번째 바퀴부터 늘지 않음), 샘플 모드 → `builds` 1, 스냅샷이 바뀐 뒤 → 옛 칸 없음.

이 변경은 U32 소유 파일이다. 그 경로 목표(`anomalies/detect.ts`)는 바뀌지 않는다. 서비스 변경은 U32 시험이 그대로 녹색이어야 하고, 두 칸·asOf 인자 시험은 U33 시험에 더한다(NFR9.331).

## 3. 재료 모으기 (`briefing/materials.ts`)

- 문은 모두 구조 타입이다. U32 `AnomaliesDecisionsDoor` 방식이다. U6 `Governance`와 U10 `ValueInsights`는 서버 u11의 ESLint 경계가 파일 가져오기를 막는다(`u6Whole`·`u10Whole`). 그래서 main.ts가 객체를 넘기고, u11은 필요한 메서드 모양만 적는다(security-design.md 2절).
- 시간 값: 범위 인텐트마다 U4 `view().timeline(intentKey)`를 받아 U4 `aggregateOf(timeline, asOfHourMs)`로 경과·대기를 다시 계산한다. 지금 단계 머문 시간은 같은 `runs`의 지금 단계 실행을 `src/shared/time-rules/index.ts`의 함수에 now = asOfHour로 넘겨 계산한다(코드 생성에서 함수 이름 확정). 결과는 시 단위 정수로 내린다.
- 스페이스 범위의 인텐트 행 15개는 대기 시간으로 고른다. 2,000개를 정렬하지 않고 크기 15의 최소 힙으로 한 번 훑는다(O(n log 15)).
- U10 `insights(intentKey)`는 인텐트 범위에서만 부른다(스페이스 범위 없음). 시간 기반 값은 완료된 인텐트일 때만 싣는다(BR331.4).
- U9 `list()`는 한 번 받아 범위 인텐트 키 집합으로 거른다.
- 문이 돌려준 객체를 펼쳐(spread) 넘기지 않는다. 묶음 입력 타입의 필드만 하나씩 옮긴다(security-design.md SC-2).
- **코드 생성 첫 측정(검토 Minor).** 재료 모으기 예산은 어림이다. 그래서 코드 생성 첫 단계에서 실제 U4 슬롯(U12 hero 세계처럼 실제 `DecisionIndex`)으로 인텐트 2,000개의 `timeline()` + `aggregateOf`를 cold로 한 번 잰다. 예산(cold 600ms)을 넘으면 인텐트마다 `timeline()`을 만들지 않는다. 대신 U4 `scopeRuns(keys)`로 실행을 한 번에 받아 시간 규칙 함수로 계산하는 쪽으로 바꾼다. 잰 값과 고른 쪽은 코드 요약에 적는다.
- perf의 가짜 문은 실제 모양이어야 한다. U32 `anomaly-doors.ts`의 `timeline`은 `{ checklist }`만 돌려주므로 쓰지 않는다. `briefing-doors.ts`가 같은 세계의 실행·이벤트로 `runs`가 든 타임라인을 돌려준다.

## 4. 실측 (Node 22, 로컬, 메모리 안 — 코드 생성 전 어림)

| 무엇 | 값 | 판단 |
|---|---|---|
| 사실 150개 묶음 키 정렬 + JSON + SHA-256 (5회 중앙값) | 0.43ms, 36,682B | NFR1.334의 20ms보다 훨씬 작다. 라벨은 60자 넘는 긴 값으로 쟀다 |
| 가장 큰 브리핑 항목(문장 14개 × 200자, 근거 6개 × 라벨 120자) | 47,430B | 항목 상한 256 KiB(scalability-design.md 3절) 안 |
| 그 항목 200개 JSON.parse (5회 중앙값) | 6.39ms | 시작 색인 200ms(NFR1.338) 안. 파일 읽기는 perf 시험이 함께 잰다 |

## 5. perf 시험 설계 (NFR1.331~1.334, NFR1.338)

- 파일은 `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts` 하나다. `vitest.config.ts`의 perf 프로젝트 include에 더하고, server 프로젝트 exclude에도 같은 경로를 더한다(U32와 같음). perf 그룹은 8 → 9파일이고, 한 번에 한 파일씩 돈다.
- 측정은 U32와 같다. 예열 1회, 5회 중앙값, `FACTOR = CI ? 2 : 1`.
- **세계:** U32 `anomalyWorld`를 가져다 쓴다(고치지 않음). 인텐트 2,000개, 스페이스 200개, asOf가 정시다. 특이점 서비스는 U32 `anomaly-doors`로 만든다. 브리핑 재료 문은 `tests/u33-briefing-thread/fixtures/briefing-doors.ts`가 같은 세계에서 만든다. `runs`가 든 타임라인을 주는 U4 문과 U3·U5·U6·U9·U10 문이다(3절 끝). 스페이스 범위의 최악을 보려고, 같은 인텐트 2,000개를 한 스페이스에 묶은 변형 스냅샷도 이 단위 fixture에서 만든다.
- **cold:** 회마다 새 `AnomalyService`·새 `BriefingService`와 새 스냅샷 id다. 재료 문의 슬롯은 찬 상태다(U32 cold 정의와 같음). **warm:** 같은 서비스·같은 스냅샷에서 다시 부른다.

| 시험 | 한도(로컬, CI는 2배) | 요구 |
|---|---|---|
| GET 스페이스·인텐트 범위(ready) cold / warm | 1,000ms / 300ms | NFR1.331 |
| 스페이스 하나에 2,000 인텐트 GET cold / warm | 1,000ms / 300ms | NFR1.331, NFR1.336 |
| 캐시 적중 GET done, POST 200 done (warm) | 300ms | NFR1.332 |
| POST 202 (느린 가짜 — 응답 5초) warm / cold | 300ms / 1,000ms | NFR1.333 |
| `buildFactPack` 상한 150개 입력, `verifyBriefing` 문장 14개 | 각 20ms | NFR1.334 |
| 시작 색인 200개(임시 앱 데이터 폴더에 47KB 항목 200개) | 200ms | NFR1.338 |

- 세계가 실제로 상한을 지나는지 첫머리에서 단언한다. 2,000 인텐트 스페이스의 묶음은 사실 150개이고, 특이점·합계·인텐트 행이 모두 들어 있다.
- 202 시험은 응답 시각에 가짜 호출이 아직 끝나지 않았음(호출 시작 1, 완료 0)을 함께 단언한다.
- "작업 중 다른 GET이 응답함"과 "작업 중 GET은 재료 문을 부르지 않음"은 시간을 재지 않는 서버 시험이다(NFR1.333, NFR1.339).

## 6. 진입 묶음과 지연 청크 (NFR8.331~8.333)

**청크 결정 — 새 청크 `briefing`:**

| 안 | 좋은 점 | 나쁜 점 |
|---|---|---|
| A. `anomalies` 청크에 합침 | 설정 변경 없음 | 대시보드 개수 자리(`AnomalyCount`)도 브리핑 코드를 받는다. U36이 카드를 키우면 특이점 청크 한도가 함께 흔들린다 |
| **B. 새 청크 `briefing` (고름)** | 예산이 따로 보인다. 대시보드 개수 자리는 지금 크기 그대로다 | vite 그룹 하나와 check-bundle 줄 하나가 는다 |

- 웹 브리핑 파일은 `src/web/u11-briefing/briefing/` 아래에 둔다. `vite.config.ts`에 `isBriefingModule(id)`(그 폴더)로 그룹 `briefing`을 더한다. `isAnomaliesModule`은 그 폴더를 뺀다. `priority`·`includeDependenciesRecursively`는 다른 지연 청크와 같다.
- `BriefingSlot`은 꺼짐 상태에서 `AnomalySlot`을 그린다. 그래서 `briefing` 청크는 `anomalies` 청크를 정적으로 가져온다. check-bundle의 경로 크기(`lazyPathGzipBytes`)는 두 청크를 합해 센다.
- `scripts/check-bundle.mjs`에 `BRIEFING_CHUNK = 'briefing'`과 `BRIEFING_LIMIT_BYTES = 16_384`(시작값)를 더하고 `CHART_CHUNKS`에 넣는다. 어림 경로는 anomalies 3,453B + 브리핑 약 5,000B다. 실측 뒤 U21처럼 줄인다.

**진입에 드는 것:**

- `boundary.tsx`의 두 자리 불러오기 함수가 `import('./AnomalySlot.tsx')` 대신 `import('./briefing/BriefingSlot.tsx')`를 부른다. 대시보드 개수 자리는 그대로다.
- **진입 문구는 새로 만들지 않는다.** 두 자리의 LazyPlace 문구(불러오는 중·실패·다시 시도)는 지금 `u11.anomalies.*` 셋을 그대로 쓴다. 꺼짐이면 그 자리가 특이점 목록이기 때문이다. 시험 id(`anomaly-place-loading`·`anomaly-place-failed`)도 그대로다. 그래서 NFR8.332의 "자리 문구를 지연 청크로 옮김"은 처음부터 적용된 상태다.
- 지연 문구(`u11.briefing.` 접두사)는 `messages.ts`(진입)의 `bundlesOf`로 만든다. 지금 그 함수는 접두사가 `u11.anomalies.`로 고정이라, 선택 인자 `prefix`(기본값은 지금 값)를 더한다. 이 몇 바이트도 진입에 든다.
- 어림 진입 증가는 +30~150B다(불러오기 경로 글자, 내보내기 이름, `prefix` 인자).

**꺼짐 상태의 그림(검토 Minor).** `BriefingSlot`은 상태 조회 응답을 기다리는 동안 `AnomalySlot`을 바로 그린다. 특이점 요청은 상태 조회와 함께 나간다. 응답이 `off`면 그대로 두고, `off`가 아니면 카드로 바꾼다. 그래서 U33의 기본 실행(모두 off)에서 특이점 목록은 지금보다 청크 하나를 더 기다릴 뿐, 상태 조회를 기다리지 않는다. U32 화면 시험은 기다리는 청크가 `briefing`으로 바뀔 수 있다. 바뀌면 기대값만 고치고 단언 수는 그대로 둔다. ready 이상(시험 전용 설정)에서는 목록이 잠깐 보였다가 카드로 바뀐다. 그 모양은 U36이 다듬는다.

**측정:** 코드 생성 첫 단계에서, 빈 `BriefingSlot`(AnomalySlot만 그림)과 `bundlesOf`의 `prefix` 인자를 넣고 빌드해 Node 26·22 진입 차이를 잰다. 판정은 Node 22다.

- +300B 이하: 그대로 간다.
- +300B 초과: 매니페스트로 진입에 새로 든 모듈을 찾아 지연 쪽으로 옮긴다(예: 공유 타입이 아닌 값 가져오기). 그 뒤 +600B 이하면 이유를 적고 진행하고, 넘으면 멈추고 묻는다(NFR8.332).

지금 여유는 4,268B(Node 22)다. 이 단위가 띠 상한을 다 써도 약 3,668B가 남는다.

**서버 코드:** 웹 묶음에 들지 않는다. 기존 `u11ServerWhole`(웹은 서버 u11을 가져오지 않음)과 `webServerImports` 규칙이 막는다. Bedrock 패키지 이름은 진입 금지 글자로도 막는다(security-design.md SC-8).

**화면 시간 한도(NFR1.335):** 브리핑 자리는 지연 청크라 대시보드 첫 표시와 화면 이동을 기다리게 하지 않는다. 기존 perf·e2e 시간 시험이 그대로 녹색이어야 한다.
