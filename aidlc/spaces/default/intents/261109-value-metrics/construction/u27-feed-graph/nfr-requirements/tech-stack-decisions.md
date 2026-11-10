# 기술 선택 — u27-feed-graph

> 입력: codekb `technology-stack.md`(기존 스택), `inception/requirements-analysis/requirements.md`(NFR10·NFR11), `construction/u27-feed-graph/functional-design/frontend-components.md`.

새 기술 선택이 없다 — 기존 스택(React + Cloudscape, Vitest web 프로젝트, Playwright + axe) 안에서 web-u4를 확장한다.

| 결정 | 선택 | 근거 |
|---|---|---|
| 묶음 계산 위치 | web-u4 `feed/` 안의 신설 순수 파일(feed-groups) | 순수 계산과 렌더 분리(frontend-components) — PATH_TARGETS 등재 대상 후보 |
| 라벨 가시성 계산 위치 | web-u4 `graph/label-visibility.ts` **별도 순수 파일**(NFR 검토 R-04로 확정 — layout.ts는 PATH_TARGETS에 없어 안에 넣으면 신설 논리가 기준 밖) | 신설 순수 파일 100% 등재 선례, 소유 u27 |
| 묶음 줄 부품 | 신설 FeedGroupRow(web-u4 feed/ 안) — 기존 KindBadge·stageText 재사용 | 새 공용 부품 아님(visual-kit 불변 — NFR11) |
| 툴팁 | 기존 그래프 포커스 체계와 일관된 계층(코드 계획 확정) — 네이티브 `<title>` 은퇴 | FD 검토 R-05 |
| 새 의존 | 없음 — `package.json`·`package-lock.json` 불변 | NFR10 |

## Assumptions & Open Questions

- 없음.
