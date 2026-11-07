# 단위 시험 안내 — U19 탐색 마스터-디테일·분할 패널 공유

> 입력: `code-generation-plan.md`(Step 1~13, Testing Contract test-after·standard), `nfr-requirements/{performance-requirements.md, tech-stack-decisions.md}`, `nfr-design/{performance-design.md, logical-components.md}`, `infrastructure-design/cicd-pipeline.md`, team.md Testing Posture.

## 시험 도구와 설정

- Vitest 프로젝트
  - **web**(jsdom + Testing Library): `tests/u19-explorer-master-detail/web/**/*.test.tsx` — 앱 틀 owner 규칙·탐색 화면·패널·가이드·실패 격리·storage/fetch 카운트.
  - **server**(node): `tests/u19-explorer-master-detail/server/**/*.test.ts` — 정적 검사(`atlas.role`·`ROLE_STORAGE_KEY` 부재), explorer-panel 청크 검사 시험.
  - include 두 곳과 `PATH_TARGETS`(25 → 26, 27이면 근거)는 Step 1에서 더한다.
- 끝-끝: Playwright(chromium, `testDir: tests/e2e` 재귀). axe는 U10 공용 `axeViolations`, 라이트·다크 × (선택 없음·선택됨·전환 버튼 보임).
- 1초 경과 단언은 `PANEL_MS = 1_000 * (process.env.CI === 'true' ? 2 : 1)`과 `Date.now()` 차이(기존 SCREEN_MS 방식). 첫 로드와 데운 상태는 **별도 시험**. 한도·배수는 올리지 않는다.

## 이 단위 시험 돌리기

```bash
npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts   # Step 2 실행기 확인
npx vitest run tests/u19-explorer-master-detail                    # U19 전부(web·server)
npx vitest run tests/u19-explorer-master-detail --coverage         # explorer-panel-state 95% / split-panel-owner 소유 실측
npx playwright test tests/e2e/u19-explorer-master-detail           # U19 끝-끝
```

U19가 기대값을 고칠 수 있는 지난 시험(FD 7절 표 — 단언 수 유지):

```bash
npx vitest run tests/u1-walking-skeleton tests/u7-demo tests/u13-cost-report-charts tests/u10-visual-kit tests/u8-reports-analytics
npx playwright test tests/e2e/u1-walking-skeleton tests/e2e/u7-demo
```

전체 검증(커밋 전, Step 12):

```bash
npm run verify
```

## 확인 기준

- 이동 표(FD 7절) 파일마다 전후 단언 수를 코드 요약 표에 적는다. 줄이지 않는다.
- axe 등급 무관 0건(라이트·다크 × 3 상태). 기존 화면 axe 그대로 통과(앱 틀 live 영역 포함).
- 커버리지: 전체 80% + 경로별 95%(최종 26 또는 27곳). `explorer-panel-state.ts`는 U19 단독 실행에서 95% 이상.
- 묶음: 진입 한도 709,610B + `explorer-panel` 청크 한도(`CHART_CHUNKS`), 중간·최종 실측 기록.
