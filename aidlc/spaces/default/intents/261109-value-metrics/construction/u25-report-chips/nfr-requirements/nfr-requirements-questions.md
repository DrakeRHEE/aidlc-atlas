# NFR 요구 질문 — u25-report-chips

> 입력: `construction/u25-report-chips/functional-design/{functional-spec,rules,frontend-components}.md`(BR231~235), `inception/requirements-analysis/requirements.md`(NFR1~NFR11), `inception/contract-design/contract-summary.md`(C19 확장·C40 Delta·C43·C47), codekb `technology-stack.md`(기존 스택 — 새 선택 없음), 실측(2026-11-10: 히어로 계산 시간 시험 `tests/u12-dashboard-hero/server/hero-scale.test.ts` — 캐시 없음 계산 108ms/한도 500ms·라우트 131.5ms/1초, 캐시 라우트 10.1ms/200ms, 2,000 대 200 인텐트 비 10.46/12배; 카드 높이 히어로 132px·보고 136px).

## Questions

없음. 확정 근거: 수치 목표는 전부 기존 한도의 상속이다 — 히어로 계산 시간(U12 NFR1.21·1.22·1.27의 500ms·1초·200ms·12배, CI 2배), 대시보드 첫 표시 3초(NFR1), axe 등급 무관 0건 라이트·다크(NFR3), U18 카드 높이 96~144px(NFR1.184)와 FR5.4 겹침 0, 진입 묶음 한도 709,610B 안의 이 단위 몫 +1,200B(U24 NFR10.241이 배분)와 `report-charts` 경로 한도 10,905B, 줄 커버리지 80%·경로별 95%(NFR9). 배치·표기 결정은 기능 설계 Q1~Q7에서 요청자가 이미 정했다. 새로 정할 목표가 없어 묻지 않는다.

## Assumptions & Open Questions

- [assumption] 비교 창 계산이 더해져 히어로의 캐시 없는 계산 시간은 대략 두 배(약 220ms)가 될 것으로 본다 — 한도 500ms 안이다. 2,000 대 200 인텐트 비(지금 10.46, 한도 12)는 두 창 모두 선형이라 크게 달라지지 않을 것으로 보되, 넘으면 한도를 올리지 않고 측정을 안정시키거나 요청자에게 묻는다.
