# 단위 시험 안내 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: `code-generation-plan.md`(Step 1~15, Testing Contract test-after·standard), `nfr-requirements/`, `nfr-design/logical-components.md`, `infrastructure-design/cicd-pipeline.md`, team.md Testing Posture.

## 시험 도구와 설정

- Vitest
  - **server**(node): `tests/u17-gantt-plugin-stages/server/**/*.test.ts` **+ `web/**/*.test.ts`** — 귀속 순수 함수(네 경우·경계·총함수·맵 1회·조회 횟수), C35 응답·`DECISIONS_REQUIRED_FIELDS` 불변·`/events` meta 불변, 캐시 재사용, 그래프 읽기 실패, 해시 불변, **그리고 DOM 없는 순수 묶기 함수**(`gantt-groups.test.ts`는 `.test.ts`라 이 include가 잡는다 — 인프라 검토 m1).
  - **web**(jsdom): `tests/u17-gantt-plugin-stages/web/**/*.test.tsx` — 묶음 머리 접기(ARIA·키보드·두 열 정렬), `[모두 접기]`, 한 줄 행, ⬢·배지·`(지금 꺼짐)`, 막대 없는 계획된 행, 문구 ko·en.
  - include·`PATH_TARGETS`(29 → 31: `plugin-attribution.ts`·`gantt-groups.ts`를 [u17-gantt-plugin-stages] 소유로; `gantt-rows.ts`는 `[u11-intent-detail]` 그대로)는 Step 1.
  - 두 새 순수 파일은 **직접 가져와 호출**한다 — `buildGanttRows`를 거친 U11 시험에 기대지 않는다(NFR 검토 R-7).
- 끝-끝: Playwright(`testDir` 재귀) `tests/e2e/u17-gantt-plugin-stages/`. axe 라이트·다크 × {모두 펼침, 한 묶음 접힘, 모두 접힘}, 등급 무관 0건.

## 이 단위 시험 돌리기

```bash
npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts   # Step 2
npx vitest run tests/u17-gantt-plugin-stages                        # U17 전부
npx vitest run tests/u17-gantt-plugin-stages --coverage             # 두 새 파일 95% 확인
npx playwright test tests/e2e/u17-gantt-plugin-stages
```

U17이 기대값을 고칠 수 있는 지난 시험(FD 4절 표 — 단언 수 유지):

```bash
npx vitest run tests/u11-intent-detail tests/u10-visual-kit tests/u4-decisions-time
npx playwright test tests/e2e/u11-intent-detail tests/e2e/u4-decisions-time tests/e2e/u7-demo
```

전체 검증(커밋 전): `npm run verify` (+ 문구 키·배지 추가 직후 `npm run build && node scripts/check-bundle.mjs` 중간 실측)

## 확인 기준

- `DECISIONS_REQUIRED_FIELDS`와 `/events`·`/outputs` 응답은 **불변**(선택 필드 둘만 추가). 귀속은 `Timeline.pluginStages`에 담고 `/stages`에서만 붙인다.
- 기존 간트 시험(`gantt.test.tsx` 34·`gantt-rows.test.ts` 22·`gantt-perf.test.ts` 4·`detail-tabs.spec.ts` 39)은 값·선택자만 이동하고 **단언 수를 줄이지 않는다** — 파일별 전후 단언 수를 코드 요약 표에. `decisions.spec.ts`(44)·`demo.spec.ts`(37)는 불변 확인.
- `semantic-colors.test.ts`는 개수 `toBe(27)` → `toBe(28)`(값만)과 토큰 구별 단언 1건 추가로 **구분**해 적는다.
- axe 등급 무관 0건. 커버리지 80% + 95% 31곳. `demo/`·`package.json` diff 비어 있음.
- `gantt-perf`는 한도를 올리지 않는다. 로컬 3회 이상 재어 중앙값·최댓값을 코드 요약에 기록하고, CI에서 한 번이라도 넘으면 `perf` 그룹으로 옮긴다(별도 `tests:` 커밋).
