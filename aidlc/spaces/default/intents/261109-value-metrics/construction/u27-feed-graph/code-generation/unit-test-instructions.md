# 단위 시험 안내 — u27-feed-graph

## 러너·설정

기존 Vitest 체계: 순수 `.test.ts`(묶음·라벨 가시성 계산)는 **server 프로젝트**, 렌더 `.test.tsx`(FeedGroupRow·DecisionFeed·라벨 레이어)는 **web 프로젝트**(u22·u4 선례). 끝-끝은 Playwright. 새 러너·새 의존 없음. 이 단위의 시험은 `tests/u27-feed-graph/web/` 아래, e2e는 `tests/e2e/u27-feed-graph/` 아래.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u27-feed-graph
npx vitest run --project web tests/u27-feed-graph
npx playwright test tests/e2e/u27-feed-graph
```

첫 시험 작성 전에 위 명령들이 도는지 확인한다(기존 러너라 등록 확인만 — 시험 0개면 "no tests" 통과 확인).

## 예상 시험 (약 30 + e2e 1명세)

| 파일 | 내용 | 수 |
|---|---|---|
| web/feed-groups.test.ts (server 프로젝트) | 묶음 키 (kind, stage, unit, personKey) 전수 분기 — 종류·단계·단위·사람 각각 바뀔 때 끊김, A·R·D 비묶음, 연속 1건 개별, 같은 이름 묶음 연속(끼인 이벤트), 필터 통과 판정(≥1 멤버), 빈 목록·null 키 경계 입력(NFR6.271) | ~12 |
| web/label-visibility.test.ts (server 프로젝트) | 탐욕 가시성 — 교차 숨김·비교차 표시·여유 간격 반영, ko/en 이름 길이 차이, 경계 0·1개, 오른쪽 끝 | ~7 |
| web/feed-group-row.test.tsx (web 프로젝트) | 접힘 줄 표기(배지/답변 기록 문구+건수+단계), aria-expanded 토글(Enter/Space), pinned-open(?event= — 묶음·대상 줄 펼침), 기존 분류 줄 불변, ko·en 문구 | ~7 |
| web/decision-feed-groups.test.tsx (web 프로젝트) | 통합 — 필터 묶음 원자 적용(종류·사람), 필터 변경 시 묶음 재계산 없음, 대상 위치=표시 줄 순번, 더 보기 셈 | ~5 |
| web/graph-labels.test.tsx (web 프로젝트) | 라벨 레이어 role=group·button 히트 영역·roving tabindex·화살표 이동·Esc, 언어 변경 시 재계산, 기존 role=img·title 은퇴 확인 | ~6 |
| e2e: before/after 명세 1개 | 묶음 접힘/펼침·?event= 묶음 열림, 라벨 숨김·툴팁·포커스 그룹, **조건 갖춘 getBBox 교차 검사**(숨은 ≥1 첫 화면, 보이는 ≥2 두 상태, 1280px, 첫 화면+확대, ko·en — big-intent fixture 후보), axe 라이트·다크, watchProblems, chromium 채널, 시연 피드·그래프 장면 동작 | 1명세 (~7 시험) |

## 커버리지 목표

- 신설 순수 2파일(`feed/feed-groups.ts`, `graph/label-visibility.ts`)을 PATH_TARGETS에 기존 형식(95% 기준, 소유 `u27-feed-graph`)으로 등재하고 **실측 100%를 code-summary에 기록**(NFR 설계 확정). 전체 줄 80% 바닥 유지.
- 단위 한정 실행에서 전체 임계값이 다른 단위 소스 때문에 비켜가는 것은 실패가 아니다.

## 모킹·시험 데이터

- 전부 지어낸 값 — 기존 데모·fixture 재사용(getBBox 검사는 `tests/u11-intent-detail/fixtures/big-intent.ts` 후보 — `graph-zoom.spec.ts`의 임시 작업 공간 방식).
- 기존 피드·그래프 시험 갱신(그래프: graph-a11y / 피드: detail·feed-default·detail-tabs·kind-badge + e2e decisions·detail-tabs·polish)은 기대값만 바꾸고 단언 수를 줄이지 않는다 — 이유를 code-summary에.
