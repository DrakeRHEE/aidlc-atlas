# 기술 선택 — U9 요구사항 추적

> 입력: `construction/u9-traceability/functional-design/{functional-spec.md, frontend-components.md}`, `inception/requirements-analysis/requirements.md`(NFR3, NFR8, NFR9, NFR10, NFR11), `inception/contract-design/contract-summary.md`(C15~C18, C25~C27), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, `construction/u10-visual-kit/nfr-requirements/tech-stack-decisions.md`(NFR10.3 U9 몫 8KB), `construction/u12-dashboard-hero/nfr-design/logical-components.md`(PATH_TARGETS 소유자 규칙), team.md(Testing Posture, Code Style).

| ID | 결정 | 이유 |
|---|---|---|
| NFR10.32 | 새 실행 의존 0개. 서버는 TypeScript + Node 내장(`node:crypto` SHA-256 — h: nodePath, 지난 안전 fs), 판정 표는 직접 줄 나누기(Markdown 라이브러리 없음). 화면은 U10 TraceGauge·StatusBadge + Cloudscape `Table`·`Pagination`·`ProgressBar`·`Alert`·`ExpandableSection`·`Button`(이미 설치), 트리는 직접 만든 WAI-ARIA 트리(Cloudscape에 접근성 트리 부품 없음) | NFR10, NFR3 |
| NFR10.33 | 화면 나눠 불러오기: 추적 탭 몸통과 목록 화면은 `import()`로 나눈 묶음. 진입 묶음에는 자리·라우트·메뉴 등록과 지연 불러오기 껍데기만(요약 줄도 지연 묶음 — NFR10.31) | NFR10, NFR10.31 |
| NFR3.31 | 접근성: 트리 role tree/treeitem(aria-level·aria-expanded·aria-setsize·aria-posinset), Tab 정지 하나(roving), 방향키·Home·End·Enter·Space. 게이지는 숫자 글자를 함께, 상태는 색 + 기호 + 글자. axe 모든 등급 0건(추적 탭: 게이지·배지·읽기 문제 상자·트리 펼침·더 보기·추적 정보 없음, 목록, 라이트·다크) | NFR3, team.md axe 규칙, interaction-spec TraceTree |
| NFR3.32 | 색만으로 뜻을 주지 않는다: 배지마다 기호와 글자, 게이지마다 "n / m" 글자, 목록 ProgressBar에 값 글자 | NFR3 |
| NFR8.31 | 문구 ko·en 모두. 원래 기록 값(Met, N/A 등)은 툴팁·게이지에만 원문, 배지 글자는 앱 언어 | NFR8, 시안 2.5 |
| NFR9.31 | 시험: Vitest server(record-reader 읽기, 사슬·게이지 순수 계산, nodePath, 경로·캐시·규모·메모리, 경계 린트, 샘플 데이터 검사), web(트리·탭·요약 줄·목록, 순수 함수). 끝-끝(추적 탭·목록·키보드·axe·CSP). `vitest.config.ts` include에 `tests/u9-traceability/{server,web}` | team.md Testing Posture |
| NFR9.32 | 경로별 95% 기준: `src/server/record-reader/trace.ts`(새 읽기), `src/server/u9-traceability/chain/**`(사슬·게이지·nodePath 순수 계산), `src/web/u9-traceability/tree-model.ts`(보이는 줄·포커스 순수 함수). 소유자 [u9-traceability]. 전체 80% 그대로 | NFR9(새 계산은 경로 기준 대상) |
| NFR11.32 | 코드 위치: 읽기는 `src/server/record-reader/trace.ts` + `index.ts` 내보내기, 서버 단위 `src/server/u9-traceability/`(chain/, index.ts, routes.ts, register.ts), 공유 응답 타입 `src/shared/contracts/trace.ts`, 화면 단위 `src/web/u9-traceability/`. `main.ts`(서버)·화면 단위 등록 목록에 U9를 더한다. ESLint 단위 경계 블록과 Vitest 목록에 새 폴더를 더한다 | NFR11, ADR-001 |
