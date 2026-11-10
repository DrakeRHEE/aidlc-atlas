# 성능 요구 — u24-value-dashboard

> 입력: `construction/u24-value-dashboard/functional-design/{functional-spec,rules}.md`(W1·BR227.1), `inception/requirements-analysis/requirements.md`(NFR1), codekb `technology-stack.md`.

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR1.241 | 대시보드 첫 표시 3초·화면 이동 1초의 기존 한도 불변 — **3초의 측정 대상은 기존 그대로**(조직 링크 — u10 부품은 히어로 자리의 NFR1.24 원칙대로 독립 로드라 측정 대상에 넣지 않는다, NFR 검토 R-03). u10 부품은 스켈레톤으로 첫 화면 자리를 지키고(빈 띠 방지는 AC7.2.2 e2e가 확인), 기존 /dashboard 요청을 막지 않는다 | NFR1, NFR 검토 R-03 | 기존 perf·e2e 스위트 녹색 + 기능 e2e(부품 등장) |
| NFR1.242 | u10이 내는 조직 insights 요청은 **방문당 1회**(모듈 캐시 중복 억제 — BR227.1). **캐시 수명(NFR 검토 R-02)**: 캐시는 화면 방문(마운트) 동안만 산다 — 마지막 소비 부품이 풀리거나 경로가 바뀌면 비운다. **기준선 PUT 성공·데이터 출처 전환 성공 시 무효화**(저장 직후 대시보드로 가면 새 응답 — AC2.2.3 경로 보장). **실패는 캐시에 남기지 않는다**(다음 방문에 재시도). 서버 측 비용은 U23 한도 안 — 새 perf 시험 없음 | NFR1, BR227.1, NFR 검토 R-02 | 단위 시험 3개: 같은 방문 1회, 저장 뒤 재방문 새 요청, 실패 뒤 재방문 재시도 |
| NFR6.241 | 모든 부품이 실패·빈 값에서 던지지 않고 BR의 생략·안내로 떨어진다 — 리드 블록 생략, 보증 행 "집계 대상 없음", 절감 4상태, 규모 필드별 생략 | NFR6, BR221~226 | 단위 시험(경계 입력 전수) |

## Assumptions & Open Questions

- 없음.
