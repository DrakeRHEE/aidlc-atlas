# 기술 선택 — u28-visual-polish

> 입력: codekb `technology-stack.md`(기존 스택), `inception/requirements-analysis/requirements.md`(NFR10·NFR11), `construction/u28-visual-polish/functional-design/{rules,frontend-components}.md`.

새 기술 선택이 없다 — 기존 스택(React + Cloudscape, Vitest server/web, Playwright + axe) 안에서 공용 색 목록에 범위 하나를 더하고, U22 빈 상태 부품을 지연 묶음으로 화면에 붙인다.

| 결정 | 선택 | 근거 |
|---|---|---|
| 에이전트 색 | 공용 색 목록(`colors.ts`)의 새 범위 `agent` — 안 쓰는 Cloudscape 범주 차트 토큰 9개 | 기존 "한 토큰 한 범위"·테마 값·대비 시험을 그대로 씀(BR262.3) |
| 색 규칙 | `share-colors.ts`의 한 규칙에 "어느 쪽" 인자 | 막대와 도넛이 같은 색(BR262.2, 기존 BR105.1 모양) |
| 빈 상태 | U22 `EmptyStateKit` + 지연 묶음 `empty-states`(대체 문구 = 지금 문구) | 진입 묶음 몫(BR263.3), U24 part-messages·U25 칩 지연 선례 |
| 합격 시험 | 정적 시험(소스 훑기 — 참조 판정 + 값 판정·허용 목록) | AC9.1.1(BR261.1) |
| 새 의존 | 없음 — `package.json`·`package-lock.json` 불변 | NFR10 |

## Assumptions & Open Questions

- 없음.
