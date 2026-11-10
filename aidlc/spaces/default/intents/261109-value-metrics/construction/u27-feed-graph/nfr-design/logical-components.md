# 논리 구성 — u27-feed-graph

> 입력: `construction/u27-feed-graph/nfr-requirements/*`(NFR*.27x), `construction/u27-feed-graph/functional-design/{functional-spec,rules,frontend-components}.md`, `inception/contract-design/contract-summary.md`(이 단위 새 계약 없음), `construction/u27-feed-graph/nfr-requirements/tech-stack-decisions.md`(새 의존 없음).
>
> 새 폴더 없는 web-u4 확장 — 구획의 원칙은 **순수 계산 2파일을 렌더에서 분리**(둘 다 PATH_TARGETS 100%·소유 u27, NFR9.271).

| 구획 | 성격 | 책임 | 비고 |
|---|---|---|---|
| `src/web/u4-decisions-time/feed/feed-groups.ts` (신설) | 순수 | 묶음 계산(BR251.1~251.2 — 키 (kind, stage, unit, personKey), A·R·D 제외) + 묶음 필터 통과 판정(BR251.3) | PATH_TARGETS 100%, 소유 `u27-feed-graph` |
| `src/web/u4-decisions-time/feed/FeedGroupRow.tsx` (신설) | 화면 | 묶음 한 줄(배지/답변 기록 문구 + 건수 + 단계명), aria-expanded 토글, pinned-open | 기존 KindBadge·stageText 재사용 |
| `src/web/u4-decisions-time/feed/DecisionFeed.tsx` (확장) | 화면 | 표시 줄 목록(개별\|묶음) 렌더, 묶음 키=첫 eventId로 펼침 상태 보관, 대상 위치=표시 줄 순번(BR251.4~251.5), useMemo 의존은 이벤트 목록뿐(NFR1.271) | 기존 필터·scope·?event= 특례 유지 |
| `src/web/u4-decisions-time/graph/label-visibility.ts` (신설) | 순수 | 라벨 가시성 탐욕 판정(추정 박스+여유 — BR252.1~252.2) | PATH_TARGETS 100%, 소유 `u27-feed-graph` |
| `src/web/u4-decisions-time/graph/DecisionGraph.tsx` (확장) | 화면 | 라벨 레이어(role=group + button 계열 히트 영역 + roving tabindex + 툴팁 — BR252.3~252.4), 기존 `<g role="img">`·`<title>` 은퇴, applyRange 밖 호출(성능 설계). **라벨 레이어·히트 영역·툴팁의 색은 `--atlas-g-*` 공용 변수만**(NFR11.271, U28 합격 기준 보호) | 레인·마크·링크·미니맵 불변 |
| `src/web/u4-decisions-time/messages.ts` (확장) | 화면 | 묶음 건수·답변 기록 묶음 문구·라벨 그룹 안내 ko·en (NFR8.271) | — |
| `tests/u27-feed-graph/` (신설) | 시험 | 순수 `.test.ts`(묶음 계산 — 키·A/R/D 제외·경계 입력·같은 이름 연속 묶음, 라벨 가시성 — 탐욕·여유·경계 0)는 **server 프로젝트**, 렌더 `.test.tsx`(FeedGroupRow — 토글·문구·pinned-open·필터 원자, DecisionFeed 통합 — 필터 변경 재계산 없음·대상 위치)는 **web 프로젝트**(u22·u4 선례 — 설계 검토 R-05). 시험 데이터는 전부 지어낸 값(기존 데모·fixture 재사용 — NFR4.271) | vitest include: server `tests/u27-feed-graph/web/**/*.test.ts`, web `tests/u27-feed-graph/web/**/*.test.tsx` |
| 기존 시험 (갱신) | 시험 | 그래프: `graph-a11y.test.tsx`(`u4-graph-boundary`·`<title>`·'…' 잘림·role=img 단언). **피드(설계 검토 R-06)**: `tests/u4-decisions-time/web/detail.test.tsx`, `tests/u11-intent-detail/web/feed-default.test.tsx`·`detail-tabs.test.tsx`, `tests/u14-polish-fixes/web/kind-badge.test.tsx` + e2e `decisions.spec.ts`·`detail-tabs.spec.ts`·`polish.spec.ts` — 각 fixture에 같은 (kind, stage, unit, personKey) 연속 2건 이상이 있는지 코드 계획이 확인. 단언 수 유지, 이유 기록(BR253.2) | 전수 목록은 코드 계획이 확정 |
| `tests/e2e/u27-feed-graph/` (신설 1명세) | 시험 | 묶음 접힘/펼침·?event= 묶음 열림, 라벨 숨김·툴팁·포커스 그룹, **조건 갖춘 getBBox 교차 검사**(숨은 ≥1·보이는 ≥2 선단언, 1280px, 첫 화면+확대, ko·en), axe 라이트·다크, watchProblems·chromium 채널 | 시연 피드·그래프 장면 동작 확인 포함(NFR7.271) |
| `vitest.config.ts` (갱신) | 품질 | PATH_TARGETS에 신설 순수 2파일 100%·소유 u27 등재 + web include에 새 시험 폴더 등록, 설정 시험 기대값 갱신(단언 수 유지) | NFR9.271 |

## 실패 영역·격리

- 실패 반경은 피드 줄 배치와 그래프 라벨 레이어뿐 — 서버·계약·다른 화면 코드와 분리(BR253.1).
- 묶음 계산 실패의 최악은 "묶이지 않은 기존 피드"(개별 줄 전부) — 숨김·누락이 아니라 기존 표시로의 퇴행이 되게 순수 함수가 던지지 않는다(NFR6.271).

## Assumptions & Open Questions

- [assumption] 기존 시험 중 구조 변경의 영향 파일 목록은 코드 계획이 전수 확인한다 — 구획·시험 배치는 이 문서가 고정한다.
