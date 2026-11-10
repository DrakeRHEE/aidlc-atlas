# NFR 요구 질문 — u27-feed-graph

> 입력: `construction/u27-feed-graph/functional-design/{functional-spec,rules}.md`(BR251~253), `inception/requirements-analysis/requirements.md`(NFR1~NFR11), `inception/contract-design/contract-summary.md`(이 단위 새 계약 없음), codekb `technology-stack.md`(기존 스택 — 새 선택 없음).

## Questions

없음. 확정 근거: 이 단위는 서버·API·계약·의존 변경이 없는 web-u4 화면 확장이라, 수치 목표가 전부 기존 한도의 상속이다 — 성능은 기존 화면 전환 한도(1초)와 피드 200행 페이지 체계 안, 접근성은 team.md의 axe 0건 기준 그대로, 보안은 새 입력 표면 없음. 새로 정할 목표가 없어 묻지 않는다.

## Assumptions & Open Questions

- [assumption] 순수 계산 파일(feed-groups, 라벨 가시성)의 PATH_TARGETS 등재는 NFR 설계가 확정한다 — 요구 수준에서는 "경로별 기준을 낮추지 않는다"만 고정.
