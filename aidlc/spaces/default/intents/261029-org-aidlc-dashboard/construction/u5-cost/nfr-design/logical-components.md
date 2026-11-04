# 논리 구성 요소 — U5 비용

> 입력: `construction/u5-cost/nfr-requirements/`(tech-stack-decisions.md 경계 규칙, 다른 요구 문서), `construction/u5-cost/functional-design/functional-spec.md`(W22~W25), `inception/domain-design/components.md`(CostLedger, WebUI), `inception/contract-design/contract-summary.md`(C6, C9, C11, C13), 지금 코드(`src/server/snapshot/index.ts` SnapshotStore, `src/server/u3-hierarchy-people/directory.ts` C11, `src/shared/contracts/status-group.ts`, `src/web/u3-hierarchy-people/slots.tsx`).
>
> U1~U4 구성 요소(HTTP 경계, 스냅샷, 다시 읽기, 앱 설정, 기록 읽기, 계층·사람, 숫자 자리, 앱 틀)는 그대로 쓰고 아래를 더한다. 다른 단위 파일은 고치지 않는다(설정 파일 `eslint.config.js`·`vitest.config.ts`, `src/server/main.ts` 등록 한 줄은 예외, U4와 같음).

| 논리 구성 요소 | 위치 | 도메인 구성 요소 | 하는 일 | 실패 영역 |
|---|---|---|---|---|
| 금액 | `src/server/u5-cost/ledger/money.ts` | CostLedger | 글자 → 센트(BR36.3 정규식, 10^10 상한, 안전 정수), 센트 → '4.76'·'-0.01' 글자, 안전 합산 | 없음(계산만) |
| 필드 읽기 | `ledger/fields.ts` | CostLedger | Cost USD·By Model·By Agent·Tokens 해석(BR36.3~BR36.5), 깨진 수 | 항목 하나 |
| 단계 비용 묶음 | `ledger/stage-costs.ts` | CostLedger | 인텐트마다 STAGE_COMPLETED 모으기, (클론, 단계) 마지막 하나(BR36.2), 줄어든 누적값 수, 끝난 단계 유무, no-info 이유 재료(BR37.2) — 기간과 무관 | 인텐트 하나(깨진 항목은 세고 계속) |
| 기간 | `ledger/period.ts` | CostLedger | 날짜 변환기 하나(`Intl.DateTimeFormat`, 시간대 주입), from·to 검사, 단계 비용 → 기간 안 여부(BR38.1) | 없음 |
| 합계 | `ledger/summary.ts` | CostLedger | 인텐트 상태 셋(BR37.1), 제외 건수와 이유(BR37.3), 줄(BR40.1), 순위(BR40.2), 몫·비율·반올림 차이(BR39) — 순수 함수 `summarize(bundle, intents, scope, period, page)` | 요청 하나 |
| 비용 묶음 캐시 + 창구 | `src/server/u5-cost/index.ts` | CostLedger | 열쇠 snapshotId 한 칸(이전 칸 버림, NFR1.51), 묶음 만들기와 `cost-built`/`cost-slow` 로그, 계층 받기(C11 `listIntents`)와 스냅샷 맞추기(아래), U7·U8용 `costSummary(...)` | 요청 하나 |
| U5 API | `src/server/u5-cost/routes.ts`, `register.ts` | WebUI(서버) | `GET /cost/summary`, `GET /cost/intents`, 스키마·400·404 모양, meta(page, timeZone, 깨진 수) | 요청 하나 |
| 비용 화면 | `src/web/u5-cost/CostPage.tsx` (`/cost`, 메뉴 "비용") + `PeriodPicker.tsx`, `ScopePicker.tsx`, `CostTable.tsx`, `Ranking.tsx`, `ShareBars.tsx` | WebUI | BR41.1~BR41.5. 주소 query(기간·범위·page) | 화면 하나 |
| 비용 칸 | `src/web/u5-cost/slots/CostSlots.tsx`, `slots/intent-cost-loader.ts` + `register.ts` | WebUI | C13 자리 넷(dashboard.card.cost, project.summary.cost, space.intentList.cost, intentList.cost). 목록 칸은 자기 줄의 키만 받으므로(`slots.tsx` `contextOf(item)`), 같은 틱에 들어온 키를 모으는 **배치 로더**가 묶는다: 칸이 `load(intentKey)`를 부르면 키를 대기열에 넣고 마이크로태스크 끝에 중복을 지운 뒤 50개·8,000자 단위로 `/cost/intents`를 한 번씩 부른다. 결과는 `${intentKey}#${dataVersion}`(앱 틀의 `dataVersion`, U4 `use-load.ts`의 `fullKey`와 같은 방식)을 열쇠로 한 Map에 두어 같은 데이터 버전 안에서 다시 부르지 않는다. 응답 meta의 snapshotId는 확인용으로만 쓴다. 화면을 떠난 칸은 무시 깃발(U4 `use-load.ts`의 `active`와 같은 방식, AbortController 없음)로 결과를 버린다. U4 파일은 import하지 않고 U5 안에 같은 방식으로 둔다(다른 단위 파일 의존 금지) (BR42.1) | 자리 하나(실패하면 그 칸만 '불러오지 못함') |
| 화면 글자·형식 | `src/web/u5-cost/{messages,format,paths,api}.ts` | WebUI | `u5.*` ko·en, '$1,234.56*', 주소 만들기(encodeURIComponent, U3 `paths.ts` 함수 재사용) | 없음 |

## 계층과 스냅샷 맞추기

비용 묶음은 스냅샷 하나에서 만들고, 인텐트의 소속·하니스·상태는 요청 때 C11 `listIntents()`로 받는다(U3가 자기 캐시로 빠르게 준다). 다시 읽기가 그 사이에 스냅샷을 바꾸면 둘이 어긋날 수 있다. 그래서 `index.ts`는 U4 `index.ts`와 같은 방식을 쓴다: `snapshotStore.get().snapshotId` 확인 → `await listIntents()` → 다시 확인, 다르면 처음부터(최대 5번). 묶음은 snapshotId만 열쇠로 하므로 조직 지정이 바뀌어도 다시 만들 필요가 없다(소속은 요청 때 받음, NFR6.43).

```text
for attempt in 1..5:
  id = store.get().snapshotId
  intents = await directory.listIntents()
  if store.get().snapshotId == id:
    bundle = cache.get(id) ?? build(store.get())   # 동기, 사이에 await 없음
    return summarize(bundle, intents, scope, period, page)
throw new HttpError(409, 'READ_IN_PROGRESS')   # U1 기존 오류 코드·문구 그대로
```

5번 모두 스냅샷이 바뀌면(다시 읽기가 연달아 끝나는 드문 경우) 기존 C1 오류 `409 READ_IN_PROGRESS`('기록을 읽는 중입니다. 잠시 뒤에 다시 시도하세요.')를 돌려준다. U1 `errors.ts`·`app.ts`는 고치지 않는다. 화면은 비용 화면에서는 U1 오류 문구를, 칸에서는 '불러오지 못함'을 보인다. 시험: 스냅샷을 매번 바꾸는 가짜 저장소로 5번 뒤 409.

## 경계 규칙

- 비용 필드 해석·금액 계산은 `src/server/u5-cost/ledger/`에만(NFR11.7). 다른 단위는 `src/server/u5-cost/index.ts`(`costSummary`)만 import한다.
- ESLint 블록(평면 설정은 같은 파일에 맞는 뒤 블록이 앞 블록의 같은 규칙을 통째로 바꾸므로 목록을 모두 다시 적는다):
  1. `src/server/u5-cost/**`: `no-restricted-imports` — `paths`에 U1~U4 블록의 프로세스·쓰기 fs 목록 + 읽기 fs(`fs`, `node:fs`, `fs/promises`, `node:fs/promises`) + 네트워크(`http`, `https`, `net`, `dgram`, `tls`, `dns`와 각 `node:` 형제, `undici`, `isomorphic-git`), `patterns`에 U4 블록과 같은 네 개(u3 내부, time-rules 내부 등). `no-restricted-globals` — `fetch`, `XMLHttpRequest`, `WebSocket`. `no-restricted-syntax` — U4 블록과 같은 동적 로드·RegExp 금지(U5는 정규식 리터럴 하나(BR36.3)를 `money.ts`에 상수로 두고, 런타임 `new RegExp`만 금지).
  2. `src/server/u5-cost/ledger/**`: 1의 `no-restricted-syntax`에 U4 `clockSelectors`(`Date.now`, 인자 없는 `new Date()`)를 더한 목록.
  3. 그 밖의 `src/server/u[4-8]-*/**`(U5 제외)·`src/web/**`: 기존 `patterns`에 `**/server/u5-cost/*`와 `**/server/u5-cost/**` 금지를 더하고 `**/server/u5-cost/index.ts`만 허용한다(허용 목록 방식). 시험: 다른 단위 폴더에서 `u5-cost/register.ts`·`ledger/money.ts` import는 실패, `index.ts`는 통과.
  확인: 규칙을 어기는 임시 파일을 ESLint API로 검사하는 시험(U4 `lint-boundaries.test.ts` 방식).
- 계층은 U3 C11로만. 인텐트 상세로 가는 주소는 U4 경로(`/intents/:intentKey`) 글자만 쓴다(U4 코드 import 없음).
- 진행 중 판정은 공유 `src/shared/contracts/status-group.ts`를 쓴다(U3와 같은 규칙).

## 공유 자원

| 자원 | 소유 | 쓰는 곳 | 접근 |
|---|---|---|---|
| 비용 묶음 | U5 | U5 API, 뒤의 U7·U8(`costSummary`) | 얼린 객체, snapshotId마다 하나 |
| 숫자 자리 | U3 (C13) | U5가 4개 채움 | 등록 파일 |
| 스냅샷 | U2 | U5 | 읽기만 |
| 계층 | U3 (C11) | U5 | `listIntents()` |

## Assumptions & Open Questions

None.
