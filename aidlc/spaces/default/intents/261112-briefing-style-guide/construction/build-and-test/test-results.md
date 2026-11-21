# 시험 결과 — 특이점·브리핑·스타일 가이드 인텐트 (2026-11-20)

> 입력: U30~U46 `code-generation/unit-test-instructions.md`의 명령(서로 다른 명령 124개를 한 번씩), `package.json` scripts. 모든 명령은 이 단계가 로컬 Node 26(macOS)에서 직접 돌렸다. Node 22·24 묶음 측정은 `npx -y node@22`·`node@24`로 했다. 끝-끝은 Chromium(Playwright) 실제 빌드 서버(4781 샘플, 4782 흉내)에서 돌았다. 명령 출력은 도구 결과로만 읽었다.
>
> 실행은 세 번이다. 1차는 실패해 U42 코드 생성으로 되돌아갔다(아래 "Loop-Back Log" 1). 2차는 `210bba6`에서 자동 검사가 모두 통과했지만, 실제 Bedrock 확인이 `invalid-output`이어서 U33 코드 생성으로 되돌아갔다(Loop-back 2). 3차는 그 수정 커밋 `06aca4a`의 트리에서 잠자기를 막고(`caffeinate -i`) 처음부터 다시 돌렸다. 아래 표는 3차 결과다.

## 빌드와 전체 검사 (3차)

| 명령 | 종료 | 결과 |
|---|---|---|
| `npm run lint` | 0 | ESLint 오류 0, Prettier 통과(경계 메시지 56) |
| `npm run typecheck` | 0 | 오류 0 |
| `npm run demo:audit:check` | 0 | 샘플 감사 기록 검사 통과 |
| `npm test`(`vitest run --coverage`, 프로젝트 전체) | 0 | **601파일 3,710개 통과**(실패·건너뜀 0). 줄 **97.42%**, 문장 95.74%, 분기 88.24%, 함수 95.72%. 경로별 95% 기준 94곳 모두 통과 |
| `npm run build` | 0 | 최신이라 건너뜀(`build: up to date`). 같은 트리를 U33 체크포인트 verify가 빌드했다 |
| `npm run test:e2e` | **0** | **264개 통과**(8.3분). 2차에는 컴퓨터가 잠들어 7개가 30s 제한에 걸렸고, 잠자기를 막고 다시 돌려 264개가 통과했다 |
| `node scripts/check-bundle.mjs`(Node 26) | 0 | 진입 704,461B(참고) |
| `npx -y node@22 scripts/check-bundle.mjs` | 0 | 진입 **705,371B** / 도구 한도 709,610B(U45 판정선 705,473B). `briefing` 15,745B, `anomalies` 15,745B, `briefing-report` 2,332B(경로에 `briefing`·`anomalies` 없음), `briefing-settings` 4,078B, `briefing-controls` 3,908B, `report-export` 133.2KB. 진입 금지 글자 0건(5개 검사), 서버 전용 글자 0건 |
| `npx -y node@24 scripts/check-bundle.mjs` | 0 | Node 22와 같은 숫자 |
| `npm run audit`(`npm audit --audit-level=high`) | 0 | high 이상 0건, moderate 9건(기준 밖, 직전 인텐트와 같은 개발 의존) |

## 단위 명령 (서로 다른 명령을 한 번씩, 124개 — 3차)

- **`--project server`(16)·`--project web`(17)·perf(5)·파일 목록(1)·`vitest list`(2)**: 41개 모두 종료 0, 실패 0. 예: U33 server 202(2차보다 16 — 새 `loopback-2.test.ts`), U35 server 103, U45 server 47, U35 web 15(1차보다 1 — 새 `controls-load.test.tsx`), U42 web 43, U46 web 37. perf는 U31 2, U32 7, U33 14(두 명령), U34 3 통과(한도 안).
- **영향받는 기존 시험 묶음(파일 목록 실행) 19개**: 모두 종료 0. 가장 큰 것은 1,725·1,261·1,251개 통과다. `tests/u12-hero-metrics`·`tests/u10-value-insights`는 없는 폴더라 그 이름만 걸러지지 않았다(나머지 폴더는 돌았다).
- **`--coverage` 단위 한정 실행 27개**: 모두 종료 1이다. 출력을 하나씩 보면 선택한 시험이 전부 통과했고, 원인은 프로젝트 전체 80% 기준(`ERROR: Coverage for lines (…) does not meet global threshold (80%)`) 하나뿐이다. 그 실패가 뒤 단계를 막지도 않는다(단독 명령). 그래서 통과로 센다(Build and Test Step 9 규칙). **경로별 기준 오류는 0건이다.** 1차에 걸렸던 `src/web/u11-briefing/settings/boundary.tsx`는 U35 소유 실행(118 통과)에서 100%다.
- **e2e 33개**: 모두 종료 0. U42 명세는 8개 통과다(1차는 1 실패).

명령마다의 종료 코드와 통과 수는 묶음 스크립트 `.aidlc-scratch/bt-run.sh`의 출력(`@@@ START`·`@@@ EXIT` 줄)에서 읽었다. 1차·2차 모두 130개 명령(프로젝트 전체 10 + 단위 120)이다.

## perf (한도 불변)

- U31 read 2, U32 anomalies 7, U33 briefing 14(U44 조직·U45 차이 줄 포함 — 차이 0.1ms/20ms, 직전이 있는 done GET warm 0.9ms/300ms), U34 privacy 3 — 모두 통과.
- `npm test` 안의 perf 프로젝트(10파일, 한 파일씩)도 모두 통과했다. 이 단계에서 시간 시험은 흔들리지 않았다.

## 스타일 가이드 6장

- 정적 시험(hex·`font-size`·간격, 허용 목록 0)과 대비 시험(4.5:1/3:1, 라이트·다크): U37·U28·U38 시험이 `npm test` 안에서 통과.
- e2e: 900px 상단 표시줄 한 줄, 컨테이너 간격 ≥ 20px(대시보드·비용·사람) — U39·U41 명세가 264개 안에서 통과.
- 화면 캡처 전/후 표: `screen-captures.md`(전 44장, 후 48장, 표와 sha256).

## CI

- GitHub Actions는 결제 문제로 U34 이후 모든 푸시에서 작업 다섯이 단계 0개로 시작하지 못했다. 이 단계 동안의 푸시: `6eb876b`(U45, 실행 44661363328), `210bba6`(Loop-back 1 시험 수정, 실행 44735321101), `06aca4a`(Loop-back 2 지시문 수정). 요청자는 매번 커밋·푸시를 골랐다(deferred-backlog CI 행).

## 실제 Bedrock 1회 확인 (숫자만)

| 호출 | 모델·리전 | 입력·출력 토큰 | 추정 비용 | 결과 코드 | 버린 문장 | 시간 |
|---|---|---|---|---|---|---|
| 1(요청자 승인 ea11c499, 조직 전체 묶음 사실 33, 가명 0) | `global.anthropic.claude-opus-5-5` · us-east-1 | 3,931 · 1,407 | 5센트 | `invalid-output` | 0 | 19.4s |
| 1-다시(6초 뒤, 화면의 [다시 시도]로 보임) | 같음 | 3,931 · 1,743 | 6센트 | `invalid-output` | 0 | 21.4s |
| 2(Loop-back 2 뒤, 요청자 승인 3344a14a, 사실 36, 가명 0) | 같음 | 4,335 · 1,425 | 5센트 | `done`(문장 13 남음) | 1 | 17.6s |

출처는 앱 로그의 `briefing-job-done` 줄(숫자와 코드만)과 GET 응답의 숫자 필드다. 응답 글자와 사실 묶음은 읽지 않았다.

## 2차 실행 요약

- `210bba6`에서 자동 검사가 모두 통과했다(`npm test` 600파일 3,694개, 97.41%, e2e 264 — 잠자기 탓 7개는 다시 돌려 통과, 경로 기준 오류 0).
- 실제 Bedrock 확인이 `invalid-output`이어서 U33으로 되돌아갔다(Loop-back 2).

## 1차 실행 요약

- 빌드·lint·typecheck·`npm test`(599파일 3,693개, 97.42%)·묶음·audit는 통과했다.
- 실패 둘: `npm run test:e2e` 263/264(U42 설정 너비), `npx vitest run --coverage tests/u35-bedrock-client`의 경로 기준(`settings/boundary.tsx` 81.81% < 95%, 같은 원인으로 U33+U35+U36 묶음 실행도). 같은 화면은 600px에서 넘침이 없었다(실제 Chromium으로 다시 잼).

## Loop-Back Log

### Loop-back 1 — 2026-11-20T06:20:00Z

- **Diagnosis**: (1) U42 e2e `settings (sample): every wrapped input is 480px, inside its container at 600px (BR425.1)`가 창 크기를 바꾼 직후 넘침을 재서 흔들린다(실제 화면은 600px에서 넘침 없음). (2) U35 소유 경로 `src/web/u11-briefing/settings/boundary.tsx`가 소유 단위 실행에서 81.81%다. U42가 더한 실패-잊기 갈래(35~36줄)에 소유 단위 시험이 없다.
- **Root-cause stage**: code-generation, 단위 `u42-screens-lists-settings`(두 원인 모두 U42가 만든 시험·코드에서 나옴)
- **Planned fix**: (1) U42 e2e `checkWidths`의 600px 넘침 단언을 같은 조건의 `expect.poll(...)`로 바꿔 배치가 끝날 때까지 기다린다(단언 수·기준 값 그대로, 기다림 상한은 Playwright 기본 5s). 화면 시험 `fieldWidths` 오른쪽 경계 단언도 같은 방식으로 기다린다. (2) `tests/u35-bedrock-client/`에 `loadBriefingControls`의 실패-잊기 시험 하나를 더한다(`controlsLoader.load`를 한 번 실패하게 바꿔 첫 호출은 거부, 둘째 호출은 다시 불러 성공). 그래서 U35 단독 실행에서 이 경로가 95% 이상이 된다. 기준 값과 소유 목록은 바꾸지 않는다.
- **Estimated impact**: 노력 — 시험 두 파일 수정, 약 30분. 비용 — 없음(로컬). 위험 — 낮음: 앱 코드는 바뀌지 않고 진입·청크 바이트도 바뀌지 않는다. 다시 돌 때 U42 코드 생성 검토·체크포인트(`npm run verify`, 약 12분)와 이 단계 재실행이 든다.
- **Result** (2026-11-20, 같은 항목에 덧붙임): 요청자가 고친 계획을 승인했다(c5f797e5). 시험 두 파일만 바뀌었다. U42 e2e 세 번 연달아 통과, U35 소유 실행 100%, U42 재검토 READY, U42 체크포인트 `npm run verify` 종료 0. 수정 커밋 `210bba6`(요청자 A — 88214e7f). 2차 실행에서 두 실패 모두 사라졌다.

### Loop-back 2 — 2026-11-20T12:20:00Z

- **Diagnosis**: 실제 Bedrock 1회 확인(요청자 승인 ea11c499, 조직 전체 묶음, 사실 33개, 가명 0)에서 Bedrock은 답했지만 결과가 `invalid-output`이다(입력 3,931 · 출력 1,407토큰, 추정 5센트, 19.4s, 버린 문장 0). 6초 뒤 같은 묶음으로 한 번 더 나간 호출(이 단계가 보내지 않음 — 화면의 [다시 시도]로 보임)도 같은 결과다(출력 1,743토큰, 6센트). 원인: U35 `wire-request.ts`의 `toWireSchema`가 구조화 출력이 받지 않는 제한(`maxLength` 200, `maxItems`, `minItems` 3, `pattern`, `uniqueItems`)을 요청 스키마에서 빼는데, U33 `prompt.ts`의 지시문에도 그 제한이 적혀 있지 않다. 그래서 실제 모델은 제한을 모른 채 답하고, U33 `verifyBriefing`의 `checkShape`는 하나라도 넘으면 답 전체를 버린다. 가짜 모델은 늘 제한 안에서 답해 자동 시험에서 드러나지 않았다. 모델 답 원문은 남기지 않으므로(project.md Forbidden) 어느 제한인지는 확정하지 못했다.
- **Root-cause stage**: code-generation, 단위 `u33-briefing-thread`(지시문·스키마·검증이 있는 `prompt.ts`·`verify.ts`의 소유 단위. U44의 조직 지시문도 같은 파일이다)
- **Planned fix**: (1) `prompt.ts`의 공통 지시문에 출력 제한을 그대로 적는다(문장 1~200자, 문장마다 근거 id 1~6개·서로 다름·`f-<숫자>` 꼴, 요약 1, 안건 3~5, 특이점 0~5, 다음 결정 0~3). `PROMPT_VERSION`과 `ORG_PROMPT_VERSION`을 올려 이전 캐시와 섞이지 않게 한다. (2) `checkShape`가 막은 규칙을 이름 하나(예: `text-length`, `items-count`, `fact-ids`)로 돌려주고, `briefing-job-done` 로그 줄에 `shape` 코드 하나로 남긴다(글자·값 없음, 결과 코드의 세부). (3) 시험: 지시문에 제한 문장이 있음, 판 번호, 규칙 이름마다 하나, 로그 키 목록. 판 번호를 단언하는 U33·U44 시험의 기대값을 옮긴다. 검증 규칙(넘으면 전체를 버림)은 바꾸지 않는다.
- **Estimated impact**: 노력 — `prompt.ts`·`verify.ts`·`service.ts` 로그 한 줄과 시험, 약 1~2시간. 비용 — 고친 뒤 확인 호출 1회 약 5센트(요청자 승인 필요). 위험 — 낮음~중간: 판 번호가 바뀌어 기존 실제 캐시는 다시 만들어야 한다(샘플은 해시 고정이라 영향 없음을 시험으로 확인). 진입 묶음 영향 없음(서버 코드).
- **Result** (2026-11-20, 같은 항목에 덧붙임): 요청자가 고친 계획을 승인했다(5ccedfe5). 지시문에 `OUTPUT_LIMITS`로 만든 제한 네 줄, 판 u33-2·u44-2, `checkShape` 규칙 이름과 로그 `shape` 키. U33 재검토 READY, 체크포인트 `npm run verify` 종료 0. 요청자 승인(3344a14a) 뒤 둘째 실제 호출이 `done`(문장 13, 버림 1). 커밋 `06aca4a`(요청자 A). 3차 실행에서 모든 명령이 통과했다.

## Assumptions & Open Questions

- 없음.
