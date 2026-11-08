# 단위 시험 안내 — U16 플러그인 카탈로그·적용 현황

> 입력: `code-generation-plan.md`(Step 1~12, Testing Contract test-after·standard), `nfr-requirements/`, `nfr-design/logical-components.md`, `infrastructure-design/cicd-pipeline.md`, team.md Testing Posture.

## 시험 도구와 설정

- Vitest
  - **server**(node): `tests/u16-plugin-adoption/server/**/*.test.ts` + `web/**/*.test.ts` — 판정표 전 조합·경계(judge), C32 응답, 쿼리 없음 바이트 동일 캡처 회귀, kind=aidlc 페이지·셀, 400/404, 세 경로 일치, org-comparison 불변, 해시 불변, 라우트 실제 등록물(GET만), Promise 공유.
  - **web**(jsdom): `tests/u16-plugin-adoption/web/**/*.test.tsx` — 탭 넷·URL 매핑, 카드, 두 축 표·배지 글자, 설정 양식, FR9 칸.
  - **perf**(홀로, groupOrder 1): `tests/u16-plugin-adoption/server/perf/**` — 200 fixture cold/warm/bytes(NFR1.161), 2,000×50(NFR1.162), 200열 완료(NFR1.164). server 프로젝트 exclude에 같은 폴더.
  - **memory**: 기존 `tests/u6-governance/server/memory/governance.memory.test.ts`에 2,000×50 케이스(`heapUsed+arrayBuffers` ≤ 10MB).
  - include·exclude·`PATH_TARGETS`(28 → 29, `adoption/judge.ts` [u16-plugin-adoption])·eslint 시계 금지 확장은 Step 1.
- 끝-끝: Playwright(`testDir` 재귀) `tests/e2e/u16-plugin-adoption/`. axe 라이트·다크 × 탭 4(aidlc·status·internal·versions) + 설정 오류 상태, 등급 무관 0건.

## 이 단위 시험 돌리기

```bash
npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts   # Step 2
npx vitest run tests/u16-plugin-adoption                            # U16 전부(perf 제외)
npx vitest run tests/u16-plugin-adoption --coverage                 # judge.ts 95% 확인
npx vitest run --project perf                                       # 시간 한도 시험 홀로
npx playwright test tests/e2e/u16-plugin-adoption
```

U16이 기대값을 고칠 수 있는 지난 시험(FD 4절 표 — 단언 수 유지):

```bash
npx vitest run tests/u6-governance tests/u8-reports-analytics tests/u10-visual-kit
npx playwright test tests/e2e/u6-governance tests/e2e/u7-demo
```

전체 검증(커밋 전): `npm run verify` (+ 청크 분리 직후 `npm run build && node scripts/check-bundle.mjs` 중간 실측 — vite 그룹·CHART_CHUNKS 임시 한도 등록 먼저)

## 확인 기준

- 쿼리 없는 `/plugin-status`는 캡처 고정 응답과 **바이트 동일**. 옛 사내 도구 표 단언은 `u6-internal-status-table`로 **내용째 이동**(선택자·탭 id만), 열거 소비처 5곳은 값 추가·단언 유지 — 파일별 전후 단언 수를 코드 요약 표에.
- axe 등급 무관 0건(라이트·다크 × 탭 4 + 설정 오류). 커버리지 80% + 95% 29곳(u6 단독 실행도 95% 유지 — judge.ts는 rules/** 밖). demo/ diff 비어 있음.
- 예비 측정(Step 2)이 NFR1.162 한도에 닿으면 멈추고 요청자와 재협의.
