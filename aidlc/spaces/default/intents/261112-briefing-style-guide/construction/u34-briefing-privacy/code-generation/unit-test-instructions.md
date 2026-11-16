# 단위 시험 안내 — u34-briefing-privacy

## 러너·설정

지금 쓰는 Vitest(server·web·perf)와 Playwright를 그대로 쓴다. 새 러너와 새 의존은 없다.

- **server 프로젝트**(node)의 `.test.ts`:
  - 대상은 순수·재료·사람 문·서비스·데모 세계·검증 가림·지시문·린트 시험이다. 파일은 `tests/u34-briefing-privacy/server/`에 둔다.
  - `vitest.config.ts` server `include`에 `tests/u34-briefing-privacy/server/**/*.test.ts`를 더한다.
  - server `exclude`에는 `tests/u34-briefing-privacy/server/perf/**`를 더한다.
- **perf 프로젝트:** `tests/u34-briefing-privacy/server/perf/privacy.perf.test.ts`. perf `include`에 더하면 perf 파일 수가 9에서 10이 된다. 한 번에 한 파일씩 돈다(`fileParallelism: false`, `sequence: { groupOrder: 1 }`).
- **web 프로젝트**(jsdom + Testing Library): `tests/u34-briefing-privacy/web/**/*.test.tsx`(카드 안내 줄).
- **시험 틀:** `tests/u34-briefing-privacy/fixtures/` 아래 둘이다.
  - `demo-world.ts`: 데모 스냅샷, 데모 매핑 + U3 `resolvePeople`, U33 디스크 캐시(U2 `tmp-data-dir.ts`의 임시 폴더), U33 가짜 포트, 로그 모음.
  - `people-world.ts`: U33 perf 세계에 지어낸 사람 2,000명을 더한 것.
- **임시 폴더:** 데모 세계 틀을 쓰는 파일은 `afterEach`·`afterAll`에서 `cleanup()`을 부른다. 틀은 한 파일 안에서 `beforeAll`로 한 번 만든다.
- **바깥 호출:** 시험은 U33 가짜 포트만 쓴다. 바깥 모델·AWS·네트워크를 부르지 않는다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u34-briefing-privacy
npx vitest run --project web tests/u34-briefing-privacy
npx vitest run --project perf tests/u34-briefing-privacy
```

첫 시험을 쓰기 전에, 빈 폴더에서 세 명령이 "no test files"로 끝나는지 확인한다. 첫 `.ts`·`.tsx`·perf 시험을 쓴 뒤 각각 잡히는지 다시 본다. 이 단위는 새 e2e 명세가 없다. U33 브리핑 e2e는 아래 회귀 확인에서 돈다.

경로 커버리지는 아래 명령으로 잰다. 이 단위가 소유하는 PATH_TARGETS는 `src/server/u11-briefing/briefing/privacy.ts` 한 곳이다.

```bash
npx vitest run --coverage tests/u34-briefing-privacy
```

이 단위가 고치지만 U33이 소유하는 경로는 U33 시험만으로 잰다.

```bash
npx vitest run --coverage tests/u33-briefing-thread   # fact-pack.ts, verify.ts, numbers.ts 등
```

- `fact-pack.ts`는 95% 이상이어야 한다. 글 보고서의 `Uncovered Line #s`에서 덮이지 않는 새 줄이 5개 이하인지 본다(기준선은 0줄).
- 그 밖의 U33 순수 파일(`verify.ts`, `numbers.ts`, `key.ts`, `cache-codec.ts`)도 95% 이상이다.
- 단위 한정 실행에서 전체 80% 임계값만 실패하면 시험 실패가 아니다. 그 사실을 결과와 함께 적는다.

## 코드 생성 중의 회귀 확인

```bash
npx vitest run tests/u3-hierarchy-people tests/u4-decisions-time tests/u10-visual-kit tests/u31-read-robustness tests/u32-anomalies tests/u33-briefing-thread tests/u34-briefing-privacy
npx playwright test tests/e2e/u32-anomalies tests/e2e/u33-briefing-thread
```

## 예상 시험 (약 75 + perf 셋)

| 파일 | 내용 | 수 |
|---|---|---|
| server/privacy.test.ts | BR342 표본(가명 꼴 끊기, 마크업·공백, 이메일 경계, 120자·가명 경계, 빈 글), BR346 찾기(긴 것 우선, 라틴 경계·짧은 후보, 주인), 번호·다이제스트, 되돌리기 경계, 가림 목록, person 라벨 검사 | ~25 |
| server/lint-privacy.test.ts | `privacy.ts`가 순수 규칙(시계·`performance`·fs·`new RegExp`)을 받음 | ~2 |
| server/fact-pack-privacy.test.ts | JSON 훑기, 사람 사실·출처, 스페이스 8명, 상한, 라벨 치환, 행 제목 경로, 오래됨 필드, 해시 `people` 칸 | ~10 |
| server/verify-pseudonyms.test.ts | 가명 속 숫자 가림, 표에 없는 번호, 영문 가명 | ~4 |
| server/prompt-contracts.test.ts | 지시문 가명 줄·판, 대상 종류, `pseudonymsKept` 선택, C52 요청 필드 다섯 | ~4 |
| server/materials-privacy.test.ts | 사람 세기, 미확인, 상위 8명, 사람 문 스냅샷 대조, 오래됨·기준 시각·돌아옴, lane 이름 제외 | ~8 |
| server/people-door.test.ts | 고정 오류(이름·메시지·cause), 정상 답 통과 | ~4 |
| server/service-privacy.test.ts | 되돌리기, 캐시 가명 상태, LRU, 색인 메모·매핑 판, `pseudonymsKept`, 다시 켬, 닫힌 실패 (a)(b), 특이점 API | ~10 |
| server/demo-world.test.ts | 원문 표본 0건, 네 곳 실명·이메일·personKey 0건, JSON 훑기, 사실 수·가명 수 | ~5 |
| web/pseudonyms-kept.test.tsx | 안내 줄 ko·en, 없을 때 안 보임, axe 두 테마 | ~3 |
| server/perf/privacy.perf.test.ts | GET cold·warm(사람 2,000명), 순수 묶음 ≤ 40ms, 캐시 적중 + 되돌리기 | 3 |
| U33 시험(기대값 이동) | 판 값(`schemaVersion` 2, `u34-1`), 해시·사실 수 기대값 | 단언 수 그대로 |
| U10 vitest-config 시험 | PATH_TARGETS 73, U34 한정 실행 include | 기존 수 이상 |

## 커버리지 목표

- `privacy.ts`: PATH_TARGETS 95%, 소유는 `u34-briefing-privacy`다. 이 단위 시험만으로 95% 이상이어야 하고, 실측을 코드 요약에 적는다.
- `fact-pack.ts`와 그 밖의 U33 경로: U33 시험만으로 95% 이상이다. 소유 목록은 바꾸지 않는다.
- 프로젝트 전체 줄 커버리지 80%는 Build and Test가 전체 시험으로 확인한다.

## 모킹·시험 데이터

- 시험 데이터는 두 가지뿐이다. 실제 사내 데이터는 쓰지 않는다.
  - 데모 데이터(`demo/`, `demoSnapshot`, 데모 매핑)
  - 시험 파일 안에서 지어낸 값(사람 이름·이메일·원문·라벨)
- 지어낸 이름과 원문 목록은 코드 요약에 적는다.
- 원문 표본은 데모에서 10자 이상만 고르고, 20개에 모자라는 몫은 지어낸 원문으로 채운다. 데모 몫이 10개 미만이면 시험이 실패한다.
- 가짜 포트는 받은 요청을 모으고, 로그는 줄을 모으는 가짜 기록기로 받는다. 사람 문은 시험마다 갈아끼운다. 던지는 경우, 다른 스냅샷, 매핑 판이 바뀌는 경우를 만든다.
- 기존 시험의 기대값을 옮길 때는 단언 수를 유지하고 이유를 코드 요약에 적는다.
- 시험과 CI는 바깥 모델·네트워크를 부르지 않는다.
