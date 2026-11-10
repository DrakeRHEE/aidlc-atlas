# 단위 시험 안내 — u26-trace-before

## 러너·설정

기존 Vitest 체계: **server 프로젝트**(Node — 판정·파생·네 경로 통합), **web 프로젝트**(jsdom + Testing Library — 목록 줄 표시·폴백), 끝-끝은 Playwright. 새 러너·새 의존 없음. 이 단위의 단위·통합 시험은 `tests/u26-trace-before/` 아래(server/·web/ 하위 폴더), **파생·판정 결정표는 기존 `tests/u20-trace-chain/server/trace-state.test.ts`에**(경로 기준 소유 u20 유지의 전제 — NFR 설계), e2e는 `tests/e2e/` 아래 명세 1개.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u26-trace-before tests/u20-trace-chain/server/trace-state.test.ts
npx vitest run --project web tests/u26-trace-before
npx playwright test tests/e2e/u26-trace-before
```

첫 시험 작성 전에 위 명령들이 도는지 확인한다(기존 러너라 등록 확인만 — 시험 0개면 "no tests" 통과 확인).

## 예상 시험 (약 28 + e2e 1명세)

| 파일 | 내용 | 수 |
|---|---|---|
| tests/u20-trace-chain/server/trace-state.test.ts (갱신) | 결정표 세 값 → **네 값**(before-tracing 칸 포함 전수), BR241.5 파생 경계 입력 전수 — 작업 공간 기준 경로, `construction`·`''` 경로의 unreadable-file, construction/<unit>의 unsafe-path, too-many-files, 판단 불가 issue(true), 200건 초과 목록(자르기 전 전체에서 파생), 빈 issues(false) | 기존 + ~10 |
| tests/u26-trace-before/server/four-path-consistency.test.ts | 네 경로(목록·상세·재사용·LRU 적중)가 같은 스냅샷에 같은 값 — 상세→목록 교차 경로와 LRU 적중 경로의 uncertain=true 사례 포함, 기존 집계 값(게이지·끊김) 불변 | ~8 |
| tests/u26-trace-before/web/trace-list-row.test.tsx | 도입 전 줄: 배지가 인텐트 열 이름 앞(AC6.1.1), 비율 칸 바 없는 보조 글자·끊김 칸 보조 글자(AC6.1.2), 비율이 주 표기 아님(AC6.1.3), 배지 문구 ko·en, 기존 분류 줄 불변(AC6.3.3) | ~7 |
| tests/u26-trace-before/web/unknown-fallback.test.tsx | 미지 traceState 값 주입 — 던지지 않고 필드 부재와 같은 표시(목록 줄·펼침 상세·요약 줄·추적 탭) | ~4 |
| e2e: tests/e2e/u26-trace-before/before-tracing.spec.ts | 임시 작업 공간(buildWorkspace → POST /api/v1/sources → real 모드 → reset 원복)으로 도입 전 행 생성 — 배지·보조 글자 표시, axe 라이트·다크 0건, watchProblems 0건, chromium 채널 | 1명세 (~5 시험) |

## 커버리지 목표

- `trace-state.ts`의 경로 기준(95%, 소유 `u20-trace-chain`)은 **u20 범위 실행만으로** 파일 전체를 덮게 유지한다 — 파생·판정 분기 시험이 전부 u20 쪽에 있는 이유. 전체 줄 커버리지 80% 바닥 유지. PATH_TARGETS 변경 없음.
- 단위 한정 실행에서 전체 임계값이 다른 단위 소스 때문에 비켜가는 것은 실패가 아니다 — 판정은 Build and Test의 전체 실행이 한다.

## 모킹·시험 데이터

- server 통합 시험은 기존 u9 시험 방식(스텁 문 + 실제 조립)을 따르고, 파생·판정은 순수 함수라 모킹 없음.
- e2e는 실행 때 만드는 임시 작업 공간만 쓴다 — 커밋되는 기록 폴더 없음, 전부 지어낸 값(NFR4.261). 기존 데모 데이터 불변.
- U20 시험 갱신은 기대값만 바꾸고 단언 수를 줄이지 않는다 — 이유를 code-summary에 남긴다.
