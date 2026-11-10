# NFR 설계 질문 — u25-report-chips

> 입력: `construction/u25-report-chips/nfr-requirements/{performance,security}-requirements.md`·`tech-stack-decisions.md`(NFR1.251~NFR11.251), `construction/u25-report-chips/functional-design/functional-spec.md`(Q1~Q7 A), `inception/contract-design/contract-summary.md`(이 단계에서 C19 확장·C40 `Delta.unit`·C47 좋은 방향 값·열린 항목 닫힘을 반영), 기존 코드(server-u8 `value-metrics/{index,metrics,weeks,trend}.ts`, `vite.config.ts` REPORT_CHART_FILES, `vitest.config.ts` PATH_TARGETS, `tests/u12-dashboard-hero/fixtures/hero-world.ts`).

## Questions

없음. 확정 근거: 설계 선택지는 기존 선례가 정해 준다 — 히어로 캐시 분할은 기존 `HeroCacheEntry`의 "지난 7주 캐시 + 이번 주 매 요청 계산" 방식을 비교 창에도 그대로 쓰고, 새 판정은 소유 없는 `index.ts`에서 부르는 U25 소유 신설 순수 파일에(NFR9.251), 지연 묶음 배치는 `report-charts` 그룹의 파일 목록 추가(U13 선례), 상태 생성은 `page.route` 응답 치환(U24 선례), 16주 규모 세계는 기존 `heroWorld` 생성기의 기간 인자 추가로. 수치 한도는 전부 NFR 요구가 상속했다. 요청자가 정할 새 선택지가 없어 묻지 않는다.

## Assumptions & Open Questions

- 없음.
