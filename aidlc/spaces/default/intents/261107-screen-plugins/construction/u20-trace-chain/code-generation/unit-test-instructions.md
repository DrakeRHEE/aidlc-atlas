# 단위 시험 안내 — U20 추적 사슬 트리

> 입력: `code-generation-plan.md`(Step 1~12, Testing Contract test-after·standard), `nfr-requirements/`, `nfr-design/logical-components.md`, `infrastructure-design/cicd-pipeline.md`, team.md Testing Posture.

## 시험 도구와 설정

- Vitest
  - **server**(node): `tests/u20-trace-chain/server/**/*.test.ts` — 판정·술어(적대 경로), 네 경로 일치·완료 전환, 상한 fixture, routes 응답.
  - **web**(jsdom): `tests/u20-trace-chain/web/**/*.test.tsx` — 토글·펼침, 표면별 not-yet, fetch 카운트, 실패 격리, storage 0.
  - include 두 곳과 `PATH_TARGETS`(27 → 28, `trace-state.ts` [u20-trace-chain])는 Step 1.
- 끝-끝: Playwright(`testDir` 재귀). axe 라이트·다크 × {접힘, traced 펼침, not-yet 펼침(샘플 `261020-refund-automation`)}.
- 시간 측정 시험 없음. `trace-scale` 전후 `prebuildMs`만 기록(한도·배수 불변).

## 이 단위 시험 돌리기

```bash
npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts   # Step 2
npx vitest run tests/u20-trace-chain                               # U20 전부
npx vitest run tests/u20-trace-chain --coverage                    # trace-state.ts 95% 확인
npx playwright test tests/e2e/u20-trace-chain
```

U20이 기대값을 고칠 수 있는 지난 시험(FD 4절 표 — 단언 수 유지):

```bash
npx vitest run tests/u9-traceability tests/u10-visual-kit
npx playwright test tests/e2e/u9-traceability tests/e2e/u7-demo
```

전체 검증(커밋 전): `npm run verify` (+ 문구 키 직후 `npm run build && node scripts/check-bundle.mjs` 중간 실측)

## 확인 기준

- routes의 정확 일치 단언 2곳은 "필수 전부·순서 + traceState 허용"으로 값만(이유는 코드 요약). AC1.4.2는 링크 이동으로 값만. 샘플 not-yet 줄 기대값 갱신도 값만 — 파일별 전후 단언 수를 코드 요약 표에.
- axe 등급 무관 0건. 커버리지 80% + 95% 28곳. `chain/**` diff 비어 있음.
