# 기능 설계 질문 — U20 추적 사슬 트리

> 입력: `inception/units-generation/unit-of-work.md`(U20), `inception/user-stories/stories.md`(AC7.1.1~AC7.3.4), `inception/refined-mockups/mockups.md`(8절), `inception/requirements-analysis/requirements.md`(FR7), `inception/contract-design/contract-summary.md`(C38), 지금 코드 `src/server/u9-traceability/{index.ts, chain/**}`, `src/shared/contracts/trace.ts`, `src/web/u9-traceability/{TraceListPage.tsx, TraceTree.tsx, TraceTab.tsx, TraceSummaryLine.tsx}`.
>
> 묻지 않고 정해 두는 것(앞 단계에서 이미 정함):
> - 판정 조건(FR7.3 확정): `not-yet` = 완료가 아니고 어느 단위에도 `code-generation/traceability.json`이 없음(다른 추적 파일은 있음), `none` = 추적 파일 전무, `traced` = 나머지. 입력은 U9 서버가 이미 읽는 단계별 추적 파일 목록과 완료 플래그다.
> - 응답 모양(C38): `traceState`는 C15·C17의 **선택 필드** 추가뿐. `TRACE_REQUIRED_FIELDS`·`TRACE_LIST_REQUIRED_FIELDS` 불변, 끊김 수·게이지 값은 그대로 실리고 숨김은 화면 몫.
> - 화면(시안 8절): 목록 표 유지, 줄 선택 시 아래로 사슬 트리(지난 TraceTree·C16), FR에도 반원 게이지(지난 TraceGauge), "아직 추적 전 — 코드 생성이 시작되면 사슬이 채워집니다" 문구.
> - 경계: 사슬 계산 `chain/**`은 바꾸지 않는다. 판정은 새 순수 함수 `src/server/u9-traceability/trace-state.ts`.

## Questions

없음. 판정 조건·응답 확장·화면 구성이 모두 요구사항·계약·시안에서 확정돼 요청자가 새로 정할 것이 없다.

## Assumptions & Open Questions

- [assumption] "추적 상태 글자"가 보이는 다른 두 자리(인텐트 요약의 TraceSummaryLine, 인텐트 상세의 TraceTab)도 `not-yet`이면 같은 문구를 보이고 끊김 수를 숨긴다 — U18이 "추적 상태 글자(U20 몫)"로 남겨 둔 자리다. 값·계산은 바꾸지 않는다.
