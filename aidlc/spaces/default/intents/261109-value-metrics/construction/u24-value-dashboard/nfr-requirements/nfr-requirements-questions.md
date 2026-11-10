# NFR 요구 질문 — u24-value-dashboard

> 입력: `construction/u24-value-dashboard/functional-design/{functional-spec,rules}.md`(BR221~228), `inception/requirements-analysis/requirements.md`(NFR1~NFR11), `inception/contract-design/contract-summary.md`(C40~C43), codekb `technology-stack.md`(기존 스택 — 새 선택 없음).

## Questions

없음. 확정 근거: 이 단위는 새 서버 경로·새 쓰기 코드가 없는 화면 단위다(기준선 저장은 U23의 PUT을 부르는 것뿐). 수치 목표는 전부 기존 한도의 상속 — 대시보드 첫 표시 3초·화면 이동 1초(NFR1), axe 0건 라이트·다크(NFR3), 진입 묶음 한도(NFR10, 남은 여유에서 이 단위 몫 산정), 경로별 커버리지 기준 유지(NFR9). 새로 정할 목표가 없어 묻지 않는다.

## Assumptions & Open Questions

- [assumption] 신설 순수 파일(lead-template)의 PATH_TARGETS 등재와 새 화면 폴더의 지연 묶음 분리 여부는 NFR 설계가 묶음 몫과 함께 확정한다.
