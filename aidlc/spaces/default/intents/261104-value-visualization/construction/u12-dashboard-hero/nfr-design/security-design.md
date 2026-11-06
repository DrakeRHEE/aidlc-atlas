# 보안 설계 — U12 대시보드 핵심 지표 영역

> 입력: `construction/u12-dashboard-hero/nfr-requirements/security-requirements.md`(NFR2.21~NFR2.25, NFR4.21, NFR5.21, NFR11.21), `observability-requirements.md`(NFR2.26), `construction/u12-dashboard-hero/functional-design/{rules.md BR88.7·BR89.2, frontend-components.md}`, 지금 코드 `src/server/u8-reports-analytics/routes.ts`(querystring 스키마 + attachValidation, INVALID_INPUT), `eslint.config.js`(웹 단위 경계, 서버 단위 문 규칙), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`.

## 1. 경로 입력 (NFR2.21)

- `GET /api/v1/metrics/hero`는 지난 U8 경로처럼 fastify querystring 스키마(`additionalProperties: false`, `timeZone: string maxLength 64`)와 `attachValidation`을 쓰고, 검사 실패는 400 `INVALID_INPUT`(details.fields = 이름만)로 바꾼다. timeZone 값이 서버 시간대와 다르면 같은 400(field `timeZone`).
- 경로 변수·본문 없음. 다른 메서드는 지난 앱 규칙대로 404/405.

## 2. 응답 내용 (NFR2.22, NFR2.23)

- 응답 타입(`src/shared/contracts/` HeroMetricsData)은 수·날짜·enum 글자만 담는 모양이라 이름이 들어갈 자리가 없다. ValueMetrics는 사건의 personId를 "비어 있는지"로만 쓰고 밖으로 내지 않는다.
- 이 경로는 U3·U4·U6 경로처럼 라우트 핸들러에서 `reply.header('cache-control', 'no-store')`를 단다. U8 경로 가운데 no-store를 쓰는 첫 경로다(지난 `/reports/*`·`/analytics/*`는 바꾸지 않음).
- 시험: 샘플 데이터 응답 JSON 글자에 사람 목록의 displayName·`@`·`git:` 접두가 하나도 없음.

## 3. 화면 (NFR2.24, NFR2.25)

- localStorage는 `onboarding.ts`의 두 함수(`readDismissed()`, `writeDismissed()`)만 만지고, 키·값은 상수(`atlas.onboarding.dismissed`, `"1"`). 둘 다 try/catch로 예외를 삼킨다.
- HeroSlot은 응답 값을 React 글자 자식으로만 쓰고, enum은 정해진 문구 키 표로만 바꾼다(표에 없으면 "알 수 없음" 문구 키). 응답 글자를 문구 키나 속성 이름으로 쓰지 않는다.
- CSP·바인딩은 바뀌지 않는다(새 외부 자원·인라인 스크립트 없음, 스파크라인은 U10 SVG).

## 4. 경계와 쓰기 금지 (NFR5.21, NFR11.21)

- 서버: `eslint.config.js`의 `src/server/u8-reports-analytics/**/*.ts` 블록이 이미 fs 전체(`FS_MODULES`)·네트워크·process 모듈과 쓰기 가능 fs 함수를 막고, U4는 `index.ts`로만, time-rules는 입구 파일로만 가져오게 한다 — `value-metrics/**`도 이 블록 안이라 더할 것이 없다.
- 시계 금지(`u8ClockSelectors`: `Date.now`, 인자 없는 `new Date` 등)는 지금 `calc/**`에만 걸려 있다. 순수 계산 파일 `value-metrics/{weeks.ts, metrics.ts}`에 같은 블록을 더한다(`value-metrics/index.ts`만 시계를 읽어 now를 넘김).
- 화면: U3 웹 블록이 이미 다른 단위 화면 파일 가져오기를 막는다. U7 `DemoStartButton`은 U7 안에서 `useGuide`를 쓴다.
- 경계 린트 시험 `tests/u12-dashboard-hero/server/lint-boundaries.test.ts`: (가) value-metrics에서 `u4-decisions-time/timeline/...` 직접 가져오기 → 린트 오류, (나) U3 화면에서 `u8-reports-analytics/HeroSlot.tsx` 가져오기 → 오류, (다) U3 화면에서 `u7-demo/...` → 오류, (라) `value-metrics/metrics.ts`에서 `Date.now()` → 오류(U11 lint-boundaries와 같은 방식, ESLint API로 가짜 파일 검사).

## 5. 시험 데이터 (NFR4.21)

고정 입력과 규모 데이터(`tests/u12-dashboard-hero/fixtures/hero-world.ts` 생성기)는 모두 지어낸 값이다. 저장소에 실제 기록을 넣지 않는다.
