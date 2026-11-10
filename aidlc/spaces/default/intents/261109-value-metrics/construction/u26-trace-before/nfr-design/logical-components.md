# 논리 구성 — u26-trace-before

> 입력: `construction/u26-trace-before/nfr-requirements/*`(NFR*.26x), `construction/u26-trace-before/functional-design/{functional-spec,rules}.md`, `inception/contract-design/contract-summary.md`(C46), `construction/u26-trace-before/nfr-requirements/tech-stack-decisions.md`(새 파일·새 의존 없음).
>
> 새 폴더가 없는 확장 단위다 — 구획의 원칙은 **판정·파생을 경로 기준이 걸린 순수 파일 한 곳에**(NFR9.261).

| 구획 | 성격 | 책임 | 비고 |
|---|---|---|---|
| `src/server/u9-traceability/trace-state.ts` (확장) | 순수 | `decideTraceState`에 before-tracing 분기(BR241.2)와 읽기 불확실성 파생 순수 함수(BR241.5) 추가 — 판정·파생이 이 파일 한 곳 | PATH_TARGETS 기준·소유(`u20-trace-chain`) 유지 — U17 소유-유지 선례 |
| `src/server/u9-traceability/index.ts` (확장) | 조립 | **파생 호출은 읽는 시점**(`readChain`·`readSummary` — hasCodeGenTraceability 계산 옆, 전체 `records.issues` + `place.target.intentDirRelative` 입력 — 설계 검토 R-02), 캐시 구조 전부(`IntentTraceSummary`·`CachedChain`·`ChainWithCodeGen`과 교차 경로 — performance-design 참조)에 `codeGenReadUncertain` 동승. 목록 구축(`buildList`)은 저장된 불리언을 넘기기만 | 판정 호출 지점은 기존 2곳 그대로 |
| `src/server/u9-traceability/routes.ts` (확장) | 경계 | 추적 상세 응답의 판정 입력에 저장된 uncertain 전달(재계산 없음) | 경로·스키마 불변 |
| `src/shared/contracts/trace.ts` (확장) | 계약 | `TRACE_STATES`에 `before-tracing` 추가 (C46 — 기존 필수 필드 불변) | 유일한 계약 변경 |
| `src/web/u9-traceability/TraceListPage.tsx` (확장) | 화면 | 도입 전 목록 줄 분기(BR242 — 배지는 인텐트 열 이름 앞, 비율 칸 바 없는 보조 글자, 끊김 칸 보조 글자) | 펼침 상세·다른 소비자 불변(BR243.2) |
| `src/web/u9-traceability/messages.ts` (확장) | 화면 | 배지 ko·en 문구 | NFR8.261 |
| `tests/u26-trace-before/` (신설) | 시험 | **화면·통합 몫**: 화면 분기(배지·보조 글자), 미지 값 폴백, 네 경로 일관성(상세→목록 교차·LRU 적중 포함, uncertain=true 사례) — 파생 함수 자체의 분기는 여기 아님(u20 몫) | vitest include: server `tests/u26-trace-before/server/**/*.test.ts`, web `tests/u26-trace-before/web/**/*.test.tsx` (기존 하위 폴더 관례 — 설계 검토 R-05) |
| `tests/u20-trace-chain/` (갱신) | 시험 | **파생·판정 몫**: 결정표 세 값 → 네 값 + BR241.5 경계 입력 전부(`trace-state.test.ts`) — u26 범위 실행은 경로 기준 감시가 없으므로 u20 범위 실행만으로 `trace-state.ts` 전체를 덮는다(소유 유지의 전제, 설계 검토 R-04) | 단언 수 불변, 이유는 코드 요약에 |
| `tests/e2e/` (신설 1명세) | 시험 | 실행 때 만드는 임시 작업 공간(`buildWorkspace` → `POST /api/v1/sources` → real 모드 → `reset` 원복 — `trace.spec.ts` 선례)으로 도입 전 행을 만들고 표시·axe(라이트·다크) 확인. `watchProblems`·`ensureNavigationOpen`·`test.use({ channel: 'chromium' })` 사용 | 커밋되는 fixture 폴더 없음 |
| `vitest.config.ts` (갱신) | 품질 | 새 시험 폴더를 server·web 프로젝트 include에 등록(위 경로 모양) | PATH_TARGETS 변경 없음(소유 유지, 기준 95%) |

## 실패 영역·격리

- 실패 반경은 traceState 값과 목록 줄 표시뿐 — 게이지·끊김 집계·다른 화면은 코드가 분리되어 있다(BR243.2~3).
- 보수적 파생(BR241.5)이 오분류의 방향을 "완화하지 않음"으로 고정해, 최악의 실패가 "도입 전으로 안 보임"(기존 동작)이지 "실패를 숨김"이 아니다.

## Assumptions & Open Questions

- [assumption] 내부 캐시 구조의 정확한 필드 추가 지점(2~3곳)은 코드 계획이 기존 코드에서 확인해 확정한다 — 구획과 책임 배분은 이 문서가 고정한다.
