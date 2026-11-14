# 단위 시험 안내 — u31-read-robustness

## 러너·설정

지금 쓰는 Vitest(server·web·perf)와 Playwright를 그대로 쓴다. 새 러너와 새 의존은 없다.

- 서버 `.test.ts`는 **server 프로젝트**(node)에서 돈다. record-reader, 상태 표·스냅샷·meta, 캐시 형식·저장소·허락, 관리자, 경로, 로그 시험이 여기에 든다.
- 실제 시간 시험(캐시 시작, 64 MiB parse+검증·stringify)은 **perf 프로젝트**(한 번에 한 파일)에서 돈다. 이 파일은 server 프로젝트에서 뺀다.
- 화면 `.test.tsx`는 **web 프로젝트**(jsdom + Testing Library)에서 돈다. 알림, 설정 지연 청크, 특이점 배지가 여기에 든다.
- 새 시험은 `tests/u31-read-robustness/{server,server/perf,web}/`에 둔다. e2e는 `tests/e2e/u31-read-robustness/`에 둔다. `vitest.config.ts`에 include·exclude 네 줄을 더한다(계획 Step 1).
- 시간은 주입한 시계(`now`, 타이머 만들기·지우기)로 잰다. Vitest 가짜 타이머를 실제 `fs/promises`와 섞지 않는다. 파일은 가짜 파일 시스템·가짜 핸들(읽은 범위와 할당 크기를 기록)로 다루고, 64 MiB 같은 큰 파일을 실제로 만들지 않는다.
- 캐시 시험은 시험마다 새 임시 앱 데이터 폴더를 만들고 지운다(저장소 밖, OS 임시 폴더가 아니라 시험 도우미가 정한 곳 — 지금 app-settings 시험의 방식).

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u31-read-robustness
npx vitest run --project web tests/u31-read-robustness
npx vitest run --project perf tests/u31-read-robustness/server/perf
npx playwright test tests/e2e/u31-read-robustness
```

첫 시험을 쓰기 전에 앞의 두 명령이 빈 폴더에서 "no test files"로 끝나는지 확인한다(include 등록 확인). e2e는 `playwright.config.ts`가 직접 `npm run build`를 한다.

경로 커버리지는 아래 명령으로 잰다. 이 단위가 소유하는 PATH_TARGETS 다섯 곳은 `src/server/snapshot/freshness.ts`, `src/server/record-reader/progress.ts`, `src/server/record-reader/audit-chunks.ts`, `src/server/reread/cache-codec.ts`, `src/server/error-fields.ts`다.

```bash
npx vitest run --coverage tests/u31-read-robustness
```

이 단위가 고치지만 다른 단위가 소유하는 경로는 소유 단위 시험만으로 잰다(예: u32 `detect.ts`).

```bash
npx vitest run --coverage tests/u32-anomalies
```

각 경로가 95% 이상이어야 한다. 단위 한정 실행에서 전체 80% 임계값만 실패하면 시험 실패가 아니다. 그 사실을 결과와 함께 적는다.

## 코드 생성 중의 회귀 확인

```bash
npx vitest run tests/u2-ingestion tests/u1-walking-skeleton tests/u15-plugin-records tests/u30-shared-helpers tests/u13-cost-report-charts tests/u32-anomalies tests/u10-visual-kit tests/u37-style-foundation tests/u9-traceability tests/u20-trace-chain
npx playwright test tests/e2e/u1-walking-skeleton tests/e2e/u2-ingestion tests/e2e/u32-anomalies
```

## 예상 시험 (약 110 + perf 1파일 + e2e 1명세)

| 파일 | 내용 | 수 |
|---|---|---|
| server/progress.test.ts | tick, isStalled 경계, 시작 = 첫 진척, 정지 뒤 무시, 진행 자르기 | ~8 |
| server/audit-chunks.test.ts | 경계 줄, 4 MiB 줄 broken-line, 줄바꿈 없는 조각, BOM, CRLF, 상태 넘기기 | ~8 |
| server/reader-handles.test.ts | 손잡이, 느리지만 진척 ok, 멈춤 timeout, 부분 커서(파일·조각), 늦은 작업 무시 | ~6 |
| server/audit-tail.test.ts | 끝 16 KiB 읽은 범위, 다시 씀, 줄어듦, inode 다름, 크기·시각 같고 inode 다름, 가장 큰 할당 ≤ 8 MiB, 1 MiB 하위 읽기 진척 | ~7 |
| server/size-caps.test.ts | 64 MiB와 +1, stat 뒤 커짐, 허락 2배, 256 MiB, 전에 읽은 파일이 커짐 | ~6 |
| server/freshness.test.ts | 상태 표 여섯 경우, partial, cause 셋 | ~8 |
| server/snapshot-table.test.ts | 새 결과가 앞섬, 모드 바꾸기, 모두 실패 | ~4 |
| server/meta-all-routes.test.ts | 모든 GET 경로 staleSources 같음, 없을 때 필드 없음 | ~3 |
| server/cache-codec.test.ts | 왕복, 버전, 잘린 JSON, 타입, 범위, 금지 키, 알 수 없는 필드, 경로 다름, 64 MiB | ~10 |
| server/read-cache.test.ts | 권한, 이름, 원자 쓰기 실패, isCurrent 거짓, sweep 넷, 모드 좁힘, 샘플 모드 | ~10 |
| server/large-files-section.test.ts | 저장 0600, schemaVersion, secret-guard, 출처 삭제로 지움 | ~4 |
| server/rollback.test.ts | 지금 `prepareDataDir`가 두 파일을 남김 | ~1 |
| server/manager-freshness.test.ts | 여섯 경우, 실패 → 성공, 삭제, 모드, 처음부터 실패 | ~8 |
| server/manager-continuation.test.ts | 제때 시점, 같은 틱, 반영·건너뜀, 버튼 busy, 세대·표식·늦은 결과, 이어 읽기 오류, unhandledRejection 0회 | ~8 |
| server/manager-structure.test.ts | `this.current =`와 표 변경 위치 | ~2 |
| server/manager-cache.test.ts | 시작 cached, 바뀐 것 없음 쓰기 0, 쓰기 실패, 쓰기 중 지우기·삭제·재추가, 꺼진 동안 바뀐 파일, 64 MiB 넘음 | ~8 |
| server/error-fields.test.ts | Error, 코드 거르기, 문자열, 일반 객체, null·undefined | ~5 |
| server/log-lines.test.ts | 줄 이름·필드, 줄 수 상한, 표본 글자 0건 | ~3 |
| server/routes.test.ts | Origin·Host 403, 413, 415, 목록 밖·`..`·절대·NFC/NFD 400, 404, 409, 허락 뒤 읽힘, 지우기 뒤 파일 없음, 응답 모양 | ~10 |
| server/boundaries.test.ts | B1~B3, 기존 경계(NFR5.1·NFR11.1·서버 공통)가 그대로 걸림 | ~4 |
| u32 server 시험(새 분기) | 오래된 출처의 기준 시각, stale·staleAsOf | ~5 |
| server/perf/read-cache.perf.test.ts | 캐시 시작 2초, 64 MiB parse+검증 1초, stringify 1초(CI 2배) | ~3 |
| web/notices.test.tsx | 실패 줄 시각, 읽는 중 알림 값·파일 수·bytesSeen 0, 사라짐, 1초 간격 | ~5 |
| web/read-settings.test.tsx | 목록, 단추, loading, 결과 알림, 409 | ~5 |
| web/anomaly-stale.test.tsx | stale 줄에만 배지·시각 | ~2 |
| e2e: read-robustness.spec.ts | 읽는 중 알림·실패 줄·설정의 큰 파일 목록과 두 단추, axe 0건 라이트·다크, 키보드 | ~6 |

## 커버리지 목표

- 새 순수 파일 다섯: PATH_TARGETS 95%, 소유 `u31-read-robustness`. 이 단위 시험만으로 95% 이상이고, 실측을 코드 요약에 적는다.
- 공유 경로(이미 PATH_TARGETS에 있는 것): 소유 단위 시험만으로 95% 이상이다. 소유 목록은 바꾸지 않는다.
- 프로젝트 전체 줄 커버리지 80%는 Build and Test가 전체 시험으로 확인한다.

## 모킹·시험 데이터

- 시험 데이터는 지어낸 기록뿐이다(데모 데이터 형식). 실제 사내 데이터를 쓰지 않는다.
- 로그 시험의 표본 글자는 지어낸 고유 글자(예: `SAMPLE-RECORD-TEXT-7f3a`)로 하고, 로그 전체에서 0건인지 본다.
- e2e는 샘플 모드 데이터와 `page.route` 가짜 응답만 쓴다. 기존 공용 헬퍼(`watchProblems`·`ensureNavigationOpen`·`axe.ts`·`settings.ts`)를 쓴다.
- 기존 시험의 기대값을 옮길 때는 단언 수를 유지하고 이유를 코드 요약에 적는다.
- 시험과 CI는 바깥 모델·네트워크를 부르지 않는다.
