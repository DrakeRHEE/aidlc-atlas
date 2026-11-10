# 단위 시험 안내 — u28-visual-polish

## 러너·설정

기존 Vitest 체계: 순수 `.test.ts`(색·자리 표·문구 표·묶음 검사·쪽별 색 규칙)는 **server 프로젝트**, 부품 `.test.tsx`는 **web 프로젝트**, 끝-끝은 Playwright(chromium). 새 러너·새 의존 없음. 이 단위의 새 시험은 `tests/u28-visual-polish/{server,web}/` 아래, e2e는 `tests/e2e/u28-visual-polish/` 아래. 소유 단위 경로(`donut-slices.ts` — u13)를 고치는 코드의 시험은 그 소유 폴더의 정해진 파일에 더한다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u28-visual-polish
npx vitest run --project web tests/u28-visual-polish
npx vitest run tests/u10-visual-kit/server/semantic-colors.test.ts tests/u10-visual-kit/server/vitest-config.test.ts tests/u13-cost-report-charts/web/donut-slices.test.ts tests/u14-polish-fixes/web/share-bars-color.test.tsx tests/u13-cost-report-charts/server/check-bundle-charts.test.ts
npx vitest run tests/u3-hierarchy-people/web/people.test.tsx tests/u3-hierarchy-people/web/intent-filters.test.tsx tests/u3-hierarchy-people/web/details.test.tsx tests/u19-explorer-master-detail/web/explorer-master-detail.test.tsx tests/u4-decisions-time/web/search-slots.test.tsx
npx playwright test tests/e2e/u28-visual-polish tests/e2e/u19-explorer-master-detail/explorer.spec.ts
```

첫 시험 작성 전에 위 명령들이 도는지 확인한다(기존 러너라 include 등록 확인만 — 새 폴더에 시험이 없으면 "no tests"로 끝나는지 확인). 묶음 시험은 `npm run build` 뒤에 의미가 있다. 빈 상태 기대값이 바뀌는 다른 기존 시험이 더 나오면(설정·피드·추적·비용 표·팀 상세 등) 그 파일을 코드 요약의 이동표에 적고 같은 방식으로 돌린다.

## 예상 시험 (약 42 + e2e 1명세)

| 파일 | 내용 | 수 |
|---|---|---|
| server/agent-colors.test.ts (+ helpers/delta-e.ts) | ΔE 식 고정(외부 기준 표본), 토큰 이름·순서(NFR3.282 — Q2 A의 8개), (a) 대비 3:1, (b) 모델 9색과 ΔE ≥ 10, (c) 8색끼리 ΔE ≥ 10, (d) 모든 고정 의미 색과 ΔE ≥ 10, (e) 값 겹침 없음(같은 모드·다른 모드), `agentColor` 경계, 세 가족 행 고정 | ~8 |
| server/meaning-colors.test.ts | AC9.1.1 — 토큰 이름 참조 0건, hex 겹침은 허용 목록 두 줄만, 판정 규칙 표본, 새 겹침 실패 | ~4 |
| web/share-colors.test.ts (server) | 쪽별 개수·중립 폴백·금액 없는 줄·모델 쪽 결과 불변 | ~4 |
| u13 donut-slices (소유 폴더) | 에이전트 쪽 8개·9위부터 기타·모델 쪽 그대로 | ~3 |
| server/empty-state-places.test.ts | 열한 자리·긍정은 미확인 클론뿐·제목 규칙·모르는 id | ~5 |
| server/empty-state-messages.test.ts | ko·en 쌍·빈 값·접두사·등록 문구와 키 겹침 0 | ~4 |
| web/lazy-empty-state.test.tsx (web) | 적재 전 대체 줄·적재 뒤 부품·실패 대체·재마운트 재시도·ko·en | ~5 |
| web/empty-places.test.tsx (web) | 사람 세 자리·탐색 첫 화면·인텐트 목록 행동·대표 여덟 자리 중 둘 | ~4 |
| server/check-bundle-empty.test.ts | 묶음 등재·한도·index.ts 값 재내보내기 없음 | ~3 |
| e2e: visual-polish.spec.ts | 비용 도넛·막대 + 사람·탐색·여덟 자리 빈 상태 axe 라이트·다크, 묶음 실패 대체 | 1명세 (~7) |

## 커버리지 목표

- 신설 순수 파일 `src/web/app-shell/empty-states/empty-state-places.ts`를 PATH_TARGETS에 기존 형식(95%, 소유 `u28-visual-polish`)으로 등재 — **실측 100%를 code-summary에 기록**.
- 소유 경로 `src/web/u5-cost/charts/donut-slices.ts`(u13)는 U13 실행만으로 95% 유지 — 더한 코드의 시험은 U13 폴더에.
- 프로젝트 전체 줄 80% 바닥은 Build and Test가 전체 스위트로 확인한다 — 단위 한정 실행에서 전체 임계값 때문에만 실패하는 것은 시험 실패가 아니다.

## 모킹·시험 데이터

- 전부 지어낸 값: 빈 표는 `page.route` 응답 치환 또는 임시 작업 공간(저장소 밖 임시 폴더 — U26 선례), 화면 시험은 기존 fake 응답.
- 색 값은 설치된 Cloudscape 테마에서 기존 도우미(`tests/u10-visual-kit/helpers/cloudscape-tokens.ts`)로 읽는다 — 시험에 색 값을 손으로 적지 않는다(예외: 허용 목록의 두 값과 ΔE 도우미의 외부 기준 표본 — 그 값 자체가 판정 대상).
- ΔE 도우미 `tests/u28-visual-polish/helpers/delta-e.ts`는 `*.test.ts`가 아니라 시험 목록·커버리지 설정을 바꾸지 않는다(기존 `tests/u10-visual-kit/helpers/`와 같음).
- 기존 시험의 기대값 이동은 단언 수 유지 + 이유 기록(NFR7.281).
- e2e는 `watchProblems`·`ensureNavigationOpen`·`test.use({ channel: 'chromium' })`, 빈 상태는 부품(`empty-state`)이 나타난 뒤 측정.
