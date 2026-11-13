# 단위 시험 안내 — u32-anomalies

## 러너·설정

지금 쓰는 Vitest와 Playwright를 그대로 쓴다. 새 러너와 새 의존은 없다.

- 서버 `.test.ts`는 **server 프로젝트**(node)에서 돈다. 계약, 해석·읽기, 판정, 범위, 서비스, 경로, 로그, 경계, 묶음 시험이 여기에 든다.
- 화면 `.test.tsx`와 `app-path.test.ts`·`messages.test.ts`는 **web 프로젝트**(jsdom + Testing Library)에서 돈다. web include가 `.test.tsx`만 받으므로, 이 둘은 `.test.tsx`로 쓰거나 web include에 `tests/u32-anomalies/web/**/*.test.ts`를 함께 더한다(계획 Step 1).
- 시간 시험 `tests/u32-anomalies/server/perf/**`는 **perf 프로젝트**에서만 돈다. perf include에 더하고 server exclude에도 더한다.
- e2e는 `tests/e2e/u32-anomalies/`에 둔다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u32-anomalies
npx vitest run --project web tests/u32-anomalies
npx vitest run --project perf tests/u32-anomalies
npx playwright test tests/e2e/u32-anomalies
```

첫 시험을 쓰기 전에 앞의 세 명령이 빈 폴더에서 "no test files"로 끝나는지 확인한다(include 등록 확인). e2e는 `playwright.config.ts`가 직접 `npm run build`를 한다. check-bundle 시험은 `npm run build` 뒤에 의미가 있다.

perf 파일이 server 프로젝트에서 돌지 않는지는 아래로 확인한다. 첫 명령의 출력에는 perf 경로가 없고, 둘째에는 있어야 한다.

```bash
npx vitest list --project server tests/u32-anomalies
npx vitest list --project perf tests/u32-anomalies
```

경로 커버리지(이 단위가 소유하는 PATH_TARGETS 두 곳: `src/server/u11-briefing/anomalies/detect.ts`, `src/server/record-reader/deferred-backlog.ts`)는 아래 명령 하나로 잰다. 이 뒤에 다른 단계를 두지 않는다.

```bash
npx vitest run --coverage --project server tests/u32-anomalies
```

## 코드 생성 중의 회귀 확인

다른 단위 폴더의 시험은 Build and Test가 그 단위의 명령으로 돌린다. 여기서는 기대값을 옮긴 파일을 확인할 때만 쓴다. 대상은 계획의 "기준선 단언 수" 표에 있는 파일이다.

```bash
npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts tests/u13-cost-report-charts/server/check-bundle-charts.test.ts tests/u19-explorer-master-detail/server/check-bundle-panel.test.ts tests/u24-value-dashboard/web/check-bundle-value.test.ts tests/u25-report-chips/server/check-bundle-chip.test.ts tests/u28-visual-polish/server/check-bundle-empty.test.ts tests/u37-style-foundation/server/check-bundle-graph.test.ts
npx vitest run tests/u2-ingestion tests/u3-hierarchy-people tests/u4-decisions-time/web tests/u7-demo tests/u24-value-dashboard
```

## 예상 시험 (약 90 + perf 1파일 + e2e 1명세)

| 파일 | 내용 | 수 |
|---|---|---|
| server/contract.test.ts | 필수 필드, items ≤ total, 열거 값, 다시 내보내기 | ~5 |
| server/deferred-backlog-parse.test.ts | S4: 첫 칸·"결정 필요"만, 정리, 120자, `~2`·`~3`, 메모 칸 0건 | ~6 |
| server/deferred-backlog-read.test.ts | S1~S3: 65,536/65,537B, stat 뒤 커짐, 루트 밖, 없음, 해독 실패 | ~5 |
| server/demo-records.test.ts | 데모 `orders` 1행, `demo:self` 2행, `loadAnomalyAsOf`(R6) | ~3 |
| server/detect-kinds.test.ts | 종류 여덟 × 맞음·바로 아래·경계 | ~24 |
| server/detect-rules.test.ts | 겹침 (a)(b)(c), 완료 제외, asOf 자름, 결정성, id·유일성, 정렬, 사람 대상 없음, 근거 | ~10 |
| server/scope.test.ts | 조직 = 스페이스 합, 인텐트 ⊂ 스페이스, readState 결정표, 500줄 자르기 | ~10 |
| server/routes.test.ts | S5, S8, R3, R4 | ~7 |
| server/service.test.ts | 목록 키·mappingVersion, 동시 요청, 넣기 조건, asOf·폴백, 재료가 문뿐 | ~6 |
| server/logs.test.ts | O1~O3, S7·O5 | ~3 |
| server/demo-api.test.ts | 데모 세계 수, 결정 필요 행 제목·위치만, 승인 게이트, 사람 이름 0건 | ~3 |
| server/lint-boundaries.test.ts | S9: 메시지 여섯, `detect.ts` 시계 금지 | ~6 |
| server/check-bundle-anomalies.test.ts | 등록, dynamicImports로만, 한도 | ~3 |
| web/anomaly-slot.test.tsx | 상태 여섯, 모두 보기·접기·포커스, 잘림 안내, 결정 버튼 없음, 중립 열거 | ~8 |
| web/anomaly-count.test.tsx | 개수·높음, 0건 ≠ 읽지 못함, 실패 격리, 콘솔 인자 | ~4 |
| web/app-path.test.tsx | S10 표본 | ~2 |
| web/messages.test.tsx | ko·en 쌍, 접두사 | ~2 |
| server/perf/anomalies.perf.test.ts | 세계 확인, cold·warm, 판정·비, 1 MB·500줄·builds | ~5 |
| e2e: anomalies.spec.ts | 팀 상세·요약 탭·대시보드, 링크·키보드, ko·en, axe 라이트·다크 | ~6 |

## 커버리지 목표

- `detect.ts`와 `deferred-backlog.ts`는 PATH_TARGETS 95%이고 소유는 `u32-anomalies`다. 위 커버리지 명령으로 이 단위 시험만으로 95% 이상임을 확인하고, 실측값을 코드 요약에 적는다.
- 프로젝트 전체 줄 커버리지 80%는 Build and Test가 전체 시험으로 확인한다. 단위 한정 실행에서 모든 시험이 통과하고 전체 임계값만 실패하면 시험 실패가 아니다. 그 사실을 결과와 함께 적는다.

## 모킹·시험 데이터

- 판정 시험의 입력은 시험 안에서 지어낸 `AnomalyInput`이다. 기준 시각은 고정값이고 시계를 쓰지 않는다.
- 서비스·경로 시험의 문은 구조 타입을 따르는 가짜다(U23 `insights-doors.ts` 방식). 스냅샷은 `mutableStore`로 바꾼다.
- 읽기 시험은 `safe-fs`의 가짜 fs(기존 record-reader 시험 방식)로 크기·링크·해독 실패를 만든다.
- 로그는 `memoryLogger`(`tests/u1-walking-skeleton/server/helpers/log.ts`)로 잡는다.
- 화면 시험의 `load`에는 `() => Promise.resolve({ default: Fake })`나 거절하는 함수를 넘긴다(U30 LazyPlace 시험 방식). 요청은 `apiGet` 가짜로 답한다.
- perf 세계는 U32 전용 `anomaly-world.ts`(고정 seed)다. U12 `heroWorld`를 고치지 않는다.
- e2e는 샘플 모드 데이터만 쓴다. 기존 공용 헬퍼(`watchProblems`·`ensureNavigationOpen`·`axe.ts`)를 쓰고, 다크는 `settings.ts`로 바꾼다. 늘어나는 기록(`demo:self`)의 수는 단언하지 않고, 고정 데모 워크스페이스의 수만 단언한다(BR323.1).
- 시험과 CI는 바깥 모델을 부르지 않는다. 이 단위에는 모델 클라이언트가 없다.
- 기존 시험의 기대값을 옮길 때는 단언 수를 유지하고 이유를 코드 요약에 적는다.
