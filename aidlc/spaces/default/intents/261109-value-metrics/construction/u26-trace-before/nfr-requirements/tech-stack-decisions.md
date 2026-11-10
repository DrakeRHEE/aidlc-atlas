# 기술 선택 — u26-trace-before

> 입력: codekb `technology-stack.md`(기존 스택), `inception/requirements-analysis/requirements.md`(NFR10·NFR11).

새 기술 선택이 없다 — 기존 스택(TypeScript, Fastify, React, Vitest server/perf/memory 프로젝트, Playwright + axe) 안에서 기존 파일을 확장한다.

| 결정 | 선택 | 근거 |
|---|---|---|
| 판정 확장 위치 | 기존 `src/server/u9-traceability/trace-state.ts` (새 파일 없음) | 판정이 한 곳에 있어야 네 경로 일관성(BR241.4)이 구조로 성립 — U20이 만든 자리 그대로 |
| 읽기 불확실성 파생 위치 | server-u9 안(판정 입력을 만드는 기존 자리) — record-reader 불변 | NFR11 경계: 기록 해석은 record-reader만, 판정은 u9만. reader가 이미 보고하는 issues를 소비할 뿐이라 reader 변경이 없다 |
| 계약 확장 | `src/shared/contracts/trace.ts`의 `TRACE_STATES`에 값 1개 추가 | C46 — 허용 확장(열거 값 추가), 기존 필수 필드 불변 |
| 화면 변경 위치 | 기존 `src/web/u9-traceability/TraceListPage.tsx`(+ messages) — 새 부품 없음 | 목록 줄 표시만(BR242) — not-yet 배지의 기존 방식을 따른다 |
| 새 의존 | 없음 — `package.json`·`package-lock.json` 불변 | NFR10 |

## Assumptions & Open Questions

- 없음.
