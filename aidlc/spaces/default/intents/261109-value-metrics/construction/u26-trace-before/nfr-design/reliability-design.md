# 견고성 설계 — u26-trace-before

> 입력: `construction/u26-trace-before/nfr-requirements/reliability-requirements.md`(NFR6.261~262·NFR7.261~262), `construction/u26-trace-before/functional-design/rules.md`(BR241.2·241.5·243.1).

## 판정의 전체성 (NFR6.261)

- `decideTraceState`는 모든 입력에 네 값 중 하나 — 던지는 경로 없음(U20 원칙 유지).
- 읽기 불확실성 파생의 **실패 방향은 "완화하지 않음"**: 모르는 issue 모양·판단 불가 경로·빈 경로('')·construction 폴더 자체·unsafe-path는 전부 true(traced 유지)로 떨어진다(BR241.5). false(도입 전 허용)는 issues가 비었거나 전부 construction 밖의 명확한 문제일 때뿐.
- 경계 입력을 단위 시험으로 고정: 작업 공간 기준 경로, `construction`·`''` 경로의 unreadable-file, construction/<unit>의 unsafe-path, 200건 초과 issue 목록(자르기 전 전체에서 파생함을 확인).

## 소비자 폴백 (NFR6.262)

- 화면 소비자의 새 분기는 아는 값에만 반응 — 모르는 값은 필드 부재와 같은 기존 표시(hasTrace 기준)로 자연 폴백, 던지지 않음. 미지 값 주입 시험으로 고정.

## 호환 (NFR7.261~262)

- 응답 변경은 열거 값 1개. 네 경로 일관성 시험에 **캐시 적중 + uncertain=true** 경우 포함. 정렬 불변. 데모 영향 0(도입 전 행은 e2e fixture 출처로만).

## Assumptions & Open Questions

- 없음.
