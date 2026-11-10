# 단위 시험 안내 — u24-value-dashboard

## 러너·설정

기존 Vitest 체계: 순수 `.test.ts`(lead-template·insights-view)는 **server 프로젝트**, 부품·훅 `.test.tsx`는 **web 프로젝트**(U27 선례), 끝-끝은 Playwright. 새 러너·새 의존 없음. 단위·통합 시험은 `tests/u24-value-dashboard/web/` 아래, e2e는 `tests/e2e/u24-value-dashboard/` 아래.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u24-value-dashboard
npx vitest run --project web tests/u24-value-dashboard
npx playwright test tests/e2e/u24-value-dashboard
```

첫 시험 작성 전에 위 명령들이 도는지 확인한다(기존 러너라 등록 확인만 — 시험 0개면 "no tests" 통과 확인).

## 예상 시험 (약 48 + e2e 1명세)

| 파일 | 내용 | 수 |
|---|---|---|
| web/lead-template.test.ts (server) | 조각 조립 전수 — 고정 순서·강조·8주 고정, 과장 방지(full/partial-trace p=decision-trace.pct·available=false 생략·cost-caveat), 전 조각 공백 → 빈 결과, ko·en, 센트 생략·일 병기 | ~12 |
| web/insights-view.test.ts (server) | 절감 4상태 분기, basis labelKey 대응·unit별 형식·범위 항목 이름만·모르는 키 생략, 지렛대 줄·규모 행 조각별 생략, 자릿수(% 1자리·배수 1자리·pct 정수) | ~12 |
| web/use-value-insights.test.tsx (web) | 캐시 4시험(같은 방문 1회·PUT 후 재방문 새 요청·실패 후 재시도·dataVersion 변경 새 요청), 세대 번호 역주입 방지, 다음 틱 삭제 | ~6 |
| web/cards.test.tsx (web) | 보증 카드(4행·기간 표기·빈 분모 보조 글자·링크 3+1), 절감 카드 4상태 표기, [추정] 배지, 오류 경계(청크 실패 흉내 — 다른 요소 생존) | ~9 |
| web/baseline-form.test.tsx (web) | 폼 blur 검증(0·음수·NaN)·저장 비활성, 저장 중 비활성·실패 보존·재활성, 카드 링크, ko·en | ~6 |
| web/dashboard-layout.test.tsx (web) | 재배치 순서(리드→히어로→2열), 규모 행 자리·머리글 count 불변, 요약 탭 줄 자리, OrgTable 이동 | ~3 |
| e2e: feed? 아님 — value-dashboard.spec.ts | 재배치 순서·최대 폭 1440(1600 뷰포트 가운데 여백)·빈 띠 기준(1600×1000, u10 부품 표시 후), 절감 4상태 axe(route 치환, 라이트·다크), 기준선 저장 왕복(임시 작업 공간)·대시보드 반영(캐시 무효화), 요약 탭 지렛대 줄, 시연 대시보드·설정 장면 | 1명세 (~8 시험) |

## 커버리지 목표

- 신설 순수 2파일(`lead-template.ts`·`insights-view.ts`)을 PATH_TARGETS에 기존 형식(95%, 소유 `u24-value-dashboard`)으로 등재 — **실측 100%를 code-summary에 기록**(U27 선례). 전체 줄 80% 바닥 유지.
- 단위 한정 실행에서 전체 임계값이 비켜가는 것은 실패가 아니다.

## 모킹·시험 데이터

- 전부 지어낸 값 — 샘플 기준선은 U23 기본값 재사용(NFR4.241). e2e의 절감 4상태는 `page.route` 치환(쓰기 없음), 기준선 저장 e2e만 임시 작업 공간(U26 선례) 또는 명세 끝 원복.
- 기존 대시보드·설정·요약 탭 시험의 기대값 이동은 단언 수 유지 + 이유 기록(BR228.1).
- e2e는 `watchProblems`·`ensureNavigationOpen`·`test.use({ channel: 'chromium' })`.
