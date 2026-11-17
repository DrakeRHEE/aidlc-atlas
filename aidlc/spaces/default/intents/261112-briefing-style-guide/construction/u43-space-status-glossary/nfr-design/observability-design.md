# 관측 설계 — U43 u43-space-status-glossary

> 입력: 이 단위 NFR 요구 `nfr-requirements/observability-requirements.md`(NFR12.431·12.432), 지금 코드의 HTTP 오류 처리기, `LazyPlace` `errorLog`, U32 `anomalies-computed` 로그 줄.

| ID | 설계 |
|---|---|
| OD-1 (NFR12.431) | 새 로그 줄 종류는 없다. 팀 상황의 계산은 U32의 `anomalies-computed` 줄 하나로 남는다. 메모·`pending` 공유 덕에 두 경로를 불러도 한 줄이다. 요청 실패는 기존 HTTP 오류 처리기 줄이다. 청크 실패는 `LazyPlace` `errorLog`(경고 한 줄, 원문 없음)다. 풀이 청크 실패도 같은 경고 함수를 쓴다. |
| OD-2 (NFR12.432) | Build and Test 캡처 점검 목록에 두 줄을 더한다. (1) 대시보드 팀 상황(샘플 모드, 1440px, 라이트·다크). (2) 풀이 여섯의 글자. 요청자가 실제 계산과 맞는지 보는 표다. |
