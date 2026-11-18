# 성능 설계 — U36 u36-briefing-controls

> 입력:
> - 이 단위 NFR 요구 `nfr-requirements/performance-requirements.md`(NFR1.361~1.365, NFR8.361~8.364, NFR10.361~10.363, 검토 반영판), `scalability-requirements.md`(NFR1.366~1.369)
> - 기능 설계 `functional-design/{rules,functional-spec}.md`(BR364~BR368)
> - 계약 C50~C53
> - 지금 코드(2026-11-17 조사)
>   - `service.ts`: `generate` 647~683. 합류는 `jobs.get`(652·662)이고 656~681 사이에 await가 없다. `start` 842~882는 `jobs.set` 866, `clock.defer` 880을 거쳐 `call()` 884~900에서 포트를 부른다. 모델 설정은 `modelFor`(686~690)가 `start` 전에 만든다.
>   - `app-settings/sections.ts`: 섹션마다 Promise 사슬 하나(`enqueue` 151~159), `writeNow` 209~230(원자적 쓰기), 기억 사본 재사용(251~253)
>   - `scripts/check-bundle.mjs`: `checkChartChunks`(371~378)는 진입 모듈이 `import()`로 부르는 청크만 받는다
>   - `vite.config.ts` 그룹: `briefing`(441, `/u11-briefing/briefing/` 아래 전부), `briefing-settings`(459, `settings/`에서 `boundary.tsx` 뺀 것), `glossary`(468)
>   - perf: `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts`(`medianOf`, `FACTOR`, `briefingWorld()`)
> - U43 실측(Node 22·24): 진입 705,738B, `briefing` 경로 9,811B, `briefing-settings` 경로 3,135B

## PD-1. 보내기 경로의 순서와 시간 (NFR1.362, BR365.1)

POST의 (1)~(11)은 지금처럼 한 동기 구간이다. 묶음 빌드 뒤에는 await가 없다.

| 단계 | 하는 일 | 시간 |
|---|---|---|
| (8)~(10) | 동의 판정(기억 사본), 장부 셈(기억 배열), `estimateTokens` 한 번 | 1ms 안팎 |
| (11) | 장부 기억 배열에 지금 시각을 더하고 작업 칸을 등록(`jobs.set`). 그다음 202 | 동기 |
| (12) | 장부 섹션 쓰기를 큐에 넣고 기다린다 | 202 뒤라 응답 시간에 들지 않는다 |
| (13) | 두 저장소의 `current()`를 같은 틱에 읽어 값 한 벌을 만든다 | 동기 |
| (14) | 그 값 한 벌의 모델 설정으로 `call()` | U35 그대로 |

- 지금 `start`는 `clock.defer`로 포트 호출을 미룬다. U36은 그 미룬 자리 앞에 (12)·(13)을 둔다. 순서는 `start` → `jobs.set` → 202 → defer 안에서 `await ledger.persist()` → 다시 확인 → `call()`이다.
- (13)의 '한 번 읽기'는 파일이 아니라 두 저장소의 기억 사본을 같은 틱에 읽는 것이다. 저장소의 사본은 파일 쓰기가 성공한 뒤에 바뀐다(검토 Minor 1). PUT은 `briefing`을 먼저, `briefing-controls`를 나중에 쓴다. 그 사이에 읽으면 '새 받는 곳 + 옛 동의'가 보이고, 순수 `consentStateOf`가 needs-renewal로 판정해 보내지 않는다(실패에 닫힌 판정). 그래서 동의하지 않은 받는 곳으로 나가는 조합은 생기지 않는다.
- **(13)의 대조(검토 Major 1).** 작업은 시작할 때 셋을 정해 둔다. 받는 곳(프로필·리전·모델), 모드(`briefingModeOf`), 그리고 그것으로 만든 캐시 열쇠와 포트다. (13)은 값 한 벌의 받는 곳과 지금 스냅샷의 모드를 작업의 것과 대조한다. 하나라도 다르면 보내지 않는다(PD-1a). 모델이 바뀌었는데 옛 열쇠로 캐시되거나, 모드가 바뀌었는데 실제 포트로 나가는 일이 없다. 같으면 작업이 이미 가진 모델 설정·포트·열쇠로 `call()`한다.

### PD-1a. 보내기 전에 끝나는 길 (검토 Major 2)

`abortBeforeSend(job, reason)` 하나로 모은다. 하는 일은 넷이다. 장부에서 그 항목을 지우고 쓴다(`release` → `persist`). 포트를 부르지 않는다. 작업 칸을 지운다. `briefing-send-aborted`(reason) 한 줄을 남긴다.

| reason | 언제 | 결과(GET이 보는 것) | 실패 기억 |
|---|---|---|---|
| `disabled` | (13)에서 꺼짐 | off | 없음 |
| `consent` | (13)에서 동의가 valid 아님 | ready | 없음 |
| `recipient-changed` | (13)에서 받는 곳이 작업의 것과 다름 | ready | 없음 |
| `mode-changed` | (13)에서 모드가 작업의 것과 다름 | 지금 모드의 상태 | 없음 |
| `closed` | 장부 쓰기 동안 서비스가 닫힘(`close`) | — | 없음 |
| `timeout` | 장부 쓰기 동안 작업 감시 시간이 다 됨 | failed timeout(U35 코드, 화면 안내 그대로) | 있음(15분). 보내지 않았으므로 장부에서 지운다 |

장부 쓰기 실패(BR366.4)는 이 표가 아니라 RD-1을 따른다(failed service-error, 실패 기억). 합류한 요청도 같은 결과를 받는다.

## PD-2. 미리보기 (NFR1.361, NFR1.366)

- `BriefingService.preview(scope, lang)`는 GET `/briefings`와 같은 묶음 빌드(`buildPack`)를 쓴다. 더하는 계산은 셋이다. 동의 판정, 장부 셈, 그리고 요청 전체 글자의 `estimateTokens`다. 요청 전체 글자는 지시문, `dataTextOf({lang, pack})`, 출력 모양 JSON이다.
- 지시문과 출력 모양 JSON은 고정이라 앱이 켤 때 한 번 재 둔 길이를 쓴다. 데이터 영역만 요청마다 잰다.
- 응답의 pack은 들여쓰기 없는 값 그대로다. 들여쓰기는 모달이 펼칠 때 `JSON.stringify(pack, null, 2)`로 한다.
- perf: U33 perf 파일에 항목 셋을 더한다. 새 perf 파일은 없고 10개 그대로다.
  - (a) 미리보기 cold·warm: `briefingWorld()`, 2,000 인텐트
  - (b) 막힘 POST warm
  - (c) 샘플 POST cold·warm: 고른 인텐트
  - 예열 1회, 5회 중앙값, `FACTOR` ×2(CI)다.

## PD-3. 진입 묶음 (NFR8.361)

판정선은 기준 + 400B다. 지금 기준이면 706,138B다.

| 진입에 드는 것 | 자리 | 어림 |
|---|---|---|
| 동의 모달 청크의 불러오기 함수와 지도 줄 | `src/web/u11-briefing/settings/boundary.tsx`(진입) | +60~120B |
| 막힘 코드 이름 | 없음. 카드 문구(`briefing/briefing-messages.ts`)는 `briefing` 청크 | 0 |
| 자리 등록 줄 | 바꾸지 않음 | 0 |
| **합계** | | **+60~120B** |

`checkChartChunks`는 진입 모듈의 `import()`로 불리는 청크만 받는다. 그래서 동의 모달의 `import()`는 지연 청크(`briefing-settings`) 안이 아니라 진입 파일 `settings/boundary.tsx`에 둔다. 불러오기 함수는 설정 부분에 속성으로 넘긴다(LC-20·LC-22). `ConsentModal.tsx`는 `settings/`의 다른 파일을 정적으로 가져오지 않는다(검토 Minor 2). 가져오면 `briefing-settings` 청크가 `briefing-consent` 경로 크기에 함께 잡혀 4,096B를 넘는다. 받는 곳·문구 같은 값은 속성으로 받고, 타입만 `import type`으로 가져온다.

## PD-4. 지연 청크 (NFR8.362·8.363)

| 청크 | 담는 것 | 한도 | 어림 |
|---|---|---|---|
| `briefing`(기존) | 카드 머리·본문 순서, 막힘 경고, 미리보기 모달(`briefing/PreviewModal.tsx`), 카드 문구 | 16,384B | 9,811 → 약 12,200~12,900B. 남는 몫 ≥ 3,400B(뒤 단위 몫 2,048B 이상) |
| `briefing-settings`(기존) | U35 설정 부분 + 스위치·상한 입력·동의 상태 줄과 그 문구 | 4,096B | 3,135 → 약 3,700~3,950B |
| `briefing-consent`(새) | `settings/ConsentModal.tsx`, `settings/consent-messages.ts` | 4,096B(출발) | 약 1,800~2,600B |

- **`briefing-preview`로 떼지 않는다.** 어림으로 `briefing` 경로에 2,048B 이상 남는다. 코드 생성 첫 빌드에서 잰다. 2,048B보다 작게 남으면 그때 `briefing-preview`로 뗀다. 그 `import()`는 진입 파일 `src/web/u11-briefing/boundary.tsx`에 둔다(PD-3과 같은 까닭).
- **변경(2026-11-17 코드 생성, 요청자 A):** 실측 `briefing-settings` 7,248B(Node 22·24)로 아래 경우가 났다. 요청자가 (a)에 더해 스위치를 `RadioGroup`(진입에 있음)으로 바꾸는 길을 골랐다.
  - 새 통제 부분과 동의 모달은 `briefing-controls` 청크다(`briefing-consent`의 새 이름). 불러오기는 진입 파일 `settings/boundary.tsx`에 그대로 둔다.
  - 설정 부분은 그 모듈을 한 번 불러와 통제 부분과 동의 모달을 함께 쓴다.
  - 한도는 둘 다 4,096B다. 새 청크가 넘으면 다시 묻는다.
- **`briefing-settings`가 4,096B를 넘으면** 요청자에게 먼저 묻는다(U41·U43 선례). 남은 961B는 스위치·입력·상태 줄과 ko·en 문구로 빠듯하다. 고를 길은 둘이다.
  - (a) 새 부분(스위치·상한·상태 줄)을 `briefing-consent` 청크로 옮기고 청크 이름을 `briefing-controls`로 바꾼다. 한도는 그대로다(추천).
  - (b) `briefing-settings`의 출발 한도를 바꾼다. NFR8.363('한도는 올리지 않는다')을 바꾸는 일이라, 요청자가 이 길을 고를 때만 변경 줄과 함께 한다(검토 Minor 3).
- **`vite.config.ts` 그룹**
  - `briefing-consent` 그룹 하나를 더한다(대상 두 파일).
  - `briefing-settings` 그룹의 대상에서 그 두 파일을 뺀다.
  - 우선순위와 `includeDependenciesRecursively: false`는 다른 그룹과 같다.
- **`check-bundle.mjs`**
  - `BRIEFING_CONSENT_CHUNK`·`BRIEFING_CONSENT_LIMIT_BYTES = 4_096`과 `CHART_CHUNKS` 줄을 더한다.
  - U13 `check-bundle-charts.test.ts`의 고정 빌드에 그 청크를 더한다(표 밖 기대값).

## PD-5. 샘플 (NFR1.363, NFR8.364)

- 샘플 파일은 앱을 켤 때 한 번 읽는다. 파일 읽기는 u7-demo의 몫이다(LC-7). u11-briefing 안에서는 파일을 읽지 못한다(ESLint).
- 읽은 원본은 `main.ts`가 서비스에 넘긴다. 서비스는 처음 쓸 때 한 번 순수 `parseSampleFile`로 풀어 `Map<"scopeKey|lang", SampleBriefing>`로 기억한다.
- POST마다 하는 일은 셋이다. 그 범위의 데모 묶음 빌드(GET과 같음), 검증기 한 번, 되돌리기 한 번이다. 시간은 GET + 수 ms다.
- 샘플 파일은 웹 묶음에 들지 않는다. 파일의 `marker` 값 `atlas-briefing-samples-v1`을 `SERVER_ONLY_TEXTS`에 더한다. 그러면 모든 웹 JS에 그 글자가 0건인지 검사된다. U35 시험의 정확한 목록 기대값도 고친다.

## PD-6. 횟수 장부 (NFR1.368, NFR10.361)

- 장부는 기억 배열(ISO 글자 목록, 많아야 200개)과 섹션 `briefing-usage` 하나다.
- 셈·당김·지움은 순수 `usage-window.ts`가 한다(LC-2).
- 기본값 20, 기간 1일, 최댓값 200은 같은 파일의 상수다(Q1 A).

## PD-7. ADR-U36-1 — 정한 것과 버린 대안

| 정한 것 | 버린 대안 | 까닭 |
|---|---|---|
| (11) 동기 구간에서 미리 적기 + 작업 칸 등록, 202 뒤에 쓰기 | 쓰기를 끝내고 작업 시작 | 쓰는 동안 합류가 깨지고, 두 번 보낼 수 있다(FD 검토 Major 1) |
| (13) 두 저장소의 기억 사본을 한 틱에 읽고, 작업이 정해 둔 받는 곳·모드와 대조 | (14)에서 설정을 다시 읽음, 또는 (13)에서 열쇠를 다시 만듦 | 다시 읽으면 동의하지 않은 받는 곳으로 나갈 틈이 생긴다(NFR 검토 R-02). 열쇠를 다시 만들면 합류한 요청과 열쇠가 어긋난다. 다르면 보내지 않는 쪽이 단순하다 |
| 동의 모달은 진입 파일이 부르는 새 청크 | 설정 청크 안에서 `import()` | `checkChartChunks`가 중첩된 지연 청크를 받지 않는다. 설정 청크에는 961B만 남았다 |
| 미리보기 모달은 `briefing` 청크 안 | 처음부터 `briefing-preview` | 남는 몫이 넉넉하고, 청크가 늘면 요청이 하나 는다 |
| 샘플 파일은 u7-demo가 읽어 넘김 | u11-briefing이 직접 읽음 | u11-briefing의 파일 읽기 금지 경계(ESLint)를 지킨다 |
