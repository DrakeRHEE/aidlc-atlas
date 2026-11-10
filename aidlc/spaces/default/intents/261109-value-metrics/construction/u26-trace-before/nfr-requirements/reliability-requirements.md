# 견고성·호환 요구 — u26-trace-before

> 입력: `construction/u26-trace-before/functional-design/{functional-spec,rules}.md`(BR241.2·241.5·243.1·243.4), `inception/requirements-analysis/requirements.md`(NFR6·NFR7), `inception/contract-design/contract-summary.md`(C46).

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR6.261 | 판정은 모든 입력에 네 값 중 하나를 돌려주고 던지지 않는다(U20의 NFR6.201 원칙 유지). 읽기 불확실성 파생도 던지지 않는다 — issues가 비면 false, **모양이 낯설거나 경로·이유를 판단할 수 없으면 true(traced 유지)**: 완화는 확실할 때만 한다(BR241.5의 보수 방향, NFR 검토 R-01). 파생은 자르기 전의 전체 records.issues에서 한다 | NFR6, BR241.2·241.5 | 단위 시험(결정표 전수 + 경계 입력 — 작업 공간 기준 경로, `construction`·`''` 경로의 unreadable-file, construction/<unit>의 unsafe-path, 200건 초과 issue 목록) |
| NFR6.262 | 알 수 없는 traceState 값을 만난 화면 소비자는 던지지 않고 필드 부재와 같은 기존 표시로 폴백한다 | NFR6, BR243.1, C46 | 화면 단위 시험(미지 값 주입) |
| NFR7.261 | 기존 응답 모양 불변 — 변경은 `traceState` 열거 값 1개 추가뿐. 기존 `*_REQUIRED_FIELDS` 시험 통과, 네 경로가 같은 스냅샷에 같은 값(BR241.4), 기존 세 분류의 판정·표시는 교정 칸(완료+기록 있음+추적 기록 없음+읽기 확실) 하나를 빼고 전부 불변. 데모 인텐트는 전부 영향 밖(완료분은 코드 생성 추적 보유)이라 시연 가이드 8장면 그대로 동작 — e2e의 도입 전 행은 데모 데이터가 아니라 **fixture 출처**(NFR3.261)로 만들어 이 불변을 지킨다 | NFR7, BR242.4, 검토의 샘플 대조 | 기존 계약·화면 시험 녹색 + 네 경로 일관성 시험(**캐시 재사용 적중 경로에서 uncertain=true인 경우 포함** — NFR 검토 R-03) |
| NFR7.262 | 목록 정렬(끊김 내림차순 — C17 응답 동작)은 바꾸지 않는다 | NFR7, BR243.4 | 기존 목록 시험 녹색 |

## Assumptions & Open Questions

- 없음.
