# NFR 요구 질문 — u26-trace-before

> 입력: `construction/u26-trace-before/functional-design/{functional-spec,rules}.md`(BR241~243), `inception/requirements-analysis/requirements.md`(NFR1~NFR11), `inception/contract-design/contract-summary.md`(C46), codekb `technology-stack.md`(기존 스택 — 새 선택 없음).

## Questions

없음. 확정 근거: 이 단위는 새 경로·새 쓰기·새 의존·새 화면 폴더가 없는 판정 확장 + 목록 줄 표시라, 수치 목표가 전부 기존 한도의 상속이다 — 성능은 기존 목록 구축 한도 안(새 읽기 없음), 보안은 기존 경계 그대로(새 입력 표면 없음), 접근성은 team.md의 axe 0건 기준 그대로. 새로 정할 목표가 없어 묻지 않는다.

## Assumptions & Open Questions

- [assumption] `trace-state.ts`의 PATH_TARGETS 소유(현 체계에서 U20 등재분)는 NFR 설계에서 유지·이관을 확정한다 — 요구 수준에서는 "경로별 기준을 낮추지 않는다"만 고정한다.
