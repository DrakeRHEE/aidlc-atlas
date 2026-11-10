# 코드 요약 — u26-trace-before

> 승인된 12단계 계획을 그대로 구현했다. 아래 "계획과의 편차"에 적은 것 외에는 계획·설계와 같다.
> 측정값은 전부 이 기계에서 실제로 돌려 얻은 값이다. 시험 데이터는 전부 지어낸 값이다(NFR4.261).

## 바꾼 파일

| 파일 | 성격 | 변경 |
|---|---|---|
| `src/shared/contracts/trace.ts` | 계약 | `TRACE_STATES`에 `'before-tracing'` 추가(C46). `*_REQUIRED_FIELDS`·기존 값 불변 |
| `src/server/u9-traceability/trace-state.ts` | 순수 | `TraceStateInput.codeGenReadUncertain` 추가, `decideTraceState`에 before-tracing 분기(BR241.2), 읽기 불확실성 파생 순수 함수 `deriveCodeGenReadUncertain`(BR241.5) |
| `src/server/u9-traceability/index.ts` | 조립 | 읽는 시점(`readChain`·`readSummary`)에서 두 불리언을 한 번 계산하는 `codeGenFlagsOf`, `IntentTraceSummary`·`EMPTY_SUMMARY`·`summaryOf`·`CachedChain`·`ChainWithCodeGen`·`cached()`·`chainOf`(재사용 맵 쓰기 포함)·`view()` 반환형·`summarize`의 LRU 적중 경로·`buildList`의 판정 입력에 `codeGenReadUncertain` 동승 |
| `src/server/u9-traceability/routes.ts` | 경계 | 추적 상세 응답의 판정 입력에 저장된 `codeGenReadUncertain` 전달(재계산 없음) |
| `src/web/u9-traceability/TraceListPage.tsx` | 화면 | before-tracing 줄 분기: 인텐트 열 이름 앞 중립 배지, 비율 세 칸 바 없는 보조 글자, 끊김 칸 보조 글자 |
| `src/web/u9-traceability/messages.ts` | 화면 | `u9.state.beforeTracing` — ko "도입 전" / en "Before tracing" |
| `vitest.config.ts` | 품질 | server include `tests/u26-trace-before/server/**/*.test.ts`, web include `tests/u26-trace-before/web/**/*.test.tsx`. PATH_TARGETS 변경 없음(39곳, `trace-state.ts` 소유 `u20-trace-chain`·95%) |

record-reader 변경 없음(NFR11.261), 새 의존 없음(`package.json`·`package-lock.json` 불변 — NFR10.261), 새 라우트·새 쓰기 없음(NFR2.261), 로그 불변(NFR2.262).

## 구현 결정

1. **판정 순서**(BR241.2): `!hasTrace → none` → `!completed && !hasCG → not-yet` → `completed && !hasCG && !uncertain → before-tracing` → `traced`. 바뀐 칸은 "완료 + 기록 있음 + 코드 생성 기록 없음 + 읽기 확실" 하나뿐이고, 나머지 15칸은 U20과 같다(결정표 시험이 16칸 전수로 고정).
2. **`codeGenReadUncertain`는 필수 필드**(entities.md `required: true`). 그래서 판정을 직접 부르는 기존 시험 한 곳(`index-paths.test.ts`의 상한 경계 시험)도 입력에 이 값을 넣었다. 그 값은 같은 읽기의 `records.issues`에서 파생한다(지수 경로와 같은 방식).
3. **파생 함수의 판단**(BR241.5, 판단 불가 → true):
   - issues가 비면 false. 배열이 아니거나 인텐트 폴더 인자를 판단할 수 없으면(빈 값·`/`·문자열 아님) true.
   - issue 하나마다: 객체가 아니거나 reason이 문자열이 아니거나 `TRACE_READ_REASONS`에 없으면 true(③). `too-many-files`면 경로와 상관없이 true(①) — 16MB 예산 경로는 inception 파일 경로를 달고 나오기도 하므로 경로로 거르지 않는다. filePath가 문자열이 아니거나 인텐트 폴더 접두어 아래가 아니거나(근접 접두어 `…-made-up-2/` 포함), `.`·`..`·빈 조각·역슬래시가 있으면 true(③).
   - 파일을 빠뜨리는 이유(`unreadable-file`·`too-large`·`invalid-json`·`unsafe-path`)이면서 인텐트 기준 경로가 `''`(인텐트 폴더 전체)·`construction`·`construction/…`이면 true(②). `broken-line`·`matrix-row-shape`(파일은 읽혀 남음)이나 construction 밖의 명확한 문제는 false.
   - `construction/build-and-test/build-and-test-summary.md`의 읽기 실패도 construction 아래라서 true다 — 규칙 ②를 글자 그대로 따랐다(완화는 확실할 때만).
4. **파생 호출 자리**(performance-design R-02): 전체 `records.issues`가 남아 있는 `readChain`·`readSummary`에서만, `hasCodeGenTraceability`와 함께 `codeGenFlagsOf` 한 번. 체인이 들고 있는 200건 `readIssues`는 쓰지 않는다. 캐시 적중(LRU·재사용 맵)에서는 저장된 값을 쓰고 재계산하지 않는다(NFR1.263).
5. **알 수 없는 값**(BR243.1): 화면의 새 분기는 `=== 'before-tracing'`에만 반응하므로, 모르는 값은 필드가 없을 때와 같은 기존 표시로 떨어진다. 화면 코드에 폴백 분기를 따로 두지 않았고, 시험으로 고정했다.
6. **배지 부품**: Cloudscape `Badge` `color="grey"`(중립 — 경고·오류 색이 아님). 목록 페이지는 지연 청크라 부품이 진입 묶음에 더해지지 않는다. 진입 묶음에 든 것은 문구 두 개뿐이다.
7. **보조 글자**: 기존 none/not-yet 칸과 같은 `Box color="text-body-secondary"`. 끊김 칸도 같은 보조 글자로 숫자를 보인다(숨기지 않는다 — FR6.3).

## 실측값

- **단위 범위 실행**
  - `npx vitest run --project server tests/u26-trace-before tests/u20-trace-chain/server/trace-state.test.ts` → 2파일 · **20개 통과**(trace-state 12 + 네 경로 8)
  - `npx vitest run --project web tests/u26-trace-before` → 2파일 · **11개 통과**(목록 줄 7 + 미지 값 폴백 4)
  - `npx playwright test tests/e2e/u26-trace-before` → **5개 통과**(API 두 경로 일치, 배지·보조 글자, 영어, 펼침 상세, axe 라이트·다크)
  - u20 전체(`tests/u20-trace-chain` server) 3파일 · 20개 통과
- **`trace-state.ts` 커버리지 — u20 범위 실행만으로**(`npx vitest run --project server tests/u20-trace-chain --coverage`): **줄 100% · 분기 100% · 함수 100% · 문장 100%**. 경로 기준 95% 유지, 소유 `u20-trace-chain` 유지. (범위 실행에서 전체 80% 임계값이 다른 단위 소스 때문에 비켜가는 메시지는 시험 안내대로 실패가 아니다.)
- **새·늘어난 시험**: 단위·통합 26개(u20 trace-state 5 → 12, u26 server 8, u26 web 11) + e2e 5개(명세 1). 전체 실행 324파일 · 1,957개.
- **axe**: 도입 전 행이 있는 목록과 펼친 상태에서 라이트·다크 모두 **위반 0건**(등급 무관). CSP 위반 0, `watchProblems` 0건(chromium 채널).
- **진입 묶음**: **703,720B** / 한도 709,610B(직전 703,696B → +24B, 문구 두 개). 여유 5,890B.
- **기존 성능 시험**(NFR1.262, 단독 실행, 한도 불변): U9 trace-scale `prebuildMs` **2,742.7ms**(U20 기록 2,840.9~2,943.3ms), `rebuild10Ms` **636.4ms**(U20 기록 596.9~624.5ms) — 파생 추가의 회귀 없음.
- **`npm run verify`**: 최종 exit 0(2차 실행). 아래 "검증 실행 기록" 참조.

### 검증 실행 기록

- **1차 `npm run verify` — exit 1.** 이 단위와 무관한 시간 시험 3파일 5건이 실패했다: U9 trace-scale 2건(prebuild 9,928ms/5,000ms, rebuild 2,188ms/1,000ms), U15 plugin-read perf 2건(첫 읽기 2,377.6ms/1,000ms, 재읽기 812.4ms/200ms), U13 cost-charts 웹 시험 1건(5초 시험 제한 초과). 그때 기계 부하 평균이 약 30이었고, CPU 상위는 보안 에이전트(파일 감시)와 다른 도구였다. 이 단위가 손대지 않은 U15 경로도 직전 Build and Test 실측(428.3ms)보다 약 4배 느렸으므로 환경 요인으로 판단했다. U13은 단독 실행에서 바로 통과했다.
- 부하가 내려간 뒤(부하 평균 약 13) 단독 재실행: U9 trace-scale·U15 perf **7개 모두 통과**(위 실측값).
- 한도·CI 배수·시험 제한 값은 바꾸지 않았다(team.md).
- **2차 `npm run verify` — exit 0.** 린트·형식, 타입 검사, 샘플 감사 기록 검사 통과. 단위·통합 **324파일 · 1,957개 전부 통과**, 전체 줄 커버리지 **96.87%**(80% 바닥, PATH_TARGETS 39곳 기준 충족). 끝-끝 **138개 전부 통과**(직전 133 + 이 단위 5). 진입 묶음 703,720B / 709,610B. 이 실행의 trace-scale `prebuildMs` 2,786.2ms · `rebuild10Ms` 583.3ms.

## 실측 확인 (Step 10 — FD 실측 확인 단계, 요약만)

이 컴퓨터의 앱 데이터 폴더에 이미 있는 설정(실제 모드, 로컬 출처 2개)으로 빌드된 앱을 `127.0.0.1`의 별도 포트에서 띄우고, 두 사례의 목록·상세 응답을 읽었다. 실제 기록 출처 폴더는 읽기만 했고, 무엇도 쓰거나 고치지 않았다. 사내 데이터는 저장소에 넣지 않았다.

| 사례 | 목록 판정 | 상세 판정 | 완료 | 읽기 문제 | 코드 생성 추적 파일 |
|---|---|---|---|---|---|
| `starter-kit-polish` | traced | traced | 예 | 0건 | **있음**(여러 단위) |
| `intent-coach-chatbot` | traced | traced | 예 | 0건 | **있음**(여러 단위) |

- 두 사례 모두 읽기 문제(too-many-files 등)로 traced에 머문 것이 아니다. 읽기는 확실했다.
- 두 사례 모두 **단위 코드 생성 추적 파일(`construction/<unit>/code-generation/traceability.json`)을 실제로 갖고 있다.** 그래서 확정 정의(BR241.1 "추적 기록 = 코드 생성 추적 파일")와 불변식(BR241.3)에 따라 "도입 전"이 아니고, 판정 결과 traced가 맞다.
- 이것은 기능 명세의 **[assumption] 가정 1**("실측 사례 = 완료 + 설계/검증 기록 있음 + 코드 생성 추적 파일 없음")이 실측과 **어긋난다**는 뜻이다. R-11이 정한 대로 요구 수준의 충돌이므로 요청자에게 보고한다. 코드는 승인된 규칙대로 두었다. 이 사례들의 끊김을 줄 단위로 완화하려면 정의나 판정 규칙을 다시 정해야 하고(예: 단위별 판정, 끊김 원인 구분), 이는 이 단위의 범위 밖 결정이다.
- 참고: 이 실제 데이터의 목록 8행은 전부 traced였다(도입 전 0행).

## 기존 시험 기대값 갱신과 이유 (단언 수는 줄이지 않음)

1. **`tests/u20-trace-chain/server/trace-state.test.ts`**
   - 결정표: 8칸(세 값) → **16칸(네 값)**. 입력 `codeGenReadUncertain`가 더해져 칸이 두 배가 됐다. 기존 `[true, true, false, 'traced']`(U20 AC7.3.2) 칸은 `uncertain=false`일 때 `'before-tracing'`, `uncertain=true`일 때 `'traced'`로 바뀐다 — BR241.2가 이 한 칸에 한해 AC7.3.2를 대체한다(FD 상류 AC 갱신). 나머지 칸의 기대값은 그대로다. 단언 8회 → 16회.
   - "세 값 중 하나" → "네 값 중 하나": 열거 전체를 단언하는 `toEqual` 1회를 더했고, 각 입력에 BR241.3 불변식 단언(코드 생성 파일 있으면 before-tracing 아님)을 더했다. 단언 8회 → 25회.
   - NFR1.205 경계 시험: 입력에 상한 issue에서 파생한 `codeGenReadUncertain`를 넣었다. 기존 in-flight → not-yet 단언은 그대로이고, 파생 true 단언과 완료 → traced 단언을 더했다. 단언 2회 → 4회.
   - BR241.5 파생 경계 입력을 같은 파일에 7개 시험으로 더했다(u20 범위 실행만으로 파일 전체를 덮기 위해 — NFR 설계).
2. **`tests/u20-trace-chain/server/index-paths.test.ts`**
   - "완료 전환 뒤 재사용 적중이 낡지 않음" 시험: 코드 생성 파일이 없는 인텐트가 in-flight → complete로 바뀌면 U20에서는 `traced`였고, 이제 BR241.2에 따라 `before-tracing`이다. 목록·상세 두 단언의 기대값만 `'traced'` → `'before-tracing'`으로 바꿨다. 재사용 경로·재읽기 없음 단언 두 개는 그대로다(단언 4회 유지). 같은 전환을 같은 네 단언으로 확인한다.
   - 상한 경계 시험: 판정 입력에 `codeGenReadUncertain`(같은 읽기의 issues에서 파생)을 넣었다. 단언·기대값 불변.
3. 그 밖의 기존 시험(u9 서버·화면, u20 화면, 설정 시험의 PATH_TARGETS 39곳 등)은 기대값 변경 없이 통과했다.

## 계획과의 편차

1. **e2e 작업 공간의 두 파일 덮어쓰기**: `buildWorkspace`는 intents.json의 `status`를 받지 않고(늘 in-flight), 기본 상태 파일은 코드 생성 단계를 진행 전으로 둔다. 완료 인텐트와 실제 끊김을 만들려고, 같은 픽스처 모듈의 `writeFiles`로 실행 중 임시 폴더 안에서만 intents.json(status complete)과 aidlc-state.md(사슬 단계 완료)를 덮어썼다. 커밋되는 기록 폴더는 없다(계획의 방식 그대로).
2. **영어 문구 화면 시험**: 앱은 저장된 언어 설정을 따르므로, 그 시험 하나에서만 가짜 `/settings` 응답의 언어를 `en`으로 바꿨다.
3. **계획의 시험 수 추정(약 28)**: 실제 단위·통합 26개 + e2e 5개.
4. **실측 확인 결과**가 FD 가정 1과 어긋났다(위 절). 코드는 바꾸지 않고 보고로 넘긴다.
5. **로그 파일 `verify-u26.log`**: verify 출력을 읽으려고 셸 리다이렉트로 프로젝트 루트에 만들었고, 읽은 뒤 지운다.

## 검토 반영 (자문 검토 READY 뒤 Minor 2건)

- **R-02**: `four-path-consistency.test.ts`에 통합 시험 1개를 더했다(server 범위 실행 20 → 21개 통과). 완료 인텐트에 해가 없는 `broken-line` issue 200건이 있고, 그 뒤 201번째로 construction 아래 손실(`too-large` 요약 파일)이 있으면, 목록·상세 모두 `traced`다(readIssueCount 201, 남긴 200건은 전부 broken-line). 이것으로 `codeGenFlagsOf`가 잘린 readIssues가 아니라 전체 records.issues를 쓴다는 점을 고정한다. 해가 없는 200건은 construction 밖이 아니라 construction 아래의 broken-line이다. reader가 200파일 상한(넘으면 그 자체로 too-many-files)과 "파일 하나에 broken-line 하나"를 지키고 요약 파일을 마지막에 읽기 때문에, construction 밖에서 해가 없는 issue를 200건 넘게 만들 수 없다. broken-line은 이유 기준으로 해가 없다(파일은 읽혀 남는다).
- **R-03**: `traceability.json`의 NFR10.261 target에 `package.json`을 더하고, NFR11.261 target을 `eslint.config.js`로 바꿨다.

## Assumptions & Open Questions

- 실측 두 사례에 대해 "도입 전" 표시를 기대한 요구(AC6.2.1의 실측 사례 언급)와 확정 정의(BR241.1·BR241.3) 사이의 충돌을 요청자가 게이트에서 판단해야 한다 — 위 "실측 확인" 절.
