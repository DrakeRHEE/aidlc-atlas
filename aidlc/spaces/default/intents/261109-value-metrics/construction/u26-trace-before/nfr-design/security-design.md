# 보안 설계 — u26-trace-before

> 입력: `construction/u26-trace-before/nfr-requirements/security-requirements.md`(NFR2.261·NFR3.261·NFR4.261·NFR8.261), `construction/u26-trace-before/nfr-requirements/observability-requirements.md`(NFR2.262), `construction/u26-trace-before/functional-design/rules.md`(BR242~243), `inception/contract-design/contract-summary.md`(C46).

## 공격 표면 (NFR2.261)

- 새 경로·새 쓰기·새 입력 표면 없음. 변경은 기존 GET 응답의 열거 값 추가와 화면 분기뿐이라 기존 http 경계(127.0.0.1·Host/Origin·CSP)가 그대로 덮는다.
- 화면: 배지 문구는 messages의 고정 문구(ko "도입 전" / en "Before tracing" — NFR8.261). 기록에서 온 글자(인텐트 이름)는 기존처럼 React 글자 자식으로만 — 새 `dangerouslySetInnerHTML`·새 속성 주입 없음.

## 데이터 보호 (NFR4.261, NFR2.262)

- 시험 fixture(단위·e2e)는 전부 지어낸 값 — 실측 사례의 실제 이름·수치 금지. e2e fixture 출처 폴더는 `tests/` 아래 커밋되는 지어낸 기록 1개.
- 실측 확인(기능 명세의 실측 확인 단계)은 로컬 실행으로만 하고 code-summary에는 **판정 결과·읽기 문제 유무의 요약만** 남긴다 — 사내 인텐트 이름은 이미 상류 문서에 적힌 실측 사례 식별자 2개 외에 추가하지 않는다.
- 로그 변경 없음 — 더한다면 열거 값·수만.

## e2e 도입 전 행의 원천 (NFR3.261 — NFR 검토 R-02, 설계 검토 R-01 반영)

- **방식(선례로 확인됨 — `tests/e2e/u9-traceability/trace.spec.ts`)**: 시험이 실행 때 `buildWorkspace`(`tests/u2-ingestion/fixtures/workspace-builder.ts`)로 임시 폴더에 지어낸 작업 공간을 만들고, `POST /api/v1/sources`로 출처 등록 + `PUT /api/v1/settings`(dataMode real)로 전환한 뒤, beforeEach·afterEach의 `reset`(출처 전부 삭제 + 데모 모드)으로 되돌린다 — 커밋되는 기록 폴더 없음("made-up records, nothing committed" 주석 그대로).
- fixture 내용: 지어낸 **완료** 인텐트 1개 — `aidlc-state.md` 완료 상태 + 설계·검증 traceability 있음, 코드 생성 traceability 없음 → 도입 전 행이 된다. 데모 데이터 불변(NFR7.261 보호).
- e2e 명세는 team.md의 공용 도우미를 쓴다 — `watchProblems`(콘솔·페이지 오류·4xx/5xx 0건), `ensureNavigationOpen`, 콘솔 감시가 필요하므로 `test.use({ channel: 'chromium' })`(설계 검토 R-05).

## 품질 게이트 (NFR9.261 — NFR 검토 R-04, 설계 검토 R-04 반영)

- **파생 함수 위치**: `trace-state.ts` 안의 순수 함수로 둔다 — 경로별 기준이 걸린 파일이라 새 논리가 기준 밖으로 새지 않는다. `index.ts`에는 호출만 둔다.
- **기준값**: `trace-state.ts`의 경로 기준은 **95%**(vitest `pathTargets()`의 lines 값 — 100%는 U20의 측정값이지 기준이 아님). 측정 목표는 100% 유지. 기준값 변경 없음.
- **경로 기준 소유**: 소유는 `u20-trace-chain` **유지**(U17이 gantt-rows.ts 소유를 u11에 남긴 선례). u26 범위 실행은 소유 경로 기준이 없어 기준 감시를 하지 않으므로, **파생 함수의 분기 전체(결정표 네 값 + BR241.5의 경계 입력 전부)는 `tests/u20-trace-chain/server/trace-state.test.ts`에 넣어** u20 범위 실행만으로 이 파일 전체를 덮는다. u26의 자기 시험(tests/u26-trace-before)은 화면 분기·미지 값 폴백·네 경로 일관성(교차·캐시 적중 경로 포함)·e2e를 덮는다 — 경계는 logical-components.md의 시험 행이 적는다.
- **진입 묶음 실측(NFR10.261 — 설계 검토 R-05)**: 화면 분기·문구가 더해지므로 `npm run verify`의 묶음 검사 실측값을 code-summary에 남긴다(한도 709,610B, 직전 703,696B).
- ESLint 경계·`*_REQUIRED_FIELDS` 시험은 기존 그대로(새 폴더 없음 — 신설 ESLint 행 불필요).

## Assumptions & Open Questions

- 없음 (e2e 방식의 가정은 questions 파일에).
