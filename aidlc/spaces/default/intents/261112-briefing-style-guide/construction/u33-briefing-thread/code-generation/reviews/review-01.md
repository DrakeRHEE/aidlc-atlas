## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Verdict Dictated:** no

이 검토는 자문(advisory) 한 번이다. 작업 트리(커밋 전)를 `git status`·`git diff`와 새 파일 전체로 읽었고, 시험·린트·타입 검사를 직접 돌렸다. 바깥 모델이나 네트워크는 부르지 않았다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | `src/server/u11-briefing/briefing/numbers.ts:41` (MASKS의 `/d{1,2}/d{1,2}/g`) | 날짜 `11/15`를 가리려고 둔 마스크가 "숫자 두 자리/숫자 두 자리" 꼴을 모두 숫자가 아닌 것으로 만든다. 직접 돌려 보니 근거 값이 `3 count` 하나뿐인데 "7/10 완료"와 "2/3 단계"가 검증을 통과했다. 이 단위의 사실 묶음에는 `u3.progress`의 완료 단계 수와 전체 단계 수가 들어 있어, 모델이 "5/9 단계"처럼 쓰는 것이 가장 자연스러운 문장이다. 그 분수의 두 숫자가 둘 다 검증 없이 통과한다. 근거에 없는 숫자는 문장을 버린다는 BR333.2의 핵심 약속에 구멍이다. 4.6절 표의 날짜 예(`11/15`)와 달리 코드는 모든 `N/M`을 가린다. | 날짜 마스크를 좁힌다. 예를 들어 월(1~12)과 일(1~31) 범위에 들고 앞뒤에 숫자가 이어지지 않을 때만 날짜로 본다. 그 밖의 `N/M`은 두 수를 따로 뽑아 맞춘다. "7/10 완료", 근거 3·10 → 7이 맞지 않아 버림, "3/10"은 남음 시험을 추가한다. 4.6절 표에 분수 행을 더한다. | New |
| R-02 | Major | `src/server/u11-briefing/briefing/numbers.ts:71-90`, `:102`, `:152` (한글 수사·영어 낱말·`d`) | 숫자를 뽑지 못해 검증이 건너뛰어지는 쓰기가 여러 개 있다. 직접 확인한 것: (1) "열두 개의", "스무 개", "삼백 건", "열한 건"은 근거가 `3 count`뿐이어도 통과한다(`KOREAN_SMALL`은 열 이하와 열 한 자리뿐이고 `SINO_TENS`는 십 단위까지만 본다). (2) "두 배 늘었다", "세 배"도 통과한다. 세는 말 목록에 `배`가 없다. (3) 전각 숫자 "９９ 건"과 아랍 인도 숫자 "٩٩ 건"이 통과한다. `d`는 아스키 숫자만 잡는다. (4) "eleven items", "twenty items", "a dozen items"가 통과한다. 영어는 one~ten만 본다. 고정 지시문이 쓰지 말라고 하지만, 모델이 어기면 막는 것은 이 검증기뿐이다. 반대로 "10만큼 늘었다"는 `MAN_AFTER`(`:66`)가 `만큼`의 `만`을 만(10,000)으로 읽어 10 → 100,000이 되어 맞는 문장이 버려진다. "no one is waiting"의 `one`도 숫자 1로 읽혀 버려진다. | 검증 전에 문장을 NFKC로 정규화하고(전각 숫자), 숫자 추출 정규식을 `p{Nd}` 기준으로 넓힌다. 한글 수사는 열~아흔아홉 구간(열한·열두·스물·스무·서른…)과 백·천 단위 한자어, 세는 말 `배`를 더한다. 영어는 eleven~twenty와 dozen·hundred 같은 낱말을 더한다. 한글 `만`·`천` 뒤에 `큼`·`천히` 같은 글자가 이어지면 단위로 보지 않는다. 위 문장들을 `numbers.test.ts` 표본에 넣는다. | New |
| R-03 | Minor | `src/server/u11-briefing/briefing/service.ts:799-803` (`enqueueWrite`), `:825-835` (`writeEntry`) | 실제 모드 메모리 칸(`real`)은 디스크 쓰기 뒤의 `prune('real')`로만 정리된다. 그래서 디스크 캐시가 꺼진 경우(`briefings`가 링크이거나 폴더가 아님, `disk === null`)와 쓰기가 계속 실패하는 경우에는 `real` 칸이 30일·200개·20 MB 한도 없이 자란다. 샘플 칸은 `finish`에서 `pruneMemory('sample')`를 직접 부르는데(`:717`) 실제 칸에는 그 호출이 없다. scalability-design.md 3절의 "쓰기마다 정리"와 어긋난다. 사용자가 손으로 만들기 때문에 자라는 속도는 느리지만 한도는 보장되지 않는다. | `finish`에서 슬롯 이름과 상관없이 메모리 정리를 한 번 부른다(`real`은 디스크 삭제만 `diskOn`일 때). 디스크를 끈 상태로 201개를 넣는 시험을 추가한다. | New |
| R-04 | Minor | `src/server/u11-briefing/briefing/service.ts:463`, `:469-487` (`generate`) | 켜짐 판정(`enabledFor`)은 첫 스냅샷의 데이터 모드로 한 번만 하고, `await this.buildPack(...)` 뒤에 새로 읽은 스냅샷의 모드로 작업을 시작할 때는 다시 묻지 않는다. 검증 가짜 스위치(`ATLAS_E2E_FAKE_BRIEFING=1`)가 켜진 프로세스에서 이 틈에 데모 → 실제로 바뀌면 가짜 포트가 실제 모드 작업으로 돌고, 모델 이름 `fake`인 결과가 `real` 칸과 디스크에 들어간다. 시험용 환경 변수가 있어야 하고 틈도 짧아 실제 위험은 작지만, SC-7의 "샘플 모드에서만"을 코드가 보장하지는 못한다. | `snapshot`을 다시 읽은 뒤(`:469` 근처) `enabledFor(snapshot.dataMode)`를 한 번 더 확인하고, 꺼졌으면 `offAnswer`를 돌려준다. 같은 방식으로 `state()`(`:452`)도 맞춘다. | New |
| R-05 | Minor | `src/server/u11-briefing/briefing/service.ts:359-362` (`startLoading`), `:425-428` (`loaded`) | `loading` 약속은 한 번 만들어 계속 쓰는데 거부(rejection)를 잡지 않는다. `loadAll`이 예상 못 한 예외(예: `decodeEntry`가 `Reject`가 아닌 오류를 다시 던지는 경우)로 거부되면, `waitAtMost`의 `Promise.race`가 매 요청마다 같은 거부를 던져 GET·POST가 모두 실패하고 다시 풀릴 길이 없다. 지금 코드에서 그 경로는 찾지 못했지만 방어선이 없다. | `startLoading`에서 `loadAll()`을 `try/catch`로 감싸 `unreadable`을 한 줄 남기고 `diskOn = false`로 두어 메모리만 쓰게 한다. | New |
| R-06 | Minor | `src/server/u11-briefing/briefing/service.ts:431-438` (`close`) | `close()`가 닫힘 표시를 남기지 않는다. 닫는 도중 이미 받은 POST가 `await` 뒤에 `start`에 닿으면 새 작업과 타이머(`unref`)가 닫힌 서비스에 등록되고, 그 작업은 가짜가 아닌 실제 포트도 부를 수 있다. 앱이 곧 끝나므로 영향은 작다. | `closed` 표시를 두고 `generate`가 등록 직전에 확인하게 한다. 또는 Fastify `close` 뒤에 `briefings.close()`가 오는 순서를 `main.ts`에서 확인하는 시험을 둔다. | New |
| R-07 | Minor | `src/web/u11-briefing/briefing/BriefingCard.tsx:171-173` | 만드는 중(`generating`) 표시는 `StatusIndicator type="loading"`뿐이고 알림 영역(`role="status"` 또는 `aria-live`)이 없다. 화면 읽기 프로그램 사용자는 1초 폴링 끝에 카드가 `done`이나 `failed`로 바뀌어도 알 수 없다. axe는 이를 잡지 못한다. 또 근거 목록의 열거값(`high`, `traced` 등)은 번역 없이 원문 그대로 보인다(`BriefingSentence.tsx:19-24`). | 상태가 바뀌는 자리에 `aria-live="polite"` 영역을 두고 "브리핑이 만들어졌습니다"·"실패했습니다"를 알린다. 열거값 번역은 U36 범위로 남기려면 코드 요약에 적는다. | New |
| R-08 | Minor | `aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u33-briefing-thread/code-generation/code-summary.md` 10절, 11절 | 푸시 전 어림이 약 37분 20초로 37분선을 넘는다고 스스로 적었다. 계획대로 푸시 전에 요청자에게 e2e 나누기를 물어야 한다. 11절에는 쉘 쓰기(`sed -i`)와 출력 버리기 같은 작업 규칙 위반이 적혀 있다. 코드에는 영향이 없고 고쳐 확정했다고 하니 기록 확인만 필요하다. | 푸시 전에 요청자에게 CI 시간 어림과 e2e 나누기 여부를 묻는다. | New |

### 확인한 것 (결함 없음)

- **작업 색인·종료 경쟁**: `generate`의 `buildPack` 뒤 재조회부터 `start`의 등록까지 `await`가 없다(`service.ts:466-488`). `finish`는 동기이고 색인이 같은 작업(`token`)을 쥐고 있을 때만 일하며(`:678-681`), 감시 시간·늦은 응답·`close()` 뒤의 응답은 모두 버려진다. 시험(`service-jobs.test.ts`)이 두 POST 합치기, 늦은 답 버리기, close를 덮는다.
- **키·해시**: `keyIdOf`는 여섯 값을 JSON 배열로 직렬화해 SHA-256 앞 32자를 쓰고(`key.ts:22-35`), `packHashOf`는 asOf를 뺀 키 정렬 JSON이다(`fact-pack.ts:396-405`). 시간 값은 `asOfHour`로 다시 계산하므로(`materials.ts:179-201`) 같은 시간대 안에서는 재읽기로 키가 바뀌지 않는다.
- **캐시 읽기**: `decodeEntry`는 `JSON.parse`(reviver 없음) 뒤 `Object.keys`로 알려진 필드만 받고 새 객체로 복사한다. `__proto__` 같은 키는 `unknown-field`가 된다. 파일 이름과 다시 만든 키 id가 다르면 `key-mismatch`다(`cache-codec.ts:78-217`).
- **디스크 쓰기**: `wx` 0600 → fsync → `isCurrent()` → rename → 폴더 fsync 순서이고, 메모리에서 빠진 항목은 쓰지 않는다(`briefing-cache.ts:186-209`, `service.ts:805-823`). 링크·폴더 아님은 캐시를 끈다.
- **로그**: 로그 객체는 닫힌 `BriefingLog` 형식 하나이고 키는 앞 8글자, 오류는 `errorFields`의 이름과 안전한 코드뿐이다. 범위 키·라벨·묶음·지시문·출력이 로그로 가는 길은 찾지 못했다. 요청 로깅은 앱 수준에서 꺼져 있다(`app.ts:184`).
- **편차 1(닫힌 본문 검사)**: 타당하다. Fastify 기본 검증기는 모르는 필드를 지우고 타입을 바꿔 넣으므로, 원본 본문을 이름 목록·타입으로 직접 보는 쪽이 SC-1의 "거부" 의도에 맞다. 415·413·`__proto__` 거부(Fastify 기본 파서)와 400 필드 이름만 돌려주는 것도 맞다(`routes.ts:77-125`).
- **ESLint Bedrock 경계**: 저장소의 모든 `.ts`·`.tsx` 1,155개에 대해 `calculateConfigForFile`로 확인했더니 예외 파일을 뺀 전부가 두 규칙(`no-restricted-imports`, `no-restricted-syntax`)에 Bedrock 패키지를 담고 있고, `bedrock-client.ts`만 빠져 있다(`bedrock-client.tsx`와 대소문자만 다른 `Bedrock-client.ts`는 막힌다). `.js`·`.mjs`는 `check-bundle.mjs` 글자 검사로 막는 편차 9가 설명되어 있다.
- **React 글자 자식**: 카드·문장·근거 모두 글자 자식이고 `dangerouslySetInnerHTML`이나 마크다운 렌더가 없다. [근거] 버튼은 `aria-expanded`와 문장 위치 이름(`안건 2의 근거`)을 갖는다.
- **기존 시험 약화 여부**: 코드 요약 7절의 단언 수 표(전 = 후)와 `git diff tests/`가 일치한다. 바뀐 것은 개수(62→67, 50→52, 8→9, 금지 글자 2→4)와 `import('./AnomalySlot.tsx')` → `import('./briefing/BriefingSlot.tsx')`뿐이고 단언은 줄지 않았다.
- **번역 규칙 일부 확인**: "12.3시간"/"13시간", "72시간 → 3일", "36시간 → 1.5일", "0.4 ratio → 40%", "5.2 pct → 5.2%p 버림", "476 cents → $4.76", "1.2만/1만 2천/12k", "3~5건 버림", `U33`·`f-12`·날짜·시각·`1.2.3` 마스크는 4.6절 표대로 동작했다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run --project server tests/u33-briefing-thread tests/u32-anomalies` | 31 파일, 246개 통과 | 코드 요약의 단위 한정 실행과 일치. 위 숫자 구멍은 이 시험들이 잡지 못하는 경우다 |
| `npm run lint` (ESLint + Prettier) | 통과 | 경계 메시지 52, 서식 통과 |
| `npm run typecheck` (server·web·root) | 통과 | 오류 없음 |
| 전체 1,155개 `.ts`·`.tsx`의 Bedrock 경계 설정 계산 | 예외 파일 외 위반 0 | 경계가 모든 린트 대상을 덮는다 |
| `numbers.ts` 직접 호출(표본 약 60개) | 위 두 Major 재현 | 분수 마스크, 열두·스무·두 배·전각 숫자·eleven가 검증 없이 통과 |

### Summary

작업 색인·종료 경쟁, 캐시 쓰기·읽기, 로그 닫힘, Bedrock 경계, 텍스트 전용 렌더, 닫힌 본문 검사는 설계대로이고 시험이 받친다. 가장 큰 우려는 숫자 검증기가 분수(`N/M`)와 일부 한글·전각·영어 수 표기를 숫자로 보지 않아 근거 없는 숫자가 문장에 남을 수 있다는 점이고, 단계 수를 말하는 문장에서 쉽게 일어나므로 승인 전에 고치는 것을 권한다. Major 2건(허용 한도 이내)이라 READY로 기록하지만, 이 둘은 수정 뒤 `numbers.test.ts` 표본에 위 문장들을 넣어 닫아야 한다.
