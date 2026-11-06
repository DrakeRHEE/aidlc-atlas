# 성능 요구사항 — U12 대시보드 핵심 지표 영역

> 입력: `construction/u12-dashboard-hero/functional-design/{rules.md BR88.1~BR88.7, functional-spec.md}`, `inception/requirements-analysis/requirements.md`(NFR1: 히어로 숫자 인텐트 2,000개에서 캐시 없음 1초·있음 200ms, 대시보드 첫 표시 3초; NFR10: 진입 묶음 합계 30KB), `inception/contract-design/contract-summary.md`(C19 캐시 키, C19 열린 질문), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, `construction/u10-visual-kit/nfr-requirements/tech-stack-decisions.md`(NFR10.3: U12 몫 6KB, NFR1.1 데이터 모양 가정), `construction/u11-intent-detail/code-generation/code-summary.md`(진입 묶음 여유 17,294B), 지난 `tests/u8-reports-analytics/{fixtures/synthetic.ts, server/scale.test.ts}`(인텐트 2,000개 규모 데이터, 첫 요청 2초·같은 스냅샷 1초), 첫 리뷰(`reviews/review-01.md`, Major 1·Minor 7 — 모두 반영).
>
> 세부 NFR 번호는 U10(x.1~), U11(x.11~)과 겹치지 않게 U12 몫 x.21~x.30을 쓴다.

## 시험 데이터

지난 U8 규모 시험의 `syntheticWorld()`와 같은 규모(인텐트 2,000개, 단계 실행 40,000개, 사건 100,000개, 고정 시드)를 쓴다. U10 가정(인텐트당 실행 15개·사건 40개)보다 커서 더 엄한 쪽이다. 다만 `syntheticWorld`는 질문·게이트·자동 승인 사건과 열린 실행이 없어 지표 셋이 0이 되므로, U12 생성기가 같은 규모를 모든 사건 종류·긴 실행·열린 실행을 섞어 직접 만든다(NFR 설계 performance-design 6절).

## 재는 범위

- "캐시 없음" = ValueMetrics 캐시가 비고 U4 색인·U5 비용 묶음은 이미 만들어진 상태.
- "첫 요청" = 스냅샷이 막 바뀌어 U4 색인·U5 비용 묶음·ValueMetrics 캐시가 모두 빈 상태.
- 둘 다 경로 응답 전체(입력 검사 → U4·U5 문 → 계산 → JSON 직렬화)를 잰다. `scopeRuns`·`scopeEvents`는 U4 슬롯(스냅샷, 매핑 버전)당 한 번만 만들어 두고 호출마다 새 배열을 만들거나 복사하지 않는다.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR1.21 | 캐시 없음: 위 데이터에서 `GET /metrics/hero` 응답이 로컬 1초, CI 2초 이하. 워밍업 1회 뒤 5회 중앙값(매번 ValueMetrics 캐시만 비움) | node 성능 시험(경로 대역 요청) |
| NFR1.22 | 캐시 있음: 같은 키의 두 번째 응답(마지막 주 다시 계산 포함)이 로컬 200ms, CI 400ms 이하. 워밍업 1회 뒤 7회 중앙값 | node 성능 시험 |
| NFR1.23 | 첫 요청: 스냅샷이 바뀐 뒤 첫 `/metrics/hero` 응답(U4 색인·U5 비용 묶음 만들기 포함)이 로컬 2초, CI 4초 이하(지난 U8 첫 요청 한도와 같음). 그 뒤 같은 스냅샷의 `/dashboard` 응답은 지난 한도 그대로 | 합산 판정: 지난 U4 규모 시험(전체 색인 1초) + 지난 U5 규모 시험(묶음 500ms) + U12 계산 몫 시험(500ms) — NFR 설계 performance-design 4절 |
| NFR1.24 | 대시보드 첫 표시 3초(지난 목표): `/dashboard` 응답만으로 지난 카드·표가 그려지고, `/metrics/hero`가 늦거나 실패해도 그대로다(화면 쪽). 서버 계산은 마지막 await 뒤 동기로 돌아 그동안 같은 프로세스의 다른 요청이 늦어진다 — 첫 요청 최악(NFR1.23 2초)과 `/dashboard` 응답을 더해도 3초 안이어야 한다 | 화면 시험(핵심 지표 대역을 끝나지 않게 둔 채 지난 카드 보임), 합산 판정(NFR1.23 2초 + 지난 U3 `/dashboard` 300ms ≤ 3초 — performance-design 4절) |
| NFR1.25 | 요청 수: 대시보드를 열 때 `/metrics/hero`는 1번, 스냅샷 dataVersion이 바뀔 때만 다시 1번 간다. 안내 카드는 요청을 내지 않는다 | 화면 시험(대역 호출 수) |
| NFR1.26 | 메모리: 핵심 지표 캐시는 항목 하나(앞 일곱 주의 주별 수만)로 1MB 이하. 계산은 U4 문의 배열을 읽기만 하고 복사하지 않는다 | 코드 리뷰, 캐시 시험(항목 수 1) |
| NFR1.27 | 크기에 따른 증가: 계산은 실행 수 + 사건 수 + 비용 단계 수에 비례한다(한 번씩 훑음). 인텐트 200개와 2,000개를 각각 5번 재서 최소값을 쓰고, 작은 쪽이 5ms보다 작으면 5ms로 본 뒤, 2,000개가 200개의 12배를 넘지 않는다 | node 성능 시험(두 크기 비교) |
| NFR10.21 | 진입 묶음: U12 몫 6KB(gzip) 안내. U11 뒤 강제 한도까지 여유 17,294B는 U12·U9가 함께 쓴다. 코드 생성 첫 단계에서 지금 진입 묶음 구성을 한 번 재서 코드 요약에 적는다(U11 리뷰 R-01 이어받음). 합계는 `ENTRY_GZIP_LIMIT`(709,610B)가 강제 | `npm run verify` 묶음 검사, 코드 요약 |

## Assumptions & Open Questions

- [assumption] 끝-끝 시험은 인텐트 2,000개로 돌리지 않는다(샘플 데이터 9개). 2,000개 조건의 첫 표시는 NFR1.24의 node 동시 요청 시험이 맡는다 — 지난 U8도 규모는 node 시험으로만 쟀다.
- [assumption] 이번 인텐트 자체 기록(단계 실행 수십 개, 감사 기록 수백 줄)은 인텐트당 실행 20개·사건 50개와 같은 크기 범위다. 그래서 U10이 넘긴 "실제 측정으로 다시 확인"은 이 데이터 선택으로 닫는다.
