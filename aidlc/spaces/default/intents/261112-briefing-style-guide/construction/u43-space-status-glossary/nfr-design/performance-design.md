# 성능 설계 — U43 u43-space-status-glossary

> 입력:
> - 이 단위 NFR 요구 `nfr-requirements/performance-requirements.md`(NFR1.431~1.433, NFR8.431~8.433, NFR10.431, 검토 반영판), `scalability-requirements.md`
> - 기능 설계 `functional-design/functional-spec.md`
> - 계약 C49·C55·C61·C62
> - 지금 코드
>   - `src/server/u11-briefing/anomalies/service.ts`: `Memo { key, snapshotId, index }`, `MEMO_SLOTS` 2, `attempt`의 `listed` → `inFlight` 거르기(364~368행)
>   - `tests/u32-anomalies/server/perf/anomalies.perf.test.ts`(`anomalyWorld`)
>   - `scripts/check-bundle.mjs`, `vite.config.ts` `codeSplitting.groups`
> - U35 실측: 진입 705,019B, `anomalies` 경로 3,420B, `briefing` 경로 9,073B(Node 22·24)

## PD-1. 계산을 한 번만 (NFR1.431·1.432)

**메모 칸을 넓힌다.** 지금 `Memo`는 `{ key, snapshotId, index }`다. 여기에 `spaceCounts: Map<spaceKey, { inProgress, completed }>`를 더한다. 이 수는 `attempt`가 `listed`(걸러내기 전 전체 목록)를 읽은 그 자리에서 함께 센다. 그 뒤에 지금처럼 `inFlight`를 거른다.

**진행 중인 계산을 함께 쓴다.** 서비스에 `pending: Map<memoKey, Promise<Memo | RETRY>>`를 둔다.
- `attempt`가 메모를 찾지 못하면, 같은 열쇠의 `pending`이 있는지 먼저 본다. 있으면 그것을 기다린다. 없으면 계산을 시작하며 약속을 넣는다.
- 끝나면(성공·RETRY·오류 모두) `finally`에서 지운다. 지우기 전에 `pending.get(key)`가 **같은 약속일 때만** 지운다(검토 Minor).
- 기다린 쪽도 받은 메모의 `snapshotId`를 지금 스냅샷과 다시 비교한다. 다르면 `RETRY`다.
- `builds` 증가와 `anomalies-computed` 로그 줄은 공유 계산 안에 둔다. 그래서 기다린 쪽은 세지도 쓰지도 않는다.
- 그래서 대시보드가 `/anomalies`와 `/anomalies/spaces`를 동시에 불러도 `detectAnomalies`와 문 읽기는 한 번이다. 계산은 조직 전체 하나이므로 스코프가 다른 요청도 같은 약속을 기다릴 수 있다.
- 열쇠는 지금과 같다(스냅샷 id, 매핑 판, 모드, 기준 시각). 그래서 서로 다른 스냅샷의 계산은 섞이지 않는다.

**스페이스 목록.** 인텐트가 없는 스페이스도 카드가 있어야 한다(BR434.1). 스페이스 목록은 **스냅샷에서** 얻는다. `service.ts`의 `spacesOf(snapshot)`가 인텐트 없는 스페이스까지 이미 훑는다. 새 문(`listSpaces`)은 두지 않는다. 그래서 U3 파일과 main.ts는 바꾸지 않고, 목록은 같은 스냅샷 id 아래에 있다(검토 Major 1). 라벨은 스냅샷의 스페이스 표시 이름이다.

**판정.** 순수 `space-status.ts`가 `spaceStatusesOf({ spaces, spaceCounts, index, inProgressKeys, staleProjects })`로 C49 줄들을 만든다. 정렬까지 여기서 한다. 메모 칸 하나에 결과를 기억해 두므로 warm 요청은 직렬화만 한다.

| 구간 | 한도 몫(cold 1,000ms 안) | 근거 |
|---|---|---|
| 문 읽기·판정 | U32 그대로(공유) | 메모·`pending` 공유 |
| `listSpaces` + 상태 수 세기 | 20ms 이하 | 2,000 인텐트 한 번 훑기 |
| `spaceStatusesOf`(200 스페이스) | 10ms 이하 | 버킷 첫째 + 집합 찾기 + 정렬 |
| 직렬화(≤ 200KB) | 10ms 이하 | U32 선례 |

perf 항목은 U32 perf 파일 하나에 둘을 더한다. (a) `/anomalies/spaces` cold·warm, (b) 응답 바이트다. 세계는 `anomalyWorld`다. perf 파일은 10개 그대로다.

## PD-2. 진입 묶음 (NFR8.431)

판정선은 하나다. CI Node 22·24에서 **기준 + 400B**이고, 지금 기준이면 705,419B다.

**변경(2026-11-17 코드 생성, 요청자 A):** 실측은 705,737B(+718B)였다. 그래서 몫을 +750B로 넓히고, 판정선을 **705,769B**로 바꾼다. 아래 표는 어림으로 남겨 둔다.

| 진입에 드는 것 | 자리 | 어림 |
|---|---|---|
| GlossaryPopover 단추 부분(Popover·Button은 이미 진입) | `src/web/app-shell/visual/GlossaryPopover.tsx` | +150~200B |
| 단추 이름·불러오는 중·실패·다시 시도 문구 ko·en | app-shell 문구(진입) | +80~120B |
| `labelAddon` 속성 | `HeroMetricCard.tsx`, `MetricCard.tsx` | +20~40B |
| 히어로 네 곳의 단추 호출 | `HeroSlot.tsx`(진입) | +30~50B |
| SLOT_OWNERS 줄, `Dashboard.tsx` 자리 줄 | web-u3 | +20~30B |
| 문 파일 자리 감싸기, `register.ts` 줄 | `src/web/u11-briefing/boundary.tsx`, `register.ts` | +40~60B |
| 지렛대 칸 단추 호출(`LeverageCellFrame`, 진입) | `src/web/u10-value-insights/boundary.tsx` | +30~50B |
| **합계** | | **+370~550B** |

감사 가능성 카드(`GovernanceAssuranceCard.tsx`)는 `value-insights` 청크라 진입 밖이다. 지렛대 칸 틀(`LeverageCellFrame`, u10 `boundary.tsx`)은 진입이다(검토 Major 3).

**넘으면.** 윗단 어림이 몫(+400B)을 넘을 수 있다. 아래의 줄이는 방법은 각각 수십 B뿐이라 100B 넘게 남으면 메우지 못한다(검토 Minor). 그래서 첫 길은 요청자에게 몫을 넓힐지 묻는 것이다(U41 선례: 공용 여유에서). 둘째 길이 줄이기다.
1. 히어로 네 곳의 호출을 `HeroSlot` 안의 작은 함수 하나로 모은다.
2. 실패 문구를 짧게 한다('풀이를 불러오지 못함').
3. 접근 이름 틀을 기존 app-shell 문구 틀 규칙으로 바꾼다.

## PD-3. 청크 (NFR8.432·8.433)

| 청크 | 담는 것 | 한도 | 어림 |
|---|---|---|---|
| `anomalies`(기존) | TeamStatus 카드(`src/web/u11-briefing/anomalies/TeamStatus.tsx`)와 카드 문구 | 16,384B | 3,420 → 약 5,000~5,900B |
| `briefing` 경로(기존, `anomalies` 포함) | 위 + 근거 줄 단추 호출 | 16,384B | 9,073 → 약 10,700~11,700B, U36 몫 4,096B를 빼도 남음 |
| `glossary`(새) | `src/web/app-shell/visual/glossary-text.tsx` + `src/shared/glossary/glossary.ts` | 4,096B(출발) | 1~1.5KB |

**`team-status` 청크로 뗄지의 판정.** 코드 생성 첫 빌드에서 `briefing` 경로를 잰다. `16,384 − (briefing 경로)`가 4,096B보다 작으면 카드를 새 청크 `team-status`로 뗀다. 그때 `vite.config.ts` 그룹과 check-bundle 상수를 더한다. 어림으로는 떼지 않아도 된다.

**`glossary` 청크 설정.**
- `vite.config.ts` `codeSplitting.groups`에 `name: 'glossary'` 그룹을 하나 더한다. 대상 경로는 `glossary-text.tsx`와 `src/shared/glossary/glossary.ts`다.
- `check-bundle.mjs`에 `GLOSSARY_CHUNK`·`GLOSSARY_LIMIT_BYTES = 4_096`을 두고 `CHART_CHUNKS`에 줄을 더한다.
- 서버의 `term-of-source.ts`는 웹이 가져오지 않는다. 다만 `BriefingSentence.tsx`(briefing 청크)가 termId로 단추를 그릴 때, 표가 아니라 `glossary-text.tsx`의 지연 불러오기만 쓴다.
- 조건 둘(검토 Minor). (a) `visual/index.ts`는 `glossary-text.tsx`를 다시 내보내지 않는다. 내보내면 진입에 끌려온다. (b) 두 지연 청크가 함께 가져오는 모듈은 Vite가 공용 청크로 빼고, 그 청크는 양쪽 경로 크기에 함께 잡힌다(U35 `briefing-models` 선례). 그래서 `glossary-text.tsx`는 `anomalies`·`briefing` 청크가 정적으로 가져오지 않고, 늘 `import()`로만 부른다.

**진입 표지.** `ENTRY_FORBIDDEN_TEXTS`에 `atlas-glossary-v1`을 더한다. 표지는 `GLOSSARY` 객체 안의 `marker` 값이다(BR436.3). 그래서 표가 진입에 오면 함께 온다.

## PD-4. 다시 열기 (NFR3.432)

`GlossaryPopover`는 모듈 수준 변수 하나에 지연 불러오기 약속(`Promise<GlossaryTextModule>`)을 기억한다. 그래서 두 번째로 열 때나 다른 단추를 열 때는 다시 불러오지 않는다.
- 불러온 뒤에는 동기로 그린다. '불러오는 중'이 다시 뜨지 않는다.
- 실패하면 기억을 지운다. 그래서 [다시 시도]가 새로 불러온다.

## PD-5. 사실 묶음 (NFR10.431)

- `fact-pack.ts`의 `draft()`가 `termOf(source)`(`src/shared/glossary/term-of-source.ts`)를 부르고, 있으면 `termId`를 싣는다. 부르는 줄 하나만 더한다.
- `FACT_PACK_SCHEMA_VERSION`을 3으로 올린다.
- `termId`는 모델이 받는 묶음에도 실린다. 모델에게는 쓸 곳이 없는 값이라 토큰만 조금 는다(NFR10.431, 최악 약 +1,100). AC11.2.1이 "사실 묶음에 용어 id"를 요구하므로 싣는다. 지시문은 바꾸지 않으므로 `PROMPT_VERSION`은 `u34-1` 그대로다. 판 3이 이미 캐시 열쇠를 바꾼다(검토 Minor).
- 최악 시험: U35 `wire-request.test.ts`의 최악 묶음에 비용·가치 사실을 상한까지 채운 판을 하나 더한다. 모두 termId가 실린다. `estimateTokens` ≤ 40,000을 단언한다.

## PD-6. ADR-U43-1 — 정한 것과 버린 대안

| 정한 것 | 버린 대안 | 까닭 |
|---|---|---|
| 스페이스 목록은 스냅샷에서 | U3 디렉터리 문 `listSpaces` | 새 문은 U3 파일과 시험 가짜를 고쳐야 하고, 스냅샷 id 비교 밖에 놓인다 |
| 펼침 단추는 진입, 풀이는 `glossary` 청크 | 단추까지 지연 | 단추가 늦게 나타나면 히어로 라벨 줄의 배치가 흔들린다 |
| 카드는 `anomalies` 청크(조건부로 `team-status`) | 처음부터 새 청크 | 지금 `briefing` 경로 여유가 넉넉하고, 청크를 하나 더 늘리면 요청이 하나 는다 |
| 근거 줄 termId는 응답 때 정함 | 캐시 항목에 저장(코덱 판 3) | 저장하면 옛 앱이 디스크 파일을 못 읽어 되돌리기가 나빠진다 |
