# NFR 설계 질문 — u26-trace-before

> 입력: `construction/u26-trace-before/nfr-requirements/*`(NFR*.26x), `construction/u26-trace-before/functional-design/{functional-spec,rules}.md`, `inception/contract-design/contract-summary.md`(C46), codekb(기존 u9 구조·vitest 체계).

## Questions

없음. 확정 근거: 이 단위의 설계 결정은 NFR 요구가 이미 좁혀 둔 세 가지 — ① 파생 함수의 위치(경로 기준이 걸린 순수 파일), ② `trace-state.ts` 경로 기준 소유 처리, ③ e2e 도입 전 행의 원천 — 이고, 셋 다 기존 선례(U17의 소유 유지 선례, `tests/e2e/helpers/settings.ts` 방식)가 답을 정한다. 아래 설계 문서에 근거와 함께 확정한다.

## Assumptions & Open Questions

- 없음 — e2e 도입 전 행의 방식은 가정이 아니라 기존 선례로 확인됐다(`tests/e2e/u9-traceability/trace.spec.ts`의 임시 작업 공간 + 출처 등록 + 원복 — 설계 검토 R-01). 데모 인텐트 추가 대비책은 불필요해 뺐다.
