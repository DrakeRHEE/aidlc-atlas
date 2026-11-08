# 논리 구성 — U20 추적 사슬 트리

> 입력: 이 단위의 `nfr-requirements/`, `functional-design/`(BR123~BR124, 표면별 표시 표), C38.

## 부품 지도

| 부품 | 파일 | 이 단위가 하는 일 | 실패 격리 |
|---|---|---|---|
| 판정(새, 순수) | `src/server/u9-traceability/trace-state.ts` | 경로 술어 + 판정(BR123.1) — PATH_TARGETS [u20-trace-chain] (27→28) | 던지지 않음(NFR6.201) |
| TraceIndex 배관 | `src/server/u9-traceability/index.ts` | 읽기 시점 계산, 불리언 보관 지점 둘(`IntentTraceSummary`·`CachedChain` — 검토 m1), `cached()`·`readChain()`·`view()` 반환형에 동반, completed는 응답 시점 스냅샷 값(NFR6.204) | 네 경로 일치 시험 |
| 응답 | `src/server/u9-traceability/routes.ts`, `src/shared/contracts/trace.ts` | traceState 항상 채움(선택 필드·enum, C38), `TRACE_*_REQUIRED_FIELDS` 불변 | routes.test 단언 2곳 값만 이동(FD 4절) |
| 목록 화면 | `src/web/u9-traceability/TraceListPage.tsx` | 줄 토글(aria-expanded·aria-controls) + 표 아래 라벨 영역(게이지 3 + 전체 상세 링크 + TraceTree), 비율·끊김 열의 not-yet 표기 | C15/C16 실패는 영역 안(NFR6.202) |
| 상세 탭·요약 줄 | `TraceTab.tsx`, `TraceSummaryLine.tsx` | not-yet 분기(표면별 표: 게이지 문구·끊김 배지 제거·summaryText 변형) — U18 MetricCard 틀 불변 | 다른 상태 지금 그대로 |
| 문구 | `messages.ts` ko·en | `u9.state.notYet*`, 목록 열 문구, 전체 상세 링크 | — |

## 시험 구성 (NFR9.201·202)

- `tests/u20-trace-chain/server/` — 판정·술어(적대 경로), 네 경로 일치 + 완료 전환, 200개 상한·읽기 실패 경계, routes 응답 값.
- `tests/u20-trace-chain/web/` — 토글·펼침(게이지·트리·링크), 표면별 not-yet 표시(목록 열 포함), 실패 격리, storage 0, fetch 정확 1회·재펼침 1회.
- `tests/e2e/u20-trace-chain/` — 줄 펼침 흐름·키보드·링크 이동, 샘플 not-yet 줄(`261020-refund-automation`), axe 라이트·다크 × {접힘, traced 펼침, not-yet 펼침}.
- `vitest.config.ts`: server·web include 추가, PATH_TARGETS 27→28 + `tests/u10-visual-kit/server/vitest-config.test.ts` `toHaveLength` 28 동기화(값만).
- 기존 시험 이동: FD 4절 표(routes 단언 2곳, AC1.4.2 링크 이동, trace-tab·summary-line, 샘플 줄 기대값) — 단언 수 유지.

## Assumptions & Open Questions

- [assumption] index.ts 배관은 기존 캐시 구조의 필드 추가라 전체 80%로 덮는다(95% 신규 대상은 trace-state.ts 하나).
