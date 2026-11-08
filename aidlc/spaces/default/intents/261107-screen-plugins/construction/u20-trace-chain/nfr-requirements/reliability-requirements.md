# 신뢰성 요구사항 — U20 추적 사슬 트리

> 입력: `functional-design/`(3절 오류 표), `inception/requirements-analysis/requirements.md`(NFR6).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR6.201 | 판정 함수는 어떤 입력에도 던지지 않는다(세 값 중 하나). 읽기 문제는 지금 경로 그대로(판정이 새 실패를 만들지 않음) | 판정 순수 함수 시험(경계 입력) |
| NFR6.202 | 펼침의 C15/C16 실패는 펼침 영역 안 오류 + 다시 시도(지금 TraceTree·탭 처리 그대로), 목록은 유지 | 웹 시험(실패 대역) |
| NFR6.204 | C15·C17 일치 불변식(검토 m7): 같은 스냅샷에서 목록 행과 상세의 `traceState`가 같다. 이를 위해 **캐시에는 `hasCodeGenTraceability`만 싣고 `completed`는 응답 시점의 스냅샷 값으로 매번 평가**한다 — 서명 재사용(reuse) 경로에서 완료 상태만 바뀌어도 값이 낡지 않는다 | server 시험(목록·상세·캐시 적중·재사용 적중 네 경로 값 일치 + 완료 전환 뒤 재사용 케이스) |

## Assumptions & Open Questions

- 없음.
