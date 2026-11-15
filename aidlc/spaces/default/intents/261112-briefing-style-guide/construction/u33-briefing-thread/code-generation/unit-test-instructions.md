# 단위 시험 안내 — u33-briefing-thread

## 러너·설정

지금 쓰는 Vitest(server·web·perf)와 Playwright를 그대로 쓴다. 새 러너와 새 의존은 없다.

- 서버 `.test.ts`는 **server 프로젝트**(node)에서 돈다. 계약, 사실 묶음·숫자·검증·키·형식, 캐시 파일, 특이점 서비스 바꿈, 서비스·신뢰성, 경로, 로그, 경계 시험이 여기에 든다.
- 실제 시간 시험(GET cold·warm, 캐시 적중, 202, 순수 계산, 시작 색인)은 **perf 프로젝트**(한 번에 한 파일)에서 돈다. 이 파일은 server 프로젝트에서 뺀다.
- 화면 `.test.tsx`는 **web 프로젝트**(jsdom + Testing Library)에서 돈다. 카드·자리·접근성·문구가 여기에 든다.
- 새 시험은 `tests/u33-briefing-thread/{fixtures,server,server/perf,web}/`에 둔다. e2e는 `tests/e2e/u33-briefing-thread/`에 둔다. `vitest.config.ts`에 include·exclude 네 줄을 더한다(계획 Step 1).
- 시간은 주입한 시계(`now`, 타이머 만들기·지우기)로 잰다. 감시 시간(timeoutMs + 5초)과 15분 정리는 가짜 시계로 돌린다. Vitest 가짜 타이머를 실제 `fs/promises`와 섞지 않는다.
- 캐시 파일 시험은 시험마다 새 임시 앱 데이터 폴더를 만들고 지운다(저장소 밖, 지금 app-settings 시험의 방식).
- 모델은 가짜 포트뿐이다. 시험용 가짜(`tests/u33-briefing-thread/fixtures/briefing-doors.ts`)는 시험이 정한 출력·지연·실패 코드·무응답을 돌려주고 호출 수와 받은 인자를 센다. e2e는 `src/server/u11-briefing/briefing/fake-port.ts`(결정적 가짜)를 두 번째 서버(4782)에서 쓴다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u33-briefing-thread
npx vitest run --project web tests/u33-briefing-thread
npx vitest run --project perf tests/u33-briefing-thread/server/perf
npx playwright test tests/e2e/u33-briefing-thread
```

첫 시험을 쓰기 전에 앞의 두 명령이 빈 폴더에서 "no test files"로 끝나는지 확인한다(include 등록 확인). e2e는 `playwright.config.ts`의 첫 서버가 `npm run build`를 하고, 두 번째 서버(4782)는 그 `dist/`를 쓴다.

경로 커버리지는 아래 명령으로 잰다. 이 단위가 소유하는 PATH_TARGETS 다섯 곳은 `src/server/u11-briefing/briefing/{fact-pack,numbers,verify,key,cache-codec}.ts`다.

```bash
npx vitest run --coverage tests/u33-briefing-thread
```

이 단위가 고치지만 다른 단위가 소유하는 경로는 소유 단위 시험만으로 잰다(U32 `anomalies/` 파일).

```bash
npx vitest run --coverage tests/u32-anomalies
```

각 경로가 95% 이상이어야 한다. 단위 한정 실행에서 전체 80% 임계값만 실패하면 시험 실패가 아니다. 그 사실을 결과와 함께 적는다.

## 코드 생성 중의 회귀 확인

```bash
npx vitest run tests/u32-anomalies tests/u31-read-robustness tests/u30-shared-helpers tests/u13-cost-report-charts tests/u28-visual-polish tests/u10-visual-kit tests/u37-style-foundation tests/u1-walking-skeleton
npx playwright test tests/e2e/u1-walking-skeleton tests/e2e/u32-anomalies tests/e2e/u33-briefing-thread
```

## 예상 시험 (약 170 + perf 1파일 + e2e 1명세)

| 파일 | 내용 | 수 |
|---|---|---|
| server/contracts.test.ts | 필수 필드 표, 열거 값, 기존 계약 그대로 | ~4 |
| server/briefing-cache.test.ts | 권한·이름, 모드 좁힘, 링크 폴더 끔, 쓰기 실패 주입, isCurrent 거짓, 256 KiB 넘음, 링크 파일 남김, 임시 정리, 다른 이름 남김 | ~10 |
| server/rollback.test.ts | 지금 `prepareDataDir`가 `briefings/`를 남김 | ~1 |
| server/fact-pack.test.ts | 두 범위·출처 표·C55 모양, 상한 150·뺀 순서, 정시 셋·다음 정시, 섞인 입력, 값 하나, 라벨 정리, 표본 글자 0건 | ~15 |
| server/numbers.test.ts | functional-spec.md 4.6절 표의 모든 줄, 가리기·뽑기 경계 | ~30 |
| server/verify.test.ts | 모양 표본 일곱, 버린 수 3, summary null, allDropped, 남은 안건 2개 | ~15 |
| server/key-codec.test.ts | keyId 고정 값·충돌 없음, 왕복, 잘린 JSON, 모르는 필드, `__proto__`, 판 다름, keyId 다름, 길이·모양 | ~12 |
| server/anomaly-asof.test.ts | 두 칸 `builds`, 샘플 한 칸, 글자 꼴 다른 같은 시각, 옛 스냅샷 칸, 인자 없음 | ~5 |
| server/service-states.test.ts | 상태 다섯, 검사 순서 0~8, regenerateAllowed, dataChanged, 언어 둘 | ~10 |
| server/service-jobs.test.ts | 합류 호출 1, 느린 재료 문 + 동시 POST 둘, 작업 중 GET 문 호출 0, 감시 시간·늦은 응답, 15분, 다시 시도, 409, 작업 중 스냅샷 바뀜 | ~10 |
| server/service-cache.test.ts | 같은 정시 호출 0, 사실 바뀜 호출 1, 실제 모드 파일·다시 켠 뒤 적중, 샘플 폴더 없음, 쓰기 실패·다시 씀, 시작 정리, 상한 정리, 기다림 2초, `close` | ~10 |
| server/logs.test.ts | 줄 이름·수준·필드, 표본 글자 0건, GET 10번 0줄, 가짜 켬 한 줄 | ~5 |
| server/fake-port.test.ts | e2e 가짜 출력 검증 통과, fake 표기, 받은 인자 모양 | ~3 |
| server/routes.test.ts | GET 400 여섯·404, POST 403 둘·413·415·400 여섯·404, 409 둘, 모든 응답 no-store | ~12 |
| server/fake-flag.test.ts | 변수 없음 off, 실제 + 변수 off·호출 0, 샘플 + 변수 ready, 경고 한 줄 | ~3 |
| server/lint-boundaries.test.ts | 가짜 글자 네 곳·예외 파일, `calculateConfigForFile` 전부, 순수 파일 시계·fs, `.js`·`.mjs` 글자 검사 | ~6 |
| server/check-bundle-briefing.test.ts | `briefing` 청크 목록·한도, 진입 금지 글자 둘 | ~2 |
| server/perf/briefing.perf.test.ts | performance-design.md 5절 표(CI 2배) | ~9 |
| web/briefing-card.test.tsx | 상태 일곱, 판정 배지 넷·allDropped에서 숨김, 요약 빈 자리, 버린 수, 마크업 글자 그대로 | ~10 |
| web/briefing-slot.test.tsx | 조회 중·off에 특이점 목록, 1초 간격과 멈춤, 409 다시 읽기, 조회 실패 그 자리만 | ~5 |
| web/briefing-a11y.test.tsx | [근거] Enter·Space·`aria-expanded`, `aria-label` 순서, 진행 이름 | ~3 |
| web/briefing-messages.test.ts | ko·en 쌍, 접두사 | ~2 |
| e2e: briefing.spec.ts | 만들기 → 카드, 열어 두기만 → ready 그대로, 근거 펼침 키보드, axe 0건 라이트·다크(ready·generating·done), `watchProblems`, ko·en | ~6 |

## 커버리지 목표

- 새 순수 파일 다섯: PATH_TARGETS 95%, 소유 `u33-briefing-thread`. 이 단위 시험만으로 95% 이상이고, 실측을 코드 요약에 적는다.
- 공유 경로(`anomalies/service.ts`는 PATH_TARGETS에 없고, `anomalies/detect.ts`는 U32 소유): U32 시험만으로 기존 목표를 지킨다. 소유 목록은 바꾸지 않는다.
- 프로젝트 전체 줄 커버리지 80%는 Build and Test가 전체 시험으로 확인한다.

## 모킹·시험 데이터

- 시험 데이터는 지어낸 기록뿐이다(데모 데이터 형식). 실제 사내 데이터를 쓰지 않는다.
- 로그·묶음 시험의 표본 글자는 지어낸 고유 글자(예: `SAMPLE-RECORD-TEXT-7f3a`, 가짜 이메일 `person-7f3a@example.invalid`)로 하고, 묶음 JSON과 로그 전체에서 0건인지 본다.
- e2e는 샘플 모드 데이터와 4782 서버의 결정적 가짜 포트만 쓴다. 기존 공용 헬퍼(`watchProblems`·`ensureNavigationOpen`·`axe.ts`·`settings.ts`)를 쓰되, 4781에 묶인 `ORIGIN` 상수는 가져오지 않는다.
- 기존 시험의 기대값을 옮길 때는 단언 수를 유지하고 이유를 코드 요약에 적는다.
- 시험과 CI는 바깥 모델·네트워크를 부르지 않는다. Bedrock 패키지는 설치되어 있지 않고, 경계 시험은 ESLint API에 가짜 글자를 넘겨 확인한다.
