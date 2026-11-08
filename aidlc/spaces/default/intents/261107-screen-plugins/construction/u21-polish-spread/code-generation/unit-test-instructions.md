# 단위 시험 안내 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: `code-generation-plan.md`(Step 1~16, Testing Contract test-after·standard), `nfr-requirements/`, `nfr-design/logical-components.md`, `infrastructure-design/cicd-pipeline.md`, team.md Testing Posture.

## 시험 도구와 설정

- Vitest
  - **server**(node): `tests/u21-polish-spread/server/**/*.test.ts` + `web/**/*.test.ts` — 확산 순수 함수(두 분기·경계·총함수·정렬·순수 접기 2,000×50), C39 응답·400·404·409, 기존 분석 종류 불변, 두 경로 값 일치, 해시 불변, **교차 순서 `aidlcBuilds` 1**.
  - **perf**(홀로, `fileParallelism: false`): `tests/u21-polish-spread/server/perf/**` — 실제 U6 + 2,000×50에서 cold **1,000ms**·warm **300ms**·응답 **4MB 이하**(U16과 같은 값, CI ×2).
  - **web**(jsdom): `tests/u21-polish-spread/web/**/*.test.tsx` — 탭 다섯·경로·줄 형식 네 경우·빈 상태·오류·지연 경계, 폭 판정 1회·리스너 0회·`matchMedia` 없음, 설정 메뉴의 마지막 읽기(메뉴 열기 포함).
  - include·`PATH_TARGETS`(31 → 32, `plugin-spread.ts`를 [u21-polish-spread] 소유로)는 Step 2.
  - 새 순수 파일은 **직접 가져와 호출**한다.
- 끝-끝: Playwright(`testDir` 재귀) `tests/e2e/u21-polish-spread/`.
  - **콘솔 오류 시험 파일은 `test.use({ channel: 'chromium' })`** — 기본 headless shell은 `/favicon.ico`를 요청하지 않아 사람 브라우저와 다르다.
  - **900px 시험은 `goto` 전에 폭을 정한다** — 폭 판정이 마운트 때 한 번이라 그러지 않으면 접힌 사이드바를 재지 못한다.
  - axe 라이트·다크 × 확산 탭(줄 있음·빈 상태) + 900px 대시보드·인텐트 목록.

## 이 단위 시험 돌리기

```bash
npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts   # Step 2
npx vitest run tests/u21-polish-spread                              # U21 전부(perf 제외)
npx vitest run tests/u21-polish-spread --coverage                   # plugin-spread.ts 95% 확인
npx vitest run --project perf                                       # 시간 한도 시험 홀로
npx playwright test tests/e2e/u21-polish-spread
```

U21이 기대값을 고칠 수 있는 지난 시험(FD 4절 표 — 단언 수 유지):

```bash
npx vitest run tests/u8-reports-analytics tests/u2-ingestion tests/u14-polish-fixes tests/u13-cost-report-charts tests/u10-visual-kit
npx playwright test tests/e2e/u8-reports-analytics tests/e2e/u14-polish-fixes tests/e2e/u2-ingestion tests/e2e/u7-demo tests/e2e/u3-hierarchy-people tests/e2e/u9-traceability tests/e2e/u19-explorer-master-detail tests/e2e/u18-metric-cards-dashboard
```

전체 검증(커밋 전): `npm run verify` (+ 청크 분리 직후 `npm run build && node scripts/check-bundle.mjs` 중간 실측)

## 확인 기준

- **청크 등록은 분리와 같은 변경에**: `CHART_CHUNKS`에 이름만 넣고 청크가 없으면 빌드 검사가 깨진다. 임시 한도 61,440B로 시작해 실측으로 조이고 근거를 코드 요약에.
- **u13 `check-bundle-charts.test.ts`는 "값만"이 아니다**: 가짜 manifest에 새 청크의 진입 `dynamicImports`·이름 청크·파일 내용을 더하고 경로 줄 단언 1건을 추가한다(기존 단언 수 유지).
- **사이드바 접힘의 파급**: e2e 기본 폭 1280이 접힘 구간이라 `shell-navigation` 링크를 쓰는 **여섯 파일**이 영향권이다 — 공용 `ensureNavigationOpen(page)`를 링크 사용 직전에 부른다(값·절차만, 단언 수 유지). 기본 폭을 올리지 않는다.
- **위험 항목 재실행**: U18 900×900(카드 배치 둘·가로 넘침 하나)과 U19 900×900을 다시 돌려 확인하고, 깨지면 값만 이동.
- 마지막 읽기는 `secondaryText`이고 **test id를 붙일 수 없다** — 옮긴 시험은 열린 메뉴 안 글자로 확인한다.
- axe 등급 무관 0건. 커버리지 80% + 95% 32곳. `demo/`·`package.json`·`.github` diff 비어 있음.
- 한도는 올리지 않는다(진입 709,610B, 분석 cold 1초·warm 100ms, perf cold 1,000ms·warm 300ms·4MB). 흔들리면 team.md 안정화 규칙.
