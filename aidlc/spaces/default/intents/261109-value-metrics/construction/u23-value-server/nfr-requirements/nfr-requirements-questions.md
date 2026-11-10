# NFR 요구 질문 — u23-value-server

> 입력: `construction/u23-value-server/functional-design/{functional-spec,rules,entities}.md`, `inception/requirements-analysis/requirements.md`(NFR1~11), `inception/contract-design/contract-summary.md`(C40·C41·C44), `inception/practices-discovery/team-practices.md`, codekb `architecture.md`(기존 캐시·일관성 체계), 직전 인텐트 U16의 성능 요구 선례(perf 한도 cold 1,000ms·warm 300ms·CI ×2).

## Questions

없음. 이 단위의 정량 목표는 상류와 기존 체계가 이미 정했다 — 대시보드 첫 표시 3초·화면 이동 1초·시연 규모 2,000 인텐트(NFR1), 커버리지 80%/경로별 95%(team.md), `127.0.0.1`·Origin·CSP·토큰 미저장·입력 검사(NFR2), 조회 전용(NFR5), 기존 응답 불변(NFR7), ko·en(NFR8), 새 의존 금지(NFR10), 경계 폴더(NFR11). 파생 지표는 **기존 집계 값의 재조합**이라 새 규모 부담이 없어야 한다는 것도 요구가 이미 적었다(NFR1) — 구체 한도는 기존 perf 선례(cold 1,000ms·warm 300ms·CI ×2)를 그대로 쓴다.

## Assumptions & Open Questions

- [assumption] 파생 지표 응답의 성능 한도는 기존 분석·판정 경로의 선례(cold 1,000ms·warm 300ms, CI 여유 2배)를 그대로 쓴다 — 같은 스냅샷에서 같은 종류의 집계를 하므로 새 한도를 만들 이유가 없다.
- [assumption] 시연 규모는 기존 perf fixture(2,000 인텐트)를 재사용한다 — 새 fixture를 만들지 않는다(NFR1의 시연 규모와 같은 값).
