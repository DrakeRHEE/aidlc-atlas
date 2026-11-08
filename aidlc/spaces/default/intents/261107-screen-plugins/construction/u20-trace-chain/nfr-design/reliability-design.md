# 신뢰성 설계 — U20 추적 사슬 트리

> 입력: `nfr-requirements/reliability-requirements.md`(NFR6.201~NFR6.204).

## 1. 던지지 않는 판정 (NFR6.201)

- `decideTraceState`는 전 입력에서 세 값 중 하나를 돌려준다(예외 없음). 경계 입력 시험으로 고정.

## 2. C15·C17 일치 불변식 (NFR6.204 — 검토 m7 반영)

- 캐시에는 `hasCodeGenTraceability`(파일 유무 — 스냅샷이 바뀌지 않는 한 불변)만 싣는다. `completed`는 **응답 시점의 스냅샷 값**으로 매번 평가한다 — 서명 재사용(reuse) 적중에서 완료 상태만 바뀐 경우에도 traceState가 낡지 않는다.
- server 시험: 네 경로(목록 읽기·상세 읽기·캐시 적중·재사용 적중) 값 일치 + "재사용 적중 + 완료 전환" 케이스.

## 3. 펼침 실패 격리 (NFR6.202)

- C15/C16 실패는 펼침 영역 안 오류 + 다시 시도(기존 처리 재사용), 목록 유지. 실패 대역 웹 시험.

## Assumptions & Open Questions

- 없음.
